const assert = require('node:assert/strict');
const { mkdir, writeFile } = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.ECOSORT_PLAYWRIGHT || 'playwright');

const output = process.env.ECOSORT_EVIDENCE_DIR || path.join(__dirname, 'artifacts');
const screenshots = path.join(output, 'screenshots');
const base = 'http://127.0.0.1:5173';
const auth = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const password = 'EcoSortDemo!2026';
const accounts = { a: 'a@example.test', b: 'b@example.test', admin: 'admin@ecosort.ai' };
const sample = path.join(__dirname, 'samples', 'cardboard.png');
const results = [];

async function prepareAccount(email) {
  const response = await fetch(`${auth}/accounts:signUp?key=fake-api-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  if (!response.ok) {
    const body = await response.json();
    assert.equal(body.error?.message, 'EMAIL_EXISTS', JSON.stringify(body));
  }
}

async function accountUid(page) {
  return page.evaluate(async () => {
    const { auth: sdk } = await import('/src/firebase.js');
    const user = await sdk.authStateReady().then(() => sdk.currentUser);
    return user?.uid;
  });
}

async function login(page, email) {
  await page.goto(`${base}/login`);
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill(password);
  await page.locator('button[type=submit]').click();
  await page.waitForURL('**/scan');
  const signedIn = await page.evaluate(async () => {
    const { auth: sdk } = await import('/src/firebase.js');
    return sdk.currentUser?.email;
  });
  assert.equal(signedIn, email);
}

async function logout(page) {
  await page.getByTitle('Đăng xuất', { exact: true }).click();
}

async function stats(page) {
  await page.getByRole('heading', { name: 'Thống kê cá nhân' }).waitFor();
  const total = page.locator('.admin-kpi-card').filter({ hasText: 'Tổng Lượt Quét' }).getByRole('heading');
  const empty = page.getByText('Bạn chưa có lượt quét nào.', { exact: true });
  const error = page.getByRole('alert');
  await total.or(empty).or(error).first().waitFor();
  assert.equal(await error.count(), 0, (await error.allTextContents()).join('\n'));
  return await empty.isVisible() ? 0 : Number(await total.innerText());
}

async function scan(page) {
  await page.locator('input[type=file]').setInputFiles(sample);
  const responsePromise = page.waitForResponse((response) => response.url().endsWith('/api/predict') && response.request().method() === 'POST');
  const button = page.getByRole('button', { name: 'Phân Tích AI Ngay' });
  await button.click();
  const response = await responsePromise;
  assert.ok(response.ok(), `POST /api/predict HTTP ${response.status()}: ${await response.text()}`);
  const prediction = await response.json();
  await button.waitFor();
  const error = page.locator('.scan-alert-error');
  assert.equal(await error.count(), 0, (await error.allTextContents()).join('\n'));
  return prediction.class;
}

async function main() {
  await mkdir(screenshots, { recursive: true });
  await Promise.all(Object.values(accounts).map(prepareAccount));
  const start = new Date().toISOString();
  const browser = await chromium.launch({ channel: process.env.ECOSORT_BROWSER || 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, recordVideo: { dir: path.join(output, 'video'), size: { width: 1280, height: 900 } } });
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return url.hostname === '127.0.0.1' ? route.continue() : route.abort();
  });
  const page = await context.newPage();
  // Profile history is under test. Keep the separate location API out of this run.
  await page.route('**/api/users/me/location', (route) => route.abort());
  const video = page.video();
  page.setDefaultTimeout(15_000);
  let uidA;
  let prediction;
  let baseline;

  async function step(id, run) {
    const result = { id, passed: false, actual: '', image: `artifacts/screenshots/${id}.png` };
    try {
      result.actual = await run();
      result.passed = true;
    } catch (error) {
      result.actual = error.stack || String(error);
    } finally {
      try {
        await page.screenshot({ path: path.join(screenshots, `${id}.png`), fullPage: true });
      } catch (error) {
        result.image = '';
        result.actual += `\nScreenshot: ${error.message}`;
        result.passed = false;
      }
      results.push(result);
      console.log(`${id} ${result.passed ? 'PASS' : 'FAIL'}: ${result.actual}`);
    }
  }

  try {
    await step('a', async () => {
      await login(page, accounts.a);
      uidA = await accountUid(page);
      assert.ok(uidA);
      await page.getByRole('link', { name: 'Thống Kê', exact: true }).click();
      baseline = await stats(page);
      await page.goto(`${base}/scan`);
      prediction = await scan(page);
      assert.ok(prediction);
      return `A đăng nhập bằng Auth Emulator; /api/predict trả 200; lớp trả về: ${prediction}.`;
    });
    await step('b', async () => {
      assert.ok(prediction, 'Thiếu kết quả quét ở bước a');
      await page.goto(`${base}/history`);
      const first = page.locator('.history-item-title').first();
      await first.waitFor();
      assert.equal(await first.innerText(), prediction);
      const count = await page.locator('.history-item-card').count();
      await page.reload();
      await first.waitFor();
      assert.equal(await first.innerText(), prediction);
      assert.equal(await page.locator('.history-item-card').count(), count);
      return `Số thẻ trước/sau tải lại: ${count}/${count}; thẻ đầu vẫn là ${prediction}.`;
    });
    await step('c', async () => {
      await page.getByRole('link', { name: 'Thống Kê', exact: true }).click();
      const afterFirst = await stats(page);
      assert.equal(afterFirst, baseline + 1);
      await page.goto(`${base}/scan`);
      await scan(page);
      await page.getByRole('link', { name: 'Thống Kê', exact: true }).click();
      const afterSecond = await stats(page);
      assert.equal(afterSecond, afterFirst + 1);
      await page.goto(`${base}/history`);
      await page.getByRole('button', { name: `Tất Cả (${afterSecond})`, exact: true }).waitFor();
      const historyCount = await page.locator('.history-item-card').count();
      assert.equal(historyCount, afterSecond);

      await page.goto(`${base}/profile`);
      const profileCount = page.getByText(`${afterSecond} lần`, { exact: true });
      await profileCount.waitFor();
      return `Tổng lượt quét: ${baseline} → ${afterFirst} → ${afterSecond}. Lịch sử: ${historyCount}; Hồ sơ: ${await profileCount.innerText()}.`;
    });
    await step('d', async () => {
      await logout(page);
      await login(page, accounts.b);
      assert.notEqual(await accountUid(page), uidA);
      await page.goto(`${base}/history`);
      await page.getByRole('heading', { name: 'Chưa Có Nhật Ký Quét Nào' }).waitFor();
      const cross = await page.evaluate(async (ownerUid) => {
        const { auth: sdk, db } = await import('/src/firebase.js');
        const source = await (await fetch('/src/firebase.js')).text();
        const moduleUrl = source.match(/"([^"\n]*firebase_firestore\.js[^"\n]*)"/)?.[1];
        if (!moduleUrl) throw new Error('Không tìm thấy URL module Firestore do Vite phục vụ.');
        const { collection, getDocsFromServer } = await import(moduleUrl);
        try {
          await getDocsFromServer(collection(db, 'users', ownerUid, 'history'));
          return { email: sdk.currentUser?.email, code: 'unexpected-success' };
        } catch (error) {
          return { email: sdk.currentUser?.email, code: error.code, message: error.message };
        }
      }, uidA);
      assert.equal(cross.email, accounts.b);
      assert.equal(cross.code, 'permission-denied', JSON.stringify(cross));
      await page.goto(`${base}/profile`);
      await page.getByText('0 lần', { exact: true }).waitFor();
      return `Lịch sử của B trống, Hồ sơ hiển thị 0 lượt. SDK đọc users/${uidA}/history bằng phiên B trả ${cross.code}: ${cross.message}`;
    });
    await step('e', async () => {
      await logout(page);
      await login(page, accounts.admin);
      await page.goto(`${base}/admin`);
      const unavailable = page.getByText('Chưa có số liệu theo schema mới.', { exact: true });
      await unavailable.waitFor();
      return await unavailable.innerText();
    });
  } finally {
    await context.close();
    const videoPath = path.join(output, 'video', 'part1.webm');
    await video.saveAs(videoPath);
    await video.delete();
    await browser.close();
    await writeFile(path.join(output, 'results.json'), JSON.stringify({ start, finish: new Date().toISOString(), video: 'artifacts/video/part1.webm', results }, null, 2));
  }
  process.exitCode = Number(results.some((result) => !result.passed));
}

main().catch((error) => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
