import assert from 'assert';

const BASE_URL = 'http://localhost:3000';

async function runAuthAndAdminTests() {
  console.log('===========================================================');
  console.log('🛡️ DEDSEC AI: AUTHENTICATION & ADMIN CONTROL CENTER TESTS');
  console.log('===========================================================\n');

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    process.stdout.write(`• Testing: ${name}... `);
    try {
      await fn();
      console.log('✅ PASS');
      passed++;
    } catch (err) {
      console.log('❌ FAIL');
      console.error('  Error:', err.message || err);
      failed++;
    }
  }

  let adminToken = '';
  let standardUserToken = '';
  let createdUserId = '';

  // 1. Root Admin Account Login
  await test('Root admin login (admin1410zx@gmail.com / AdminZX)', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin1410zx@gmail.com',
        password: 'AdminZX'
      })
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.user.email, 'admin1410zx@gmail.com');
    assert.strictEqual(data.user.role, 'admin');
    assert(data.token && data.token.length >= 32);
    adminToken = data.token;
  });

  // 2. Invalid Credentials Rejected
  await test('Invalid login rejected with 401', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin1410zx@gmail.com',
        password: 'WrongPassword123'
      })
    });

    assert.strictEqual(res.status, 401);
  });

  // 3. Admin Session Verification
  await test('Session verification returns authenticated admin profile', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/session`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.authenticated, true);
    assert.strictEqual(data.user.email, 'admin1410zx@gmail.com');
    assert.strictEqual(data.user.role, 'admin');
    assert(data.featureFlags !== undefined);
  });

  // 4. Existing Chats Preserved in Admin Account
  await test('Admin account has all existing workspace conversations claimed', async () => {
    const res = await fetch(`${BASE_URL}/api/conversations`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert(Array.isArray(data.conversations));
    // Verify conversations have userId assigned
    for (const c of data.conversations) {
      assert(c.userId, `Conversation ${c.id} should have a userId assigned`);
    }
  });

  // 5. Standard User Registration & Isolation
  const testEmail = `operator_${Date.now()}@dedsec.ai`;
  await test('Public registration creates standard USER account', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'UserPass123!',
        name: 'Field Operator'
      })
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.user.email, testEmail);
    assert.strictEqual(data.user.role, 'user');
    assert(data.token);
    standardUserToken = data.token;
  });

  // 6. Access Control: Standard User Denied Admin Endpoints
  await test('Standard user forbidden from accessing Admin Endpoints (403)', async () => {
    const res = await fetch(`${BASE_URL}/api/admin/users`, {
      headers: { Authorization: `Bearer ${standardUserToken}` }
    });

    assert.strictEqual(res.status, 403);
  });

  // 7. Admin: List Users
  await test('Admin can list all registered users', async () => {
    const res = await fetch(`${BASE_URL}/api/admin/users`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert(Array.isArray(data.users));
    assert(data.users.length >= 2);
    const rootAdmin = data.users.find((u) => u.email === 'admin1410zx@gmail.com');
    assert(rootAdmin && rootAdmin.role === 'admin');
  });

  // 8. Admin: Create User
  const manualEmail = `agent_${Date.now()}@dedsec.ai`;
  await test('Admin can manually provision a new user', async () => {
    const res = await fetch(`${BASE_URL}/api/admin/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        action: 'create',
        email: manualEmail,
        password: 'SecretPassword99',
        name: 'Agent Phoenix',
        role: 'user'
      })
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.user.email, manualEmail);
    createdUserId = data.user.id;
  });

  // 9. Admin: Toggle User Role & Status
  await test('Admin can promote user to admin and suspend account', async () => {
    // Promote
    const roleRes = await fetch(`${BASE_URL}/api/admin/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        action: 'updateRole',
        userId: createdUserId,
        role: 'admin'
      })
    });
    assert.strictEqual(roleRes.status, 200);
    const roleData = await roleRes.json();
    assert.strictEqual(roleData.user.role, 'admin');

    // Suspend
    const statusRes = await fetch(`${BASE_URL}/api/admin/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        action: 'toggleStatus',
        userId: createdUserId,
        status: 'suspended'
      })
    });
    assert.strictEqual(statusRes.status, 200);
    const statusData = await statusRes.json();
    assert.strictEqual(statusData.user.status, 'suspended');
  });

  // 10. Admin: Safeguard Root Admin Protection
  await test('Root admin cannot be demoted or deleted', async () => {
    const listRes = await fetch(`${BASE_URL}/api/admin/users`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const { users } = await listRes.json();
    const rootAdmin = users.find((u) => u.email === 'admin1410zx@gmail.com');

    // Attempt demotion
    const demoteRes = await fetch(`${BASE_URL}/api/admin/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        action: 'updateRole',
        userId: rootAdmin.id,
        role: 'user'
      })
    });
    assert.strictEqual(demoteRes.status, 400);

    // Attempt deletion
    const delRes = await fetch(`${BASE_URL}/api/admin/users?id=${rootAdmin.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(delRes.status, 400);
  });

  // 11. Admin: Feature Flags Control
  await test('Admin can update system feature flags globally', async () => {
    const res = await fetch(`${BASE_URL}/api/admin/features`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        enableWebSearch: true,
        enableAutoRouting: true,
        allowPublicRegistration: true
      })
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.featureFlags.enableWebSearch, true);
    assert.strictEqual(data.featureFlags.enableAutoRouting, true);
  });

  // 12. Admin: System Telemetry Stats
  await test('Admin stats returns comprehensive system metrics', async () => {
    const res = await fetch(`${BASE_URL}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert(data.stats.totalUsers >= 2);
    assert(data.stats.adminCount >= 1);
    assert(data.stats.totalConversations >= 0);
  });

  // 13. Admin: Clean Up Provisioned Test User
  await test('Admin deletes provisioned test user cleanly', async () => {
    const res = await fetch(`${BASE_URL}/api/admin/users?id=${createdUserId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
  });

  // 14. Logout Flow
  await test('Logout invalidates active session', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${standardUserToken}` }
    });

    assert.strictEqual(res.status, 200);

    // Verify session is now invalid
    const checkRes = await fetch(`${BASE_URL}/api/auth/session`, {
      headers: { Authorization: `Bearer ${standardUserToken}` }
    });
    const checkData = await checkRes.json();
    assert.strictEqual(checkData.authenticated, false);
  });

  console.log('\n===========================================================');
  console.log(`Auth & Admin Results: ${passed} Passed, ${failed} Failed`);
  console.log('===========================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runAuthAndAdminTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
