/**
 * Post-deploy smoke test for the Eirady API (and optional Vercel rewrite proxy).
 *
 * Usage:
 *   node scripts/smoke-test.mjs --api https://<service>.onrender.com [--web https://<project>.vercel.app]
 *
 * Optional env vars for cookie verification:
 *   SMOKE_EMAIL, SMOKE_PASSWORD
 */

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--api' && argv[i + 1]) {
      args.api = argv[i + 1].replace(/\/$/, '');
      i += 1;
    } else if (token === '--web' && argv[i + 1]) {
      args.web = argv[i + 1].replace(/\/$/, '');
      i += 1;
    }
  }
  return args;
}

async function expectOk(label, url, check) {
  const res = await fetch(url, { redirect: 'manual' });
  await check(res);
  console.log(`PASS  ${label} (${res.status})`);
}

async function main() {
  const { api, web } = parseArgs(process.argv.slice(2));
  if (!api) {
    console.error(
      'Usage: node scripts/smoke-test.mjs --api https://<service>.onrender.com [--web https://<project>.vercel.app]',
    );
    process.exit(1);
  }

  let failures = 0;
  const run = async (label, fn) => {
    try {
      await fn();
    } catch (err) {
      failures += 1;
      console.error(`FAIL  ${label}: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  await run('API /health/live', () =>
    expectOk('API /health/live', `${api}/api/v1/health/live`, async (res) => {
      if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
      const body = await res.json();
      if (body.status !== 'ok') throw new Error(`Unexpected body: ${JSON.stringify(body)}`);
    }),
  );

  await run('API /health/ready', () =>
    expectOk('API /health/ready', `${api}/api/v1/health/ready`, async (res) => {
      const body = await res.json();
      if (res.status !== 200 || body.status !== 'ok') {
        throw new Error(`Expected 200 ok, got ${res.status} ${JSON.stringify(body)}`);
      }
      for (const [key, state] of Object.entries(body.checks ?? {})) {
        if (state === 'error') {
          throw new Error(`Dependency check "${key}" failed: ${JSON.stringify(body.checks)}`);
        }
      }
    }),
  );

  await run('API /api/docs disabled in production', () =>
    expectOk('API /api/docs disabled', `${api}/api/docs`, async (res) => {
      if (res.status !== 404) {
        throw new Error(`Expected 404 in production, got ${res.status}`);
      }
    }),
  );

  await run('API /billing/plans public catalog', () =>
    expectOk('API /billing/plans', `${api}/api/v1/billing/plans`, async (res) => {
      if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
      const body = await res.json();
      if (!Array.isArray(body.plans) || body.plans.length === 0) {
        throw new Error(`Expected non-empty plans array, got ${JSON.stringify(body)}`);
      }
    }),
  );

  if (web) {
    await run('Web proxy /api/v1/health/live', () =>
      expectOk('Web proxy /health/live', `${web}/api/v1/health/live`, async (res) => {
        if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
      }),
    );

    await run('Web proxy /api/v1/billing/plans', () =>
      expectOk('Web proxy /billing/plans', `${web}/api/v1/billing/plans`, async (res) => {
        if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
      }),
    );
  }

  const email = process.env.SMOKE_EMAIL?.trim();
  const password = process.env.SMOKE_PASSWORD?.trim();
  if (email && password) {
    const loginBase = web ?? api;
    await run(`Auth cookie attributes (${web ? 'via web proxy' : 'direct API'})`, async () => {
      const res = await fetch(`${loginBase}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (res.status !== 200 && res.status !== 201) {
        throw new Error(`Expected 200/201 from login, got ${res.status}`);
      }
      const setCookies =
        typeof res.headers.getSetCookie === 'function'
          ? res.headers.getSetCookie()
          : (res.headers.get('set-cookie') ?? '').split(/,(?=\s*[^;]+=)/);
      const accessCookie = setCookies.find((c) => c.includes('eirady_access_token='));
      if (!accessCookie) {
        throw new Error(`Missing eirady_access_token in Set-Cookie: ${JSON.stringify(setCookies)}`);
      }
      if (/;\s*domain=/i.test(accessCookie)) {
        throw new Error(`Expected host-only cookie (no Domain attribute), got: ${accessCookie}`);
      }
      if (!/;\s*httponly/i.test(accessCookie)) {
        throw new Error(`Missing HttpOnly flag: ${accessCookie}`);
      }
      if (!/;\s*samesite=lax/i.test(accessCookie)) {
        throw new Error(`Expected SameSite=Lax: ${accessCookie}`);
      }
      if (loginBase.startsWith('https://') && !/;\s*secure/i.test(accessCookie)) {
        throw new Error(`Missing Secure flag on HTTPS origin: ${accessCookie}`);
      }
      console.log(`PASS  Auth cookie attributes (${loginBase})`);
    });
  } else {
    console.log('SKIP  Auth cookie check (set SMOKE_EMAIL and SMOKE_PASSWORD to run)');
  }

  if (failures > 0) {
    console.error(`\nSmoke test failed (${failures} check(s)).`);
    process.exit(1);
  }
  console.log('\nAll smoke tests passed.');
}

void main();
