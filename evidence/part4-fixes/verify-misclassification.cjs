const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const path = require('node:path');
const { chromium } = require(process.env.ECOSORT_PLAYWRIGHT || 'playwright');

const base = process.env.ECOSORT_BASE_URL || 'http://127.0.0.1:5174';
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
const firestore = 'http://127.0.0.1:8080/v1/projects/demo-ecosort-history/databases/(default)/documents';
const adminEmail = process.env.ECOSORT_ADMIN_EMAIL || 'admin@ecosort.ai';
const password = process.env.ECOSORT_ADMIN_PASSWORD || 'EcoSortDemo!2026';
const note = 'Report verification ' + randomUUID();
const defaultNote = 'Default report ' + randomUUID();
const legacyId = 'legacy-' + randomUUID();
const sample = path.join(__dirname, '../part1/samples/cardboard.png');

async function emulator(method, resource, fields) {
  const response = await fetch(firestore + '/' + resource, {
    method, headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: fields ? JSON.stringify({ fields }) : undefined,
  });
  assert.ok(response.ok, method + ' ' + resource + ': ' + response.status + ' ' + await response.clone().text());
  return response.json();
}

async function userUid(page) {
  return page.evaluate(async () => {
    const { auth } = await import('/src/firebase.js');
    await auth.authStateReady();
    return auth.currentUser?.uid ?? null;
  });
}

async function reportForm(page) {
  await page.goto(base + '/scan');
  await page.locator('input[type=file]').setInputFiles(sample);
  await page.getByRole('button', { name: 'Phân Tích AI Ngay' }).click();
  await page.getByRole('button', { name: /Báo cáo để cải thiện/ }).click();
  return page.locator('.edit-user-card');
}

async function main() {
  const browser = await chromium.launch({ channel: process.env.ECOSORT_BROWSER || 'chrome', headless: true });
  const context = await browser.newContext({ acceptDownloads: true });
  await context.route('**/*', (route) => new URL(route.request().url()).hostname === '127.0.0.1'
    ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  let reportId, defaultReportId, expectedConfidence, adminUid, approvedAt, originalAdmin, passed = 0;

  async function step(label, run) {
    try {
      await run();
      passed++;
      console.log('PASS: ' + label);
    } catch (error) {
      console.error('FAIL: ' + label + '\n' + (error.stack || error));
      console.error('Page ' + page.url() + ': ' + (await page.locator('body').innerText()).slice(0, 1800));
    }
  }

  async function assertNoSubmission(form) {
    await form.getByText('Đăng nhập bằng Firebase để gửi báo cáo.').waitFor();
    assert.equal(await form.getByRole('button', { name: 'Gửi Báo Cáo' }).isDisabled(), true);
    assert.equal(await userUid(page), null);
  }

  async function readReview(status) {
    const record = await emulator('GET', 'misclassifications/' + reportId);
    assert.equal(record.fields.status.stringValue, status);
    assert.equal(record.fields.reviewedByUid.stringValue, adminUid);
    const timestamp = record.fields.reviewedAt.timestampValue;
    assert.ok(Number.isFinite(Date.parse(timestamp)), timestamp);
    return timestamp;
  }

  try {
    await step('Khách và tài khoản local không gửi được', async () => {
      await assertNoSubmission(await reportForm(page));
      await page.evaluate(() => {
        localStorage.setItem('ecosort_local_session', JSON.stringify({
          uid: 'local-fixture', email: 'local@example.test', displayName: 'Local Fixture', role: 'user',
        }));
      });
      const localForm = await reportForm(page);
      await page.getByTitle('Đăng xuất', { exact: true }).waitFor();
      await assertNoSubmission(localForm);
      await page.evaluate(() => localStorage.removeItem('ecosort_local_session'));
    });

    await step('Người dùng gửi báo cáo và Firestore lưu đúng schema', async () => {
      await page.goto(base + '/register');
      await page.locator('input[type=text]').fill('Report Tester');
      await page.locator('input[type=email]').fill(randomUUID() + '@example.test');
      await page.locator('input[type=password]').fill('ReportDemo!2026');
      await page.locator('button[type=submit]').click();
      await page.waitForURL('**/scan');
      const uid = await userUid(page);
      assert.ok(uid);
      const form = await reportForm(page);
      expectedConfidence = Number((await page.locator('.confidence-pill span').textContent()).split('%')[0]);
      await form.locator('select').nth(0).selectOption('wrong_category');
      await form.locator('select').nth(1).selectOption({ label: 'Thùng bìa carton / Giấy báo' });
      await form.getByRole('button', { name: 'Sinh Hoạt' }).click();
      await form.getByPlaceholder(/Ví dụ/).fill(note);
      assert.equal(await form.getByPlaceholder(/Ví dụ/).getAttribute('maxlength'), '2000');
      await form.getByRole('button', { name: 'Gửi Báo Cáo' }).click();
      await form.getByRole('heading', { name: 'Cảm ơn đóng góp của bạn!' }).waitFor();
      await form.getByRole('button', { name: 'Đóng', exact: true }).click();
      await form.waitFor({ state: 'hidden' });
      const list = await emulator('GET', 'misclassifications?pageSize=1000');
      const record = list.documents.find((entry) => entry.fields.userNote?.stringValue === note);
      assert.ok(record);
      reportId = record.name.split('/').at(-1);
      const fields = record.fields;
      assert.deepEqual(Object.keys(fields).sort(), [
        'reporterUid', 'predictedClass', 'predictedType', 'confidence', 'reason', 'suggestedClass',
        'suggestedCategory', 'userNote', 'serverTimestamp', 'status',
      ].sort());
      assert.equal(fields.reporterUid.stringValue, uid);
      assert.equal(fields.status.stringValue, 'PENDING');
      assert.equal(fields.reason.stringValue, 'wrong_category');
      assert.equal(fields.suggestedCategory.stringValue, 'NON_RECYCLABLE');
      assert.ok(fields.predictedClass.stringValue);
      assert.ok(fields.predictedType.stringValue);
      const confidence = Number(fields.confidence.doubleValue ?? fields.confidence.integerValue);
      assert.ok(confidence >= 0 && confidence <= 100);
      assert.equal(confidence, expectedConfidence);
      assert.ok(Number.isFinite(Date.parse(fields.serverTimestamp.timestampValue)));
    });

    await step('Gửi báo cáo với lý do và danh mục mặc định', async () => {
      const form = await reportForm(page);
      await form.getByPlaceholder(/Ví dụ/).fill(defaultNote);
      await form.getByRole('button', { name: 'Gửi Báo Cáo' }).click();
      await form.getByRole('heading', { name: 'Cảm ơn đóng góp của bạn!' }).waitFor();
      await form.getByRole('button', { name: 'Đóng', exact: true }).click();
      await form.waitFor({ state: 'hidden' });
      const list = await emulator('GET', 'misclassifications?pageSize=1000');
      const record = list.documents.find((entry) => entry.fields.userNote?.stringValue === defaultNote);
      assert.ok(record);
      defaultReportId = record.name.split('/').at(-1);
      assert.equal(record.fields.reason.stringValue, 'wrong_item');
      assert.equal(record.fields.suggestedClass.stringValue, 'Chưa nêu');
      assert.equal(record.fields.suggestedCategory.stringValue, 'RECYCLABLE');
      assert.equal(record.fields.status.stringValue, 'PENDING');
    });

    await step('Admin thấy báo cáo mới và cũ, duyệt và xuất JSON đúng trường', async () => {
      assert.ok(reportId);
      await emulator('PATCH', 'misclassifications/' + legacyId, { userNote: { stringValue: legacyId } });
      await page.getByTitle('Đăng xuất', { exact: true }).click();
      await page.goto(base + '/login');
      await page.locator('input[type=email]').fill(adminEmail);
      await page.locator('input[type=password]').fill(password);
      await page.locator('button[type=submit]').click();
      await page.waitForURL('**/scan');
      adminUid = await userUid(page);
      assert.ok(adminUid);
      await page.goto(base + '/admin/feedback');
      await page.getByText(legacyId, { exact: true }).waitFor();
      const row = page.getByText(note, { exact: true }).locator('xpath=../..');
      await row.getByText('Chờ duyệt', { exact: true }).waitFor();
      await row.getByText(expectedConfidence + '% tin cậy', { exact: true }).waitFor();
      console.log('Confidence Scan / Firestore / Admin: ' + expectedConfidence + '%');
      assert.equal(await page.getByTitle('Xóa báo cáo').count(), 0);
      await row.getByRole('button', { name: 'Duyệt', exact: true }).click();
      await page.getByText('Đã duyệt báo cáo.', { exact: true }).waitFor();
      approvedAt = await readReview('APPROVED');

      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Xuất Dữ Liệu Retrain' }).click();
      const stream = await (await download).createReadStream();
      const chunks = [];
      for await (const chunk of stream) chunks.push(chunk);
      const exported = JSON.parse(Buffer.concat(chunks).toString());
      const item = exported.samples.find((entry) => entry.id === reportId);
      assert.deepEqual(Object.keys(item).sort(), ['id', 'predictedClass', 'predictedType', 'confidence',
        'reason', 'suggestedClass', 'suggestedCategory', 'userNote', 'status'].sort());
      assert.equal(item.status, 'APPROVED');
    });

    await step('Admin từ chối và Firestore lưu UID, thời gian duyệt mới', async () => {
      assert.ok(approvedAt);
      const row = page.getByText(note, { exact: true }).locator('xpath=../..');
      await row.getByRole('button', { name: 'Từ chối', exact: true }).click();
      await page.getByText('Đã đánh dấu từ chối báo cáo.', { exact: true }).waitFor();
      assert.ok(Date.parse(await readReview('REJECTED')) > Date.parse(approvedAt));
    });

    await step('Firestore từ chối cả hai quyết định khi quyền bị thu hồi; UI giữ trạng thái', async () => {
      assert.ok(adminUid && reportId);
      originalAdmin = await emulator('GET', 'users/' + adminUid);
      const resource = 'users/' + adminUid + '?updateMask.fieldPaths=status';
      await emulator('PATCH', resource, { status: { stringValue: 'locked' } });
      try {
        const row = page.getByText(note, { exact: true }).locator('xpath=../..');
        const error = page.getByText('Không thể cập nhật báo cáo: permission-denied', { exact: true });
        for (const action of ['Duyệt', 'Từ chối']) {
          await row.getByRole('button', { name: action, exact: true }).click();
          await error.waitFor();
          assert.equal(await page.getByText('Đã duyệt báo cáo.', { exact: true }).count(), 0);
          assert.equal(await page.getByText('Đã đánh dấu từ chối báo cáo.', { exact: true }).count(), 0);
          assert.equal(await row.getByText('Từ chối', { exact: true }).count(), 2);
          assert.equal(await page.getByTitle('Xóa báo cáo').count(), 0);
          await readReview('REJECTED');
          console.log(action + ': ' + await error.textContent());
          await error.waitFor({ state: 'hidden' });
        }
      } finally {
        await emulator('PATCH', resource, { status: originalAdmin.fields.status });
      }
    });

    console.log('Playwright misclassifications: ' + passed + '/6 passed');
    process.exitCode = passed === 6 ? 0 : 1;
  } finally {
    if (defaultReportId) await emulator('DELETE', 'misclassifications/' + defaultReportId);
    if (reportId) await emulator('DELETE', 'misclassifications/' + reportId);
    await emulator('DELETE', 'misclassifications/' + legacyId);
    await browser.close();
  }
}

main().catch((error) => { console.error(error.stack || error); process.exitCode = 1; });
