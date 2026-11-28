const fs = require('fs');
const path = require('path');

// Load environment from .env.local
const envPath = path.join(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split('\n')) {
    const match = line.match(/^([A-Z_]+)="?(.*?)"?$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].trim();
    }
  }
}

const BASE_URL = 'http://localhost:3001';

async function runTests() {
  console.log('=== AURELI AI NEW ARCHITECTURE, AUTH & PAYMENT TEST SUITE ===\n');
  const results = [];

  // Helper to assert condition
  function record(name, pass, details) {
    const status = pass ? 'PASS' : 'FAIL';
    console.log(`[${status}] ${name} - ${details}`);
    results.push({ name, pass, details });
  }

  // 1. Verify UI Pages respond with 200
  const pages = ['/', '/login', '/signup', '/pricing', '/dashboard', '/settings', '/chat', '/terms', '/privacy', '/about', '/contact'];
  for (const p of pages) {
    try {
      const res = await fetch(`${BASE_URL}${p}`);
      record(`Page Route [${p}]`, res.status === 200, `HTTP ${res.status}`);
    } catch (e) {
      record(`Page Route [${p}]`, false, e.message);
    }
  }

  // 2. Test User Signup Flow
  const testEmail = `test_runner_${Date.now()}@aureli.ai`;
  const testPass = 'Password123!Secure';
  let sessionCookie = '';
  let createdUserId = '';

  try {
    const signupRes = await fetch(`${BASE_URL}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Automation Tester',
        email: testEmail,
        password: testPass,
      }),
    });
    const signupData = await signupRes.json();
    const setCookie = signupRes.headers.get('set-cookie') || '';
    if (setCookie.includes('aureli_session=')) {
      const match = setCookie.match(/aureli_session=([^;]+)/);
      if (match) sessionCookie = match[1];
    }
    createdUserId = signupData.user?.id;
    record(
      'Auth API: Sign Up (/api/auth/signup)',
      signupRes.ok && signupData.success && signupData.user?.email === testEmail,
      `User created: ${signupData.user?.id}, Session Token Generated`
    );
  } catch (e) {
    record('Auth API: Sign Up', false, e.message);
  }

  // 3. Test User Login Flow
  try {
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPass,
        rememberMe: true,
      }),
    });
    const loginData = await loginRes.json();
    const setCookie = loginRes.headers.get('set-cookie') || '';
    if (setCookie.includes('aureli_session=')) {
      const match = setCookie.match(/aureli_session=([^;]+)/);
      if (match) sessionCookie = match[1];
    }
    record(
      'Auth API: Log In (/api/auth/login)',
      loginRes.ok && loginData.success && loginData.user?.email === testEmail,
      `Signed in as: ${loginData.user?.name} (${loginData.user?.plan} plan)`
    );
  } catch (e) {
    record('Auth API: Log In', false, e.message);
  }

  // 4. Test Current User Session (/api/auth/me)
  try {
    const meRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: {
        Cookie: `aureli_session=${sessionCookie}`,
      },
    });
    const meData = await meRes.json();
    record(
      'Auth API: Current Session (/api/auth/me)',
      meRes.ok && meData.authenticated && meData.user?.email === testEmail,
      `Verified session user: ${meData.user?.name}, plan: ${meData.user?.subscription?.plan}`
    );
  } catch (e) {
    record('Auth API: Current Session', false, e.message);
  }

  // 5. Test Payment Create Order Flow
  let orderId = '';
  try {
    const orderRes = await fetch(`${BASE_URL}/api/payments/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `aureli_session=${sessionCookie}`,
      },
      body: JSON.stringify({
        planId: 'PRO',
        billingCycle: 'monthly',
        currency: 'INR',
        provider: 'razorpay',
      }),
    });
    const orderData = await orderRes.json();
    orderId = orderData.order?.id;
    record(
      'Payment API: Create Order (/api/payments/create-order)',
      orderRes.ok && orderData.success && Boolean(orderId),
      `Order created: ${orderId}, Amount: ${orderData.order?.amount} INR`
    );
  } catch (e) {
    record('Payment API: Create Order', false, e.message);
  }

  // 6. Test Payment Signature Verification & Plan Upgrade
  try {
    const verifyRes = await fetch(`${BASE_URL}/api/payments/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `aureli_session=${sessionCookie}`,
      },
      body: JSON.stringify({
        orderId,
        paymentId: `pay_test_${Date.now()}`,
        signature: 'verified_sandbox_signature',
        planId: 'PRO',
        billingCycle: 'monthly',
        provider: 'razorpay',
      }),
    });
    const verifyData = await verifyRes.json();
    record(
      'Payment API: Verify & Upgrade (/api/payments/verify)',
      verifyRes.ok && verifyData.success && verifyData.subscription?.plan === 'PRO',
      `Subscription upgraded to: ${verifyData.subscription?.plan}, Invoice: ${verifyData.transaction?.invoiceNumber}`
    );
  } catch (e) {
    record('Payment API: Verify & Upgrade', false, e.message);
  }

  // 7. Test Payment History & Invoices
  try {
    const historyRes = await fetch(`${BASE_URL}/api/payments/history`, {
      headers: {
        Cookie: `aureli_session=${sessionCookie}`,
      },
    });
    const historyData = await historyRes.json();
    const hasTx = historyData.transactions && historyData.transactions.length > 0;
    record(
      'Payment API: Transaction History (/api/payments/history)',
      historyRes.ok && hasTx && historyData.subscription?.plan === 'PRO',
      `Found ${historyData.transactions?.length} transaction(s). Latest status: ${historyData.transactions?.[0]?.status}`
    );
  } catch (e) {
    record('Payment API: Transaction History', false, e.message);
  }

  // 8. Test Logout
  try {
    const logoutRes = await fetch(`${BASE_URL}/api/auth/logout`, {
      method: 'POST',
    });
    record(
      'Auth API: Logout (/api/auth/logout)',
      logoutRes.ok,
      'Session cookies cleared'
    );
  } catch (e) {
    record('Auth API: Logout', false, e.message);
  }

  console.log('\n=== TEST RUN COMPLETE ===');
  const totalPassed = results.filter((r) => r.pass).length;
  console.log(`Passed: ${totalPassed} / ${results.length}`);
  if (totalPassed < results.length) {
    process.exit(1);
  }
}

runTests();
