process.env.NODE_ENV = 'test';
process.env.USE_IN_MEMORY_DB = 'true';
process.env.JWT_SECRET = 'test_jwt_secret_for_automated_suite';

const assert = require('assert');
const http = require('http');
const { connectDB, disconnectDB } = require('../config/db');
const { seedDatabase } = require('../utils/seed');
const { app } = require('../server');

async function request(server, method, path, { token, body, formData } = {}) {
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}${path}`;
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  let fetchBody = undefined;
  if (formData) {
    fetchBody = formData;
  } else if (body) {
    headers['Content-Type'] = 'application/json';
    fetchBody = JSON.stringify(body);
  }

  const res = await fetch(url, { method, headers, body: fetchBody });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runTests() {
  await connectDB();
  await seedDatabase({ force: true });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    // 1. Public endpoints
    const health = await request(server, 'GET', '/api/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.status, 'ok');

    const villagesRes = await request(server, 'GET', '/api/villages');
    assert.strictEqual(villagesRes.status, 200);
    assert.ok(villagesRes.data.data.length >= 3);
    const v1 = villagesRes.data.data.find((v) => v.code === 'MGR-01');
    const v2 = villagesRes.data.data.find((v) => v.code === 'TDP-02');

    // 2. Citizen registration forces role = citizen (even if role='admin' injected)
    const regRes = await request(server, 'POST', '/api/auth/register', {
      body: {
        fullName: 'Test Villager',
        email: 'testvillager@example.com',
        mobileNumber: '9123456789',
        password: 'Password@123',
        role: 'admin',
        villageId: v1._id
      }
    });
    assert.strictEqual(regRes.status, 201);
    assert.strictEqual(regRes.data.user.role, 'citizen');
    const citizenToken = regRes.data.token;

    // 3. Login as Staff (v1) and Admin
    const staffLogin = await request(server, 'POST', '/api/auth/login', {
      body: { identifier: 'staff.mangalagiri@gramaseva.gov.in', password: 'Staff@12345' }
    });
    assert.strictEqual(staffLogin.status, 200);
    assert.strictEqual(staffLogin.data.user.role, 'staff');
    const staffToken = staffLogin.data.token;

    const adminLogin = await request(server, 'POST', '/api/auth/login', {
      body: { identifier: 'admin@gramaseva.gov.in', password: 'Admin@12345' }
    });
    assert.strictEqual(adminLogin.status, 200);
    assert.strictEqual(adminLogin.data.user.role, 'admin');
    const adminToken = adminLogin.data.token;

    // 4. Citizen submits an Emergency issue
    const issueForm = new FormData();
    issueForm.append('title', 'Sparking electric transformer near Panchayat');
    issueForm.append('description', 'Sparking wires observed after rain near Ward 2 junction.');
    issueForm.append('category', 'Electricity Problems');
    issueForm.append('priority', 'Emergency');
    issueForm.append('villageId', v1._id);
    issueForm.append('latitude', '16.4310');
    issueForm.append('longitude', '80.5685');

    const createIssueRes = await request(server, 'POST', '/api/issues', {
      token: citizenToken,
      formData: issueForm
    });
    assert.strictEqual(createIssueRes.status, 201);
    const createdIssue = createIssueRes.data.data;
    assert.strictEqual(createdIssue.priority, 'Emergency');
    assert.strictEqual(createdIssue.status, 'Not Started');

    // 5. Citizen cannot access other citizen's issues or staff/admin endpoints
    const citizenListRes = await request(server, 'GET', '/api/issues', { token: citizenToken });
    assert.strictEqual(citizenListRes.status, 200);
    assert.strictEqual(citizenListRes.data.data.length, 1);

    const citizenForbiddenFunds = await request(server, 'GET', '/api/funds', { token: citizenToken });
    assert.strictEqual(citizenForbiddenFunds.status, 403);

    // 6. Staff only sees assigned village (v1) issues, not v2 issues
    const staffIssuesRes = await request(server, 'GET', '/api/issues', { token: staffToken });
    assert.strictEqual(staffIssuesRes.status, 200);
    assert.ok(staffIssuesRes.data.data.every((i) => String(i.villageId._id) === String(v1._id)));

    // 6b. Citizen uploads an issue photo directly on the existing complaint before completion
    const citizenPhotoForm = new FormData();
    const photoBytes = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64'
    );
    citizenPhotoForm.append('images', new Blob([photoBytes], { type: 'image/png' }), 'issue-site.png');
    const citizenPhotoRes = await request(server, 'POST', `/api/issues/${createdIssue._id}/photos`, {
      token: citizenToken,
      formData: citizenPhotoForm
    });
    assert.strictEqual(citizenPhotoRes.status, 200);
    assert.strictEqual(citizenPhotoRes.data.data.images.length, 1);

    // 7. Staff cannot mark issue Completed without description & photo
    const badCompleteForm = new FormData();
    badCompleteForm.append('status', 'Completed');
    const badCompleteRes = await request(server, 'PATCH', `/api/issues/${createdIssue._id}/status`, {
      token: staffToken,
      formData: badCompleteForm
    });
    assert.strictEqual(badCompleteRes.status, 400);

    // 8. Staff changes status to Pending (priority must stay Emergency)
    const pendingForm = new FormData();
    pendingForm.append('status', 'Pending');
    pendingForm.append('remarks', 'Lineman dispatched to site');
    const pendingRes = await request(server, 'PATCH', `/api/issues/${createdIssue._id}/status`, {
      token: staffToken,
      formData: pendingForm
    });
    assert.strictEqual(pendingRes.status, 200);
    assert.strictEqual(pendingRes.data.data.status, 'Pending');
    assert.strictEqual(pendingRes.data.data.priority, 'Emergency');

    // 9. Staff completes issue with completion description & photo
    const completeForm = new FormData();
    completeForm.append('status', 'Completed');
    completeForm.append('completionDescription', 'Replaced fuse unit and insulated jumper wire.');
    const pngBytes = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64'
    );
    completeForm.append('completionImages', new Blob([pngBytes], { type: 'image/png' }), 'fixed.png');

    const completeRes = await request(server, 'PATCH', `/api/issues/${createdIssue._id}/status`, {
      token: staffToken,
      formData: completeForm
    });
    assert.strictEqual(completeRes.status, 200);
    assert.strictEqual(completeRes.data.data.status, 'Completed');
    assert.strictEqual(completeRes.data.data.priority, 'Emergency');
    assert.strictEqual(completeRes.data.data.completionImages.length, 1);

    // 10. Fund & Expenditure balance guard
    const fundsRes = await request(server, 'GET', '/api/funds', { token: staffToken });
    assert.strictEqual(fundsRes.status, 200);
    const v1Fund = fundsRes.data.data[0];

    const overBudgetForm = new FormData();
    overBudgetForm.append('fundAllocationId', v1Fund._id);
    overBudgetForm.append('estimatedCost', '99999999');
    overBudgetForm.append('actualCost', '99999999');
    overBudgetForm.append('description', 'Attempted over-budget entry');

    const overBudgetRes = await request(server, 'POST', '/api/expenditures', {
      token: staffToken,
      formData: overBudgetForm
    });
    assert.strictEqual(overBudgetRes.status, 400);
    assert.strictEqual(overBudgetRes.data.requiresAdminException, true);

    // Valid expenditure within remaining balance
    const validExpForm = new FormData();
    validExpForm.append('issueId', createdIssue._id);
    validExpForm.append('fundAllocationId', v1Fund._id);
    validExpForm.append('estimatedCost', '5000');
    validExpForm.append('actualCost', '4500');
    validExpForm.append('description', 'Insulator replacement and lineman labor');
    const validExpRes = await request(server, 'POST', '/api/expenditures', {
      token: staffToken,
      formData: validExpForm
    });
    assert.strictEqual(validExpRes.status, 201);

    // 11. Admin Dashboard & Village Report
    const adminDashRes = await request(server, 'GET', '/api/reports/dashboard', { token: adminToken });
    assert.strictEqual(adminDashRes.status, 200);
    assert.ok(adminDashRes.data.data.counts.total >= 6);
    assert.ok(adminDashRes.data.data.charts.byCategory.length > 0);
    assert.ok(adminDashRes.data.data.charts.fundVsExpenditure.length >= 3);

    // 12. Notifications check for citizen
    const notifRes = await request(server, 'GET', '/api/notifications', { token: citizenToken });
    assert.strictEqual(notifRes.status, 200);
    assert.ok(notifRes.data.unreadCount >= 2);

    // 13. Staff cannot access v2 village fund directly
    const adminFundCreate = await request(server, 'POST', '/api/funds', {
      token: adminToken,
      body: {
        villageId: v2._id,
        projectName: 'Tadepalli Culvert Grant',
        financialYear: '2026-27',
        allocatedAmount: 100000
      }
    });
    assert.strictEqual(adminFundCreate.status, 201);
    const v2Fund = adminFundCreate.data.data;

    const crossVillageExp = new FormData();
    crossVillageExp.append('fundAllocationId', v2Fund._id);
    crossVillageExp.append('estimatedCost', '1000');
    crossVillageExp.append('actualCost', '1000');
    crossVillageExp.append('description', 'Cross-village unauthorized attempt');
    const crossVillageRes = await request(server, 'POST', '/api/expenditures', {
      token: staffToken,
      formData: crossVillageExp
    });
    assert.strictEqual(crossVillageRes.status, 403);

    console.log('ALL 13 BACKEND INTEGRATION TESTS PASSED!');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  }
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
