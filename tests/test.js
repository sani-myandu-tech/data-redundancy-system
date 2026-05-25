/**
 * tests/test.js
 * Manual test cases for the Data Redundancy Removal System
 * Run: node tests/test.js (ensure server is running on localhost:5000)
 */

const BASE_URL = 'http://localhost:5000/api';

// ─── Utility ──────────────────────────────────────────────────────────────────
async function request(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(`${BASE_URL}${path}`, opts);
  const data = await res.json();
  return { status: res.status, data };
}

function pass(msg) { console.log(`  ✅ PASS: ${msg}`); }
function fail(msg, got) { console.error(`  ❌ FAIL: ${msg} | Got:`, got); }

// ─── Test Runner ──────────────────────────────────────────────────────────────
async function runTests() {
  console.log('\n══════════════════════════════════════════════');
  console.log('  🧪 DRRS — Test Suite');
  console.log('══════════════════════════════════════════════\n');

  let passed = 0, failed = 0;

  // ── Test 1: Health Check
  console.log('📋 Test 1: Health Check');
  try {
    const { status, data } = await request('GET', '/health');
    if (status === 200 && data.status === 'online') { pass('Server is online'); passed++; }
    else { fail('Server not online', data); failed++; }
  } catch { fail('Server unreachable — is it running?'); failed++; }

  // ── Test 2: Valid Submission
  console.log('\n📋 Test 2: Valid User Submission');
  try {
    const { status, data } = await request('POST', '/users/submit', {
      name: 'Test User',
      email: `test_${Date.now()}@example.com`,
      department: 'Engineering',
    });
    if (status === 201 && data.success) { pass('New user stored successfully'); passed++; }
    else { fail('Valid user not stored', data); failed++; }
  } catch (e) { fail('Request failed', e.message); failed++; }

  // ── Test 3: Duplicate Submission
  console.log('\n📋 Test 3: Duplicate Detection');
  const dupEmail = `dup_${Date.now()}@test.com`;
  try {
    await request('POST', '/users/submit', { name: 'Dup User', email: dupEmail });
    const { status, data } = await request('POST', '/users/submit', { name: 'Dup User', email: dupEmail });
    if (status === 409 && data.duplicate === true) { pass('Duplicate correctly rejected (409)'); passed++; }
    else { fail('Duplicate not caught', data); failed++; }
  } catch (e) { fail('Request failed', e.message); failed++; }

  // ── Test 4: Missing Required Fields
  console.log('\n📋 Test 4: Missing Required Fields');
  try {
    const { status, data } = await request('POST', '/users/submit', { name: '' });
    if (status === 400 && !data.success) { pass('Empty fields rejected (400)'); passed++; }
    else { fail('Should have rejected empty fields', data); failed++; }
  } catch (e) { fail('Request failed', e.message); failed++; }

  // ── Test 5: Invalid Email
  console.log('\n📋 Test 5: Invalid Email Format');
  try {
    const { status, data } = await request('POST', '/users/submit', { name: 'Test', email: 'not-an-email' });
    if (status === 400 && !data.success) { pass('Invalid email rejected (400)'); passed++; }
    else { fail('Invalid email should have been rejected', data); failed++; }
  } catch (e) { fail('Request failed', e.message); failed++; }

  // ── Test 6: Check Duplicate Endpoint
  console.log('\n📋 Test 6: Real-Time Duplicate Check Endpoint');
  try {
    const { status, data } = await request('GET', '/users/check-duplicate?email=nonexistent@test.com');
    if (status === 200 && data.isDuplicate === false) { pass('Non-existent email returns isDuplicate=false'); passed++; }
    else { fail('Check endpoint returned unexpected result', data); failed++; }
  } catch (e) { fail('Request failed', e.message); failed++; }

  // ── Test 7: Analytics Endpoint
  console.log('\n📋 Test 7: Analytics Endpoint');
  try {
    const { status, data } = await request('GET', '/users/analytics');
    if (status === 200 && data.success && typeof data.analytics.totalUsers === 'number') {
      pass('Analytics endpoint returns valid data'); passed++;
    } else { fail('Analytics data invalid', data); failed++; }
  } catch (e) { fail('Request failed', e.message); failed++; }

  // ── Test 8: Get All Users
  console.log('\n📋 Test 8: Get All Users (Paginated)');
  try {
    const { status, data } = await request('GET', '/users?page=1&limit=5');
    if (status === 200 && data.success && Array.isArray(data.data)) {
      pass('Users list returned correctly'); passed++;
    } else { fail('Users list invalid', data); failed++; }
  } catch (e) { fail('Request failed', e.message); failed++; }

  // ── Test 9: Duplicate Logs
  console.log('\n📋 Test 9: Duplicate Logs Endpoint');
  try {
    const { status, data } = await request('GET', '/users/logs');
    if (status === 200 && data.success && Array.isArray(data.data)) {
      pass('Duplicate logs returned correctly'); passed++;
    } else { fail('Logs endpoint failed', data); failed++; }
  } catch (e) { fail('Request failed', e.message); failed++; }

  // ─── Summary
  console.log('\n══════════════════════════════════════════════');
  console.log(`  Results: ${passed} passed, ${failed} failed`);
  console.log(`  Score:   ${Math.round((passed / (passed + failed)) * 100)}%`);
  console.log('══════════════════════════════════════════════\n');
}

runTests().catch(console.error);
