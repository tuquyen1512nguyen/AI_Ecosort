const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { chromium } = require(process.env.ECOSORT_PLAYWRIGHT || 'playwright');

const base = 'http://127.0.0.1:5173';
const password = 'EcoSortDemo!2026';
const email = `Harden-${randomUUID()}@ecosort.ai`;
const name = 'Kiểm thử Hồ sơ';
const displayName = 'Hồ sơ đã cập nhật';
const adminEmail = 'admin@ecosort.ai';

async function login(page, emailAddress) {
  await page.goto(`${base}/login`);
  await page.locator('input[type=email]').fill(emailAddress);
  await page.locator('input[type=password]').fill(password);
  await page.locator('button[type=submit]').click();
  await page.waitForURL('**/scan');
}

async function firestore(page, action, uid) {
  return page.evaluate(async ({ action, uid }) => {
    const { auth, db } = await import('/src/firebase.js');
    await auth.authStateReady();
    const source = await (await fetch('/src/firebase.js')).text();
    const moduleUrl = source.match(/"([^"\n]*firebase_firestore\.js[^"\n]*)"/)?.[1];
    if (!moduleUrl) throw new Error('Không tìm thấy module Firestore từ Vite');
    const sdk = await import(moduleUrl);
    const currentUid = auth.currentUser.uid;
    const ref = sdk.doc(db, 'users', uid ?? currentUid);
    if (action === 'self-demotion') {
      try {
        await sdk.updateDoc(ref, { role: 'user' });
        return 'unexpected-success';
      } catch (error) {
        return error.code;
      }
    }
    return { uid: currentUid, profile: (await sdk.getDocFromServer(ref)).data() };
  }, { action, uid });
}

async function removeProfileFixture(page, uid) {
  const url = 'http://127.0.0.1:8080/v1/projects/demo-ecosort-history/databases/(default)/documents/users/' + encodeURIComponent(uid);
  const response = await fetch(url, { method: 'DELETE', headers: { Authorization: 'Bearer owner' } });
  assert.ok(response.ok, await response.text());
  assert.equal((await firestore(page, 'read')).profile, undefined);
}

async function main() {
  const browser = await chromium.launch({ channel: process.env.ECOSORT_BROWSER || 'chrome', headless: true });
  try {
    const context = await browser.newContext();
    await context.route('**/*', (route) => new URL(route.request().url()).hostname === '127.0.0.1'
      ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    let uid;
    let passed = 0;

    async function step(label, check) {
      try {
        await check();
        passed++;
        console.log(`PASS: ${label}`);
      } catch (error) {
        console.error(`FAIL: ${label}\n${error.stack || error}`);
      }
    }

    await step('Đăng ký, đăng nhập lại và lưu khi thiếu hồ sơ Firestore', async () => {
      await page.goto(`${base}/register`);
      await page.locator('input[type=text]').fill(name);
      await page.locator('input[type=email]').fill(email);
      await page.locator('input[type=password]').fill(password);
      await page.locator('button[type=submit]').click();
      await page.waitForURL('**/scan');
      const registered = await firestore(page, 'read');
      uid = registered.uid;
      assert.equal(registered.profile.email, email.toLowerCase());
      assert.equal(registered.profile.role, 'user');
      assert.equal(registered.profile.status, 'active');
      assert.equal(registered.profile.ecoPoints, 0);

      await page.getByTitle('Đăng xuất', { exact: true }).click();
      await login(page, email);
      await removeProfileFixture(page, uid);
      await page.goto(`${base}/profile`);
      const form = page.locator('form').filter({ has: page.getByRole('button', { name: 'Lưu Thay Đổi' }) });
      await form.locator('input[type=text]').first().fill(displayName);
      await form.getByRole('button', { name: 'Lưu Thay Đổi' }).click();
      await page.getByText('Đã cập nhật hồ sơ cá nhân và đồng bộ lên Firestore thành công!', { exact: true }).waitFor();
      assert.equal((await firestore(page, 'read')).profile.displayName, displayName);
      await page.goto(`${base}/admin`);
      await page.getByRole('heading', { name: /Yêu Cầu Quyền Quản Trị/ }).waitFor();
    });

    await step('Lưu vị trí khi thiếu hồ sơ Firestore và xóa vị trí', async () => {
      assert.ok(uid, 'Cần tài khoản đã đăng ký ở ca trước');
      await removeProfileFixture(page, uid);
      await page.goto(`${base}/profile`);
      await page.getByRole('button', { name: 'Nhập địa chỉ thủ công' }).click();
      const address = '54 Nguyễn Lương Bằng, Liên Chiểu, Đà Nẵng';
      await page.getByPlaceholder(/Nhập địa chỉ hiện tại/).fill(address);
      const put = page.waitForResponse((r) => r.url().endsWith('/api/users/me/location') && r.request().method() === 'PUT');
      await page.getByRole('button', { name: 'Lưu địa chỉ', exact: true }).click();
      const saved = await put;
      assert.ok(saved.ok(), `PUT ${saved.status()}: ${await saved.text()}`);
      await page.getByTitle('Xóa vị trí đã lưu').waitFor();
      assert.equal((await firestore(page, 'read')).profile.address, address);
      const del = page.waitForResponse((r) => r.url().endsWith('/api/users/me/location') && r.request().method() === 'DELETE');
      await page.getByTitle('Xóa vị trí đã lưu').click();
      const removed = await del;
      assert.ok(removed.ok(), `DELETE ${removed.status()}: ${await removed.text()}`);
      await page.getByText('Đã xóa vị trí hiện tại khỏi tài khoản.', { exact: true }).waitFor();
      assert.equal((await firestore(page, 'read')).profile.location_source, null);
    });

    await step('Admin đổi role, khóa/mở khóa và tự hạ quyền bị từ chối', async () => {
      assert.ok(uid, 'Cần UID người dùng thử nghiệm');
      await page.getByTitle('Đăng xuất', { exact: true }).click();
      await login(page, adminEmail);
      await page.goto(`${base}/admin/users`);
      const target = page.getByRole('row').filter({ hasText: email.toLowerCase() });
      const self = page.getByRole('row').filter({ hasText: adminEmail });
      await self.getByRole('button', { name: 'Hạ User', exact: true }).waitFor();
      assert.equal(await self.getByRole('button', { name: 'Hạ User', exact: true }).isDisabled(), true);
      assert.equal(await self.getByRole('button', { name: 'Khóa', exact: true }).isDisabled(), true);
      assert.equal(await self.getByRole('button', { name: 'Xóa hồ sơ', exact: true }).isDisabled(), true);
      assert.equal(await firestore(page, 'self-demotion'), 'permission-denied');

      await target.getByRole('button', { name: 'Gán Admin', exact: true }).click();
      await target.getByRole('button', { name: 'Hạ User', exact: true }).waitFor();
      assert.equal((await firestore(page, 'read', uid)).profile.role, 'admin');
      await target.getByRole('button', { name: 'Khóa', exact: true }).click();
      await target.getByRole('button', { name: 'Mở', exact: true }).waitFor();
      assert.equal((await firestore(page, 'read', uid)).profile.status, 'locked');
      await target.getByRole('button', { name: 'Mở', exact: true }).click();
      await target.getByRole('button', { name: 'Khóa', exact: true }).waitFor();
      assert.equal((await firestore(page, 'read', uid)).profile.status, 'active');
    });

    console.log(`Playwright users/location/Admin: ${passed}/3 passed`);
    process.exitCode = passed === 3 ? 0 : 1;
  } finally {
    await browser.close();
  }
}

main().catch((error) => { console.error(error.stack || error); process.exitCode = 1; });
