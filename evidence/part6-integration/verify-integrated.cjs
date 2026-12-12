const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const path = require('node:path');
const { chromium } = require(process.env.ECOSORT_PLAYWRIGHT || 'playwright');

const base = 'http://127.0.0.1:5173';
const sample = path.join(__dirname, '../part1/samples/cardboard.png');
const suffix = randomUUID();
const ownerEmail = 'integration-a-' + suffix + '@example.test';
const otherEmail = 'integration-b-' + suffix + '@example.test';
const adminEmail = process.env.ECOSORT_ADMIN_EMAIL || 'admin@ecosort.ai';
const password = 'IntegrationDemo!2026';
const adminPassword = process.env.ECOSORT_ADMIN_PASSWORD || 'EcoSortDemo!2026';
const note = 'Integrated verification ' + suffix;

async function authenticate(page, mode, email, secret) {
  await page.goto(base + '/' + mode);
  if (mode === 'register') await page.locator('input[type=text]').fill('Integration Tester');
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill(secret);
  await page.locator('button[type=submit]').click();
  await page.waitForURL('**/scan');
  const session = await page.evaluate(async () => {
    const { auth } = await import('/src/firebase.js');
    await auth.authStateReady();
    return { uid: auth.currentUser?.uid, email: auth.currentUser?.email };
  });
  assert.ok(session.uid);
  assert.equal(session.email, email);
  return session.uid;
}

async function getApprovedReport(page, userNote) {
  return page.evaluate(async (note) => {
    const { db } = await import('/src/firebase.js');
    const source = await (await fetch('/src/firebase.js')).text();
    const moduleUrl = source.match(/"([^"\n]*firebase_firestore\.js[^"\n]*)"/)?.[1];
    if (!moduleUrl) throw Error('Không tìm thấy module Firestore từ Vite');
    const sdk = await import(moduleUrl);
    const snapshot = await sdk.getDocsFromServer(sdk.collection(db, 'misclassifications'));
    const entry = snapshot.docs.find((candidate) => candidate.data().userNote === note);
    if (!entry) return null;
    const data = entry.data();
    return { id: entry.id, reporterUid: data.reporterUid, reviewedByUid: data.reviewedByUid,
      status: data.status, reviewedAt: data.reviewedAt?.toMillis() };
  }, userNote);
}

async function crossRead(page, ownerUid, reportId) {
  return page.evaluate(async ({ ownerUid, reportId }) => {
    const { db } = await import('/src/firebase.js');
    const source = await (await fetch('/src/firebase.js')).text();
    const moduleUrl = source.match(/"([^"\n]*firebase_firestore\.js[^"\n]*)"/)?.[1];
    if (!moduleUrl) throw Error('Không tìm thấy module Firestore từ Vite');
    const sdk = await import(moduleUrl);
    const outcomes = [];
    for (const read of [
      () => sdk.getDocsFromServer(sdk.collection(db, 'users', ownerUid, 'history')),
      () => sdk.getDocFromServer(sdk.doc(db, 'misclassifications', reportId)),
    ]) {
      try {
        await read();
        outcomes.push('unexpected-success');
      } catch (error) {
        outcomes.push(error.code);
      }
    }
    return outcomes;
  }, { ownerUid, reportId });
}

async function main() {
  const browser = await chromium.launch({ channel: process.env.ECOSORT_BROWSER || 'chrome', headless: true });
  const context = await browser.newContext();
  await context.route('**/*', (route) =>
    new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(15000);

  try {
    const ownerUid = await authenticate(page, 'register', ownerEmail, password);
    await page.getByTitle('Đăng xuất', { exact: true }).click();
    assert.equal(await authenticate(page, 'login', ownerEmail, password), ownerUid);
    console.log('PASS: A đăng ký và đăng nhập lại với cùng UID');

    await page.locator('input[type=file]').setInputFiles(sample);
    const scan = page.waitForResponse((response) =>
      response.url().endsWith('/api/predict') && response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Phân Tích AI Ngay' }).click();
    const prediction = await scan;
    assert.ok(prediction.ok(), 'POST /api/predict HTTP ' + prediction.status());
    const result = await prediction.json();
    assert.ok(result.class);
    await page.getByRole("button", { name: "Phân Tích AI Ngay" }).waitFor();

    const views = await context.newPage();
    views.setDefaultTimeout(15000);
    await views.goto(base + '/history');
    const title = views.locator('.history-item-title').first();
    await title.waitFor();
    assert.equal(await title.innerText(), result.class);
    await views.reload();
    await title.waitFor();
    assert.equal(await title.innerText(), result.class);
    assert.equal(await views.locator('.history-item-card').count(), 1);
    console.log('PASS: Quét trả 200, Lịch sử giữ 1 lượt sau reload');

    await views.goto(base + '/statistics');
    const total = views.locator('.admin-kpi-card').filter({ hasText: 'Tổng Lượt Quét' }).getByRole('heading');
    await total.filter({ hasText: /^1$/ }).waitFor();
    assert.equal(Number(await total.innerText()), 1);
    await views.goto(base + '/profile');
    await views.getByText('1 lần', { exact: true }).waitFor();
    await views.close();
    console.log('PASS: Thống kê và Hồ sơ đều hiển thị 1 lượt');

    await page.getByRole('button', { name: /Báo cáo để cải thiện/ }).click();
    const form = page.locator('.edit-user-card');
    await form.getByPlaceholder(/Ví dụ/).fill(note);
    await form.getByRole('button', { name: 'Gửi Báo Cáo' }).click();
    await form.getByRole('heading', { name: 'Cảm ơn đóng góp của bạn!' }).waitFor();
    await form.getByRole('button', { name: 'Đóng', exact: true }).click();
    await page.getByTitle('Đăng xuất', { exact: true }).click();
    const adminUid = await authenticate(page, 'login', adminEmail, adminPassword);
    await page.goto(base + '/admin/feedback');
    const report = page.getByText(note, { exact: true }).locator('xpath=../..');
    await report.getByRole('button', { name: 'Duyệt', exact: true }).click();
    await page.getByText('Đã duyệt báo cáo.', { exact: true }).waitFor();
    const saved = await getApprovedReport(page, note);
    assert.equal(saved.reporterUid, ownerUid);
    assert.equal(saved.reviewedByUid, adminUid);
    assert.equal(saved.status, 'APPROVED');
    assert.ok(Number.isFinite(saved.reviewedAt));
    console.log('PASS: A gửi báo sai, Admin duyệt, đọc lại Firestore có APPROVED và UID/thời gian');

    await page.getByTitle('Đăng xuất', { exact: true }).click();
    const otherUid = await authenticate(page, 'register', otherEmail, password);
    assert.notEqual(otherUid, ownerUid);
    await page.goto(base + '/history');
    await page.getByRole('heading', { name: 'Chưa Có Nhật Ký Quét Nào' }).waitFor();
    await page.goto(base + '/statistics');
    await page.getByText('Bạn chưa có lượt quét nào.', { exact: true }).waitFor();
    await page.goto(base + '/profile');
    await page.getByText('0 lần', { exact: true }).waitFor();
    assert.deepEqual(await crossRead(page, ownerUid, saved.id), ['permission-denied', 'permission-denied']);
    console.log('PASS: B có 0 lượt, đọc lịch sử và báo cáo của A đều permission-denied');
    console.log('Playwright integrated scenario: 5/5 checkpoints passed');
  } finally {
    await browser.close();
  }
}

main().catch((error) => { console.error(error.stack || error); process.exitCode = 1; });
