// Self-verification script: starts the server in-process and tests all endpoints.
const { spawn } = require('child_process');
const path = require('path');

const server = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
  cwd: __dirname,
  stdio: 'pipe',
});

let serverOutput = '';
server.stdout.on('data', (d) => (serverOutput += d));
server.stderr.on('data', (d) => (serverOutput += d));

const BASE = 'http://localhost:3000';

async function req(method, urlPath, body) {
  const res = await fetch(BASE + urlPath, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  return { status: res.status, data };
}

setTimeout(async () => {
  const results = [];
  const check = (name, ok, extra) =>
    results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  -- ' + extra : ''}`);

  try {
    // 1. Create
    const created = await req('POST', '/api/patients', {
      name: 'Test Patient', age: 30, gender: 'Female',
      condition: 'Asthma', status: 'Stable', bloodGroup: 'O+', phone: '555-0100',
    });
    check('POST /api/patients creates patient', created.status === 201 && created.data.id >= 1,
      JSON.stringify(created.data));

    // 2. Validation
    const bad = await req('POST', '/api/patients', { name: '' });
    check('POST validates required name', bad.status === 400);

    // 3. List + search
    const list = await req('GET', '/api/patients');
    check('GET /api/patients lists', list.status === 200 && Array.isArray(list.data));
    const search = await req('GET', '/api/patients?search=Test');
    check('GET search filters', search.status === 200 && search.data.length === 1);
    const status = await req('GET', '/api/patients?status=Stable');
    check('GET status filter', status.status === 200 && status.data.length >= 1);

    // 4. Get one
    const one = await req('GET', `/api/patients/${created.data.id}`);
    check('GET /api/patients/:id', one.status === 200 && one.data.name === 'Test Patient');

    // 5. Update
    const upd = await req('PUT', `/api/patients/${created.data.id}`, { status: 'Critical' });
    check('PUT updates patient', upd.status === 200 && upd.data.status === 'Critical');

    // 6. Stats
    const stats = await req('GET', '/api/stats');
    check('GET /api/stats', stats.status === 200 && stats.data.total >= 1 && stats.data.critical >= 1,
      JSON.stringify(stats.data));

    // 7. Delete
    const del = await req('DELETE', `/api/patients/${created.data.id}`);
    check('DELETE removes patient', del.status === 204);
    const gone = await req('GET', `/api/patients/${created.data.id}`);
    check('GET deleted returns 404', gone.status === 404);

    // 8. Static index
    const idx = await fetch(BASE + '/');
    const html = await idx.text();
    check('GET / serves index.html', idx.status === 200 && html.includes('MediTrack'));

    // 9. Static assets
    const css = await fetch(BASE + '/style.css');
    check('GET /style.css', css.status === 200);
    const js = await fetch(BASE + '/app.js');
    check('GET /app.js', js.status === 200);
  } catch (e) {
    results.push('FAIL  unexpected error: ' + e.message);
  }

  console.log('\n=== MediTrack verification ===');
  console.log(results.join('\n'));
  const failed = results.filter((r) => r.startsWith('FAIL')).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);

  server.kill();
  process.exit(failed ? 1 : 0);
}, 1500);

server.on('exit', (code) => {
  if (code !== 0 && code !== null) {
    console.log('Server exited early with code ' + code + ':\n' + serverOutput);
    process.exit(1);
  }
});