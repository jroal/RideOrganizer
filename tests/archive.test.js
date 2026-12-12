const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function app() {
  const html = fs.readFileSync('index.html', 'utf8');
  const script = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1]
    .replace('  updateNetworkBadge();\n  initData();', '');
  const elements = new Map();
  const document = {
    hidden: false,
    addEventListener() {},
    querySelectorAll: () => [],
    querySelector: () => null,
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, { value: '', selectedOptions: [{ textContent: '' }], addEventListener() {} });
      return elements.get(id);
    }
  };
  const storage = new Map();
  const context = vm.createContext({
    document,
    window: { addEventListener() {} },
    navigator: {},
    localStorage: { setItem: (key, value) => storage.set(key, value), getItem: key => storage.get(key) },
    setTimeout: () => 1,
    clearTimeout() {},
    console
  });
  vm.runInContext(script, context);
  vm.runInContext(`
    renderRideSelector = () => {};
    renderAll = () => {};
    renderArchiveStatus = () => {};
    confirmImport = async () => true;
    switchTab = () => {};
    showToast = () => {};
  `, context);
  return { run: code => vm.runInContext(code, context), elements, storage };
}

test('archives at exactly 28 elapsed days, not earlier', async () => {
  const a = app();
  assert.equal(a.run("isRideDueForArchive('2026-03-01T12:30:00.000Z', Date.parse('2026-03-15T12:29:59.999Z'))"), false);
  assert.equal(a.run("isRideDueForArchive('2026-03-01T12:30:00.000Z', Date.parse('2026-03-15T12:30:00.000Z'))"), false);
  assert.equal(a.run("isRideDueForArchive('2026-03-01T12:30:00.000Z', Date.parse('2026-03-29T12:29:59.999Z'))"), false);
  assert.equal(a.run("isRideDueForArchive('2026-03-01T12:30:00.000Z', Date.parse('2026-03-29T12:30:00.000Z'))"), true);
  assert.equal(a.run("isRideDueForArchive('', Date.now())"), false);
  assert.equal(a.run("isRideDueForArchive('not a date', Date.now())"), false);
});

test('manual restore keeps an overdue ride active until its start changes', async () => {
  const a = app();
  a.run("rides = [{ id: 'a', title: 'Ride', startDate: '2000-01-01', startTime: '12:00', startAt: '2000-01-01T12:00:00.000Z', roster: [] }]; activeRideId = 'a'");
  assert.equal(a.run('archiveDueRides()'), true);
  a.run('toggleArchiveRide()');
  assert.equal(a.run('rides[0].archived'), false);
  assert.equal(a.run('archiveDueRides()'), false);
  for (const [id, value] of Object.entries({
    'edit-title': 'Ride', 'edit-start-date': '2000-01-02', 'edit-start-time': '12:00'
  })) a.run(`document.getElementById(${JSON.stringify(id)}).value = ${JSON.stringify(value)}`);
  a.run('saveRideConfig()');
  assert.equal(a.run('rides[0].archived'), true);
});

test('saving and sharing start fields preserves the exact instant on import', async () => {
  const a = app();
  a.run("rides = [{ id: 'a', title: 'Ride', roster: [] }]; activeRideId = 'a'");
  for (const [id, value] of Object.entries({
    'edit-title': 'Ride', 'edit-start-date': '2035-09-05', 'edit-start-time': '08:45'
  })) a.run(`document.getElementById(${JSON.stringify(id)}).value = ${JSON.stringify(value)}`);
  a.run('saveRideConfig()');
  const start = a.run('rides[0].startAt');
  assert.equal(start, new Date('2035-09-05T08:45').toISOString());
  assert.equal(await a.run("processImportedPayload(buildSharePayload('ride'))"), true);
  assert.equal(a.run('rides[0].startAt'), start);
  assert.equal(a.run('rides[0].startDate'), '2035-09-05');
  assert.equal(a.run('rides[0].startTime'), '08:45');
  assert.equal(a.run('!!rides[0].archived'), false);
  a.run('saveRideConfig()');
  assert.equal(a.run('rides[0].startAt'), start);
});

test('importing a changed start clears the local automatic-archive exemption', async () => {
  const a = app();
  a.run(`rides = [{ id: 'a', title: 'Ride', startDate: '2000-01-01', startTime: '12:00',
    startAt: '2000-01-01T12:00:00.000Z', autoArchiveExempt: true, roster: [] }]; activeRideId = 'a'`);
  assert.equal(await a.run(`processImportedPayload('R1:{"t":"ride","id":"a","ti":"Ride","sd":"2000-01-02","st":"12:00","sa":"2000-01-02T12:00:00.000Z","rs":[]}')`), true);
  assert.equal(a.run('rides.length'), 1);
  assert.equal(a.run('rides[0].autoArchiveExempt'), false);
  assert.equal(a.run('rides[0].archived'), true);
});

test('an incomplete start does not automatically archive', async () => {
  const a = app();
  a.run("rides = [{ id: 'a', title: 'Ride', roster: [] }]; activeRideId = 'a'");
  a.run("document.getElementById('edit-start-date').value = '2000-01-01'; saveRideConfig()");
  assert.equal(a.run('rides[0].startAt'), '');
  assert.equal(a.run('archiveDueRides()'), false);
  a.run('toggleArchiveRide()');
  assert.equal(a.run('rides[0].archived'), true);
  a.run('toggleArchiveRide()');
  assert.equal(a.run('rides[0].archived'), false);
});
