import {
  collection,
  doc,
  getDocsFromServer,
  runTransaction,
} from "firebase/firestore";
import { auth, db } from "../firebase";

const LOCAL_LIMIT = 50;
const MIGRATION_ID = "_local_migration_v1";
const THUMBNAIL_LIMIT = 24_000;
const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const localKey = (uid) => `history_${uid}`;
const scans = (uid) => collection(db, "users", uid, "history");

function useFirestore(uid) {
  if (auth.currentUser?.uid === uid) return true;
  if (uid === "guest" || uid.startsWith("local_") || uid.startsWith("usr_")) return false;
  throw new Error("Phiên Firebase đã thay đổi. Vui lòng đăng nhập lại.");
}

function readLocal(uid) {
  const records = JSON.parse(localStorage.getItem(localKey(uid)) ?? "[]");
  if (!Array.isArray(records)) throw new Error("Dữ liệu lịch sử cục bộ không hợp lệ.");
  return records.map((record, index) => ({
    ...record,
    id: record.id ?? `legacy-${records.length - index}`,
  }));
}

function legacyDate(record) {
  if (Number.isFinite(record.createdAt)) return record.createdAt;
  const date = record.time?.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  const time = record.time?.match(/(\d{1,2}):(\d{2})/);
  if (!date) return 0;
  return new Date(+date[3], +date[2] - 1, +date[1], +(time?.[1] ?? 0), +(time?.[2] ?? 0)).getTime();
}

function scanFields(record, createdAt, imagePreview) {
  return {
    class: record.class || "Unknown",
    type: record.type || "NON_RECYCLABLE",
    confidence: record.confidence || 0,
    guide: record.guide || "",
    createdAt,
    imagePreview,
  };
}

function savedThumbnail(url) {
  return typeof url === "string" &&
    url.length <= THUMBNAIL_LIMIT &&
    /^data:image\/(jpeg|png|webp);base64,/.test(url) ? url : "";
}

function writeLocal(uid, records) {
  const history = records.map((record) => ({
    ...record,
    imagePreview: savedThumbnail(record.imagePreview),
  }));
  localStorage.setItem(localKey(uid), JSON.stringify(history));
}

async function createThumbnail(file) {
  if (!file) return "";
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 160 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return savedThumbnail(canvas.toDataURL("image/jpeg", 0.55));
  } catch {
    return "";
  } finally {
    bitmap?.close();
  }
}

async function migrateLocal(uid) {
  const records = readLocal(uid);
  if (!records.length) return;

  const history = scans(uid);
  const marker = doc(history, MIGRATION_ID);
  const occurrences = new Map();
  const legacyRecords = await Promise.all([...records].reverse().map(async (record) => {
    const fields = scanFields(record, legacyDate(record), savedThumbnail(record.imagePreview));
    const signature = JSON.stringify([fields, record.imagePreview || "", record.time || ""]);
    const occurrence = (occurrences.get(signature) ?? 0) + 1;
    occurrences.set(signature, occurrence);
    const bytes = new TextEncoder().encode(JSON.stringify([signature, occurrence]));
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    return { fields, ref: doc(history, `legacy-${hash}`) };
  }));

  // The receipt survives deletion, including when the same local data is imported elsewhere.
  await runTransaction(db, async (transaction) => {
    const receipt = (await transaction.get(marker)).data()?.imported ?? {};
    const pending = legacyRecords.filter(({ ref }) => !receipt[ref.id]);
    if (!pending.length) return;
    const existing = await Promise.all(pending.map(({ ref }) => transaction.get(ref)));
    pending.forEach(({ fields, ref }, index) => {
      if (!existing[index].exists()) {
        transaction.set(ref, fields);
      }
      receipt[ref.id] = true;
    });
    transaction.set(marker, { imported: receipt });
  });
  localStorage.removeItem(localKey(uid));
}

async function serverScans(uid) {
  const snapshot = await getDocsFromServer(scans(uid));
  return snapshot.docs.filter((entry) => entry.id !== MIGRATION_ID);
}

export async function addScan(uid, record) {
  const remote = useFirestore(uid);
  const fields = scanFields(record, Date.now(), await createThumbnail(record.image));
  if (remote) {
    await migrateLocal(uid);
    const ref = doc(scans(uid));
    await runTransaction(db, async (transaction) => transaction.set(ref, fields));
    return;
  }

  const history = [{ id: crypto.randomUUID(), ...fields }, ...readLocal(uid)];
  writeLocal(uid, history.slice(0, LOCAL_LIMIT));
}

export async function getHistory(uid) {
  let records;
  if (useFirestore(uid)) {
    await migrateLocal(uid);
    records = (await serverScans(uid)).map((entry) => ({ ...entry.data(), id: entry.id }));
  } else {
    records = readLocal(uid);
  }
  return records
    .map((record) => {
      const createdAt = legacyDate(record);
      return {
        ...record,
        createdAt,
        imagePreview: savedThumbnail(record.imagePreview),
        time: createdAt ? dateFormat.format(createdAt) : record.time,
      };
    })
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteScan(uid, id) {
  if (useFirestore(uid)) {
    await migrateLocal(uid);
    if (id === MIGRATION_ID) throw new Error("Mục lịch sử không hợp lệ.");
    await runTransaction(db, async (transaction) => transaction.delete(doc(scans(uid), id)));
    return;
  }
  const remaining = readLocal(uid).filter((record) => record.id !== id);
  writeLocal(uid, remaining);
}

export async function clearHistory(uid) {
  if (useFirestore(uid)) {
    await migrateLocal(uid);
    const entries = await serverScans(uid);
    for (let offset = 0; offset < entries.length; offset += 400) {
      await runTransaction(db, async (transaction) => {
        for (const entry of entries.slice(offset, offset + 400)) {
          transaction.delete(entry.ref);
        }
      });
    }
    return;
  }
  localStorage.removeItem(localKey(uid));
}
