"""Evaluate the default classifier and measure local or HTTP latency."""

import argparse
import hashlib
import json
import math
import mimetypes
import platform
from pathlib import Path
from statistics import median
from time import perf_counter
from urllib.request import Request, urlopen
from uuid import uuid4


CHECKPOINT = Path(__file__).resolve().parent / "weights" / "best.pt"
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def positive_int(value):
    number = int(value)
    if number < 1:
        raise argparse.ArgumentTypeError("must be at least 1")
    return number


def load_classifier():
    from ultralytics import YOLO

    model = YOLO(str(CHECKPOINT))
    if model.task != "classify" or len(model.names) != 10:
        raise ValueError("Expected a 10-class classification checkpoint")
    return model


def load_pixels(image):
    from services.image_service import decode_image_bytes

    return decode_image_bytes(image.read_bytes())


def evaluate(args):
    model = load_classifier()
    classes = {folder.name: folder for folder in args.test_dir.iterdir() if folder.is_dir()}
    expected = set(model.names.values())
    if set(classes) != expected:
        missing = sorted(expected - set(classes))
        unexpected = sorted(set(classes) - expected)
        raise ValueError(f"Class folders must match model.names. Missing: {missing}; unexpected: {unexpected}")

    images_by_class = {
        label: sorted(path for path in folder.rglob("*") if path.is_file() and path.suffix.lower() in IMAGE_EXTENSIONS)
        for label, folder in sorted(classes.items())
    }
    empty = [label for label, images in images_by_class.items() if not images]
    if empty:
        raise ValueError(f"Each class must have at least one test image. Empty: {empty}")

    count = top1 = top5 = 0
    for label, images in images_by_class.items():
        for image in images:
            result = model.predict(load_pixels(image), device=args.device, verbose=False)[0]
            names = [model.names[index] for index in result.probs.top5]
            top1 += names[0] == label
            top5 += label in names
            count += 1
    return {
        "test_dir": str(args.test_dir.resolve()),
        "device": args.device,
        "images": count,
        "images_per_class": {label: len(images) for label, images in images_by_class.items()},
        "top1_correct": top1,
        "top5_correct": top5,
        "top1_percent": 100 * top1 / count,
        "top5_percent": 100 * top5 / count,
    }


def latency_report(measure, args):
    for _ in range(args.warmup):
        measure()
    times = sorted(measure() for _ in range(args.runs))
    return {
        "warmup": args.warmup,
        "runs": args.runs,
        "median_ms": median(times),
        "p95_ms": times[math.ceil(0.95 * len(times)) - 1],
    }


def benchmark_inference(args):
    import torch

    model = load_classifier()
    pixels = load_pixels(args.image)

    def infer_once():
        result = model.predict(pixels, device=args.device, verbose=False)[0]
        return float(result.speed["inference"])

    report = latency_report(infer_once, args)
    device = model.predictor.device
    return {
        **report,
        "device": str(device),
        "compute_hardware": torch.cuda.get_device_name(device) if device.type == "cuda" else platform.processor(),
        "model_input_hw": list(model.predictor.imgsz),
        "measurement": "Ultralytics inference stage in process, excluding image decode and HTTP",
    }


def benchmark_http(args):
    boundary = uuid4().hex
    media_type = mimetypes.guess_type(args.image.name)[0] or "application/octet-stream"
    file_name = f"benchmark{args.image.suffix.lower()}"
    body = (
        f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="{file_name}"\r\n'
        f"Content-Type: {media_type}\r\n\r\n"
    ).encode() + args.image.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
    request = Request(args.url, data=body, headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})

    def request_once():
        started = perf_counter()
        with urlopen(request, timeout=60) as response:
            content = response.read()
        elapsed = (perf_counter() - started) * 1000
        if "class" not in json.loads(content):
            raise ValueError("Expected a prediction response with a class field")
        return elapsed

    return {
        **latency_report(request_once, args),
        "url": args.url,
        "server_hardware": args.server_hardware,
        "measurement": "multipart HTTP request through receipt of the full response body",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_subparsers(dest="mode", required=True)

    accuracy = modes.add_parser("accuracy", help="evaluate Top-1/Top-5 on labeled images")
    accuracy.add_argument("--test-dir", type=Path, required=True, help="directory containing one folder per class")
    accuracy.add_argument("--device", default="cpu")
    accuracy.set_defaults(run=evaluate)

    inference = modes.add_parser("inference", help="measure only the model inference stage")
    inference.add_argument("--device", default="cpu")
    inference.set_defaults(run=benchmark_inference)

    http = modes.add_parser("http", help="measure end-to-end HTTP roundtrip")
    http.add_argument("--url", default="http://127.0.0.1:8000/api/predict")
    http.add_argument("--server-hardware", required=True, help="CPU/GPU and device used by the API server")
    http.set_defaults(run=benchmark_http)

    for mode in (inference, http):
        mode.add_argument("--image", type=Path, required=True)
        mode.add_argument("--warmup", type=positive_int, default=5)
        mode.add_argument("--runs", type=positive_int, default=50)

    args = parser.parse_args()
    report = {
        "mode": args.mode,
        "local_checkpoint": str(CHECKPOINT),
        "local_checkpoint_sha256": hashlib.sha256(CHECKPOINT.read_bytes()).hexdigest(),
        "client_platform": platform.platform(),
        "client_cpu": platform.processor() or platform.machine(),
    }
    if args.mode != "accuracy":
        from PIL import Image

        with Image.open(args.image) as image:
            report["original_image_wh"] = image.size
        report["image"] = str(args.image.resolve())
        report["image_bytes"] = args.image.stat().st_size
    report.update(args.run(args))
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
