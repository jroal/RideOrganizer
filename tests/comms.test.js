const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function app() {
  const html = fs.readFileSync('index.html', 'utf8');
  const script = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1]
    .replace('  updateNetworkBadge();\n  initData();', '');
  const elements = new Map();
  const handlers = {};
  const storage = new Map();
  const document = {
    hidden: false,
    addEventListener() {},
    querySelectorAll: () => [],
    querySelector: () => null,
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, {
        value: '', checked: false, type: id.endsWith('-gmrs') ? 'checkbox' : 'text',
        selectedOptions: [{ textContent: '' }], style: {}, addEventListener() {}
      });
      return elements.get(id);
    }
  };
  const localStorage = {
    setItem: (key, value) => storage.set(key, value),
    getItem: key => storage.get(key)
  };
  const context = vm.createContext({
    document, localStorage,
    window: { addEventListener: (type, handler) => { handlers[type] = handler; } },
    navigator: {}, setTimeout: () => 1, clearTimeout() {}, console
  });
  vm.runInContext(script, context);
  vm.runInContext(`
    renderRideSelector = () => {};
    renderAll = () => {};
    renderRoster = () => {};
    renderQR = () => {};
    switchTab = () => {};
    showToast = () => {};
    rides = [{ id: 'a', title: 'Ride', roster: [] }];
    activeRideId = 'a';
  `, context);
  return { run: code => vm.runInContext(code, context), elements, handlers, localStorage };
}

test('Sena channel survives save and full ride sharing, and old codes remain usable', () => {
  const a = app();
  a.run("document.getElementById('edit-sena-ch').value = ' 7 '; saveRideConfig()");
  assert.equal(a.run('rides[0].senaCh'), '7');
  assert.equal(a.run("processImportedPayload(buildSharePayload('ride'))"), true);
  assert.equal(a.run('rides[0].senaCh'), '7');
  assert.equal(a.run(`processImportedPayload('R1:{"t":"ride","ti":"Old ride","rs":[]}')`), true);
  assert.equal(a.run('rides[0].senaCh'), '');
});

test('profile configurations sync and share', () => {
  const a = app();
  a.run(`profile = { name: 'Rider', phone: '+12345678901', device: 'inreach', gear: 'Cardo + GMRS/FRS' }; populateProfileForm()`);
  assert.equal(a.run("document.getElementById('my-intercom').value"), 'Cardo');
  assert.equal(a.run("document.getElementById('my-gmrs').checked"), true);
  a.run(`document.getElementById('my-intercom').value = 'Sena'; document.getElementById('my-gmrs').checked = true; saveMyProfile()`);
  assert.equal(a.run('profile.gear'), 'Sena + GMRS/FRS');
  assert.equal(a.run('rides[0].roster[0].gear'), 'Sena + GMRS/FRS');
  assert.equal(a.run("processImportedPayload(buildSharePayload('rider'))"), true);
  assert.equal(a.run('rides[0].roster[0].gear'), 'Sena + GMRS/FRS');
  assert.equal(a.run("processImportedPayload(buildSharePayload('ride'))"), true);
  assert.equal(a.run('rides[0].roster[0].gear'), 'Sena + GMRS/FRS');
});

test('full ride codes merge both ways without losing local relay numbers', () => {
  const organizer = app();
  const rider = app();
  organizer.run(`rides = [{
    id: 'shared', title: 'Original', date: 'Saturday', startDate: '2035-09-05',
    startTime: '08:45', startAt: '2035-09-05T08:45:00.000Z',
    meetingTime: '09:00', stagingLocation: 'Trailhead', gmrsCh: '7',
    gmrsTone: '88.5', senaCh: '4', gpxUrl: 'https://drive.google.com/file/d/test/view',
    cardoUrl: 'https://example.com/cardo', eventUrl: 'https://example.com/event',
    notes: 'Be ready', roster: [{ name: 'Organizer', phone: '+17025550100',
      device: 'inreach', gear: 'Sena', relayPhone: '+17025550999' }]
  }]; activeRideId = 'shared'`);
  rider.run(`profile = { name: 'Rider', phone: '7025550101', device: 'phone', gear: 'Cardo' }`);
  const firstCode = organizer.run("buildSharePayload('ride')");
  assert.equal(JSON.parse(firstCode.slice(3)).id, 'shared');
  assert.equal(rider.run(`processImportedPayload(${JSON.stringify(firstCode)})`), true);
  assert.equal(rider.run("rides.find(r => r.id === 'shared').roster.length"), 2);
  assert.equal(rider.run("rides.find(r => r.id === 'shared').roster[0].relayPhone"), '');
  const returnCode = rider.run("buildSharePayload('ride')");
  assert.equal(organizer.run(`processImportedPayload(${JSON.stringify(returnCode)})`), true);
  assert.equal(organizer.run('rides.length'), 1);
  assert.equal(organizer.run('rides[0].roster.length'), 2);
  assert.equal(organizer.run('rides[0].roster[0].relayPhone'), '+17025550999');
  assert.equal(organizer.run('rides[0].roster[1].relayPhone'), '');
  assert.equal(organizer.run("localStorage.getItem('ride_org_v1_active_ride_id')"), 'shared');
  assert.equal(JSON.parse(organizer.localStorage.getItem('ride_org_v1_rides'))[0].roster.length, 2);
  for (const [field, expected] of Object.entries({
    title: 'Original', date: 'Saturday', startDate: '2035-09-05', startTime: '08:45',
    startAt: '2035-09-05T08:45:00.000Z', meetingTime: '09:00', stagingLocation: 'Trailhead',
    gmrsCh: '7', gmrsTone: '88.5', senaCh: '4', gpxUrl: 'https://drive.google.com/file/d/test/view',
    cardoUrl: 'https://example.com/cardo', eventUrl: 'https://example.com/event', notes: 'Be ready'
  })) assert.equal(organizer.run(`rides[0][${JSON.stringify(field)}]`), expected);
  assert.equal(organizer.run(`processImportedPayload(${JSON.stringify(returnCode)})`), true);
  assert.equal(organizer.run('rides[0].roster.length'), 2);
});

test('matching ride imports update supplied rider fields and preserve local riders and relay numbers', () => {
  const a = app();
  a.run(`rides = [{ id: 'a', title: 'Before', date: 'Old', roster: [
    { name: 'Old name', phone: '(702) 555-0100', device: 'inreach', gear: 'Sena', relayPhone: '5551234' },
    { name: 'Local', phone: '+17025550102', device: 'phone', gear: '', relayPhone: '5559876' }
  ] }]; profile = { name: 'Me', phone: '+17025550101', device: 'phone', gear: '' }`);
  const code = 'R1:' + JSON.stringify({
    t: 'ride', id: 'a', ti: 'Updated', dt: 'New', sc: '8',
    rs: [{ n: 'Updated name', p: '+17025550100', g: '' }, { n: 'Me shared', p: '7025550101', d: 'phone' }]
  });
  assert.equal(a.run(`processImportedPayload(${JSON.stringify(code)})`), true);
  assert.equal(a.run('rides.length'), 1);
  assert.equal(a.run('rides[0].title'), 'Updated');
  assert.equal(a.run('rides[0].senaCh'), '8');
  assert.equal(a.run('rides[0].roster.length'), 3);
  assert.equal(a.run('rides[0].roster[0].name'), 'Updated name');
  assert.equal(a.run('rides[0].roster[0].device'), 'inreach');
  assert.equal(a.run('rides[0].roster[0].gear'), '');
  assert.equal(a.run('rides[0].roster[0].relayPhone'), '5551234');
  assert.equal(a.run('rides[0].roster[1].relayPhone'), '5559876');
});

test('legacy codes match title and date; distinct ride IDs never match by title', () => {
  const a = app();
  a.run("rides = [{ id: 'a', title: 'Ride', date: 'Saturday', roster: [] }]");
  assert.equal(a.run(`processImportedPayload('R1:{"t":"ride","ti":"Ride","dt":"Saturday","rs":[]}')`), true);
  assert.equal(a.run('rides.length'), 1);
  assert.equal(a.run(`processImportedPayload('R1:{"t":"ride","id":"other","ti":"Ride","dt":"Saturday","rs":[]}')`), true);
  assert.equal(a.run('rides.length'), 2);
  assert.equal(a.run('activeRideId'), 'other');
  assert.equal(a.run(`processImportedPayload('R1:{"t":"ride","ti":"New","dt":"Sunday","rs":[]}')`), true);
  assert.equal(a.run(`processImportedPayload('R1:{"t":"ride","ti":"New","dt":"Sunday","rs":[]}')`), true);
  assert.equal(a.run('rides.length'), 3);
});

test('manual rider supports Bluetooth without GMRS and clears the controls', () => {
  const a = app();
  a.run(`document.getElementById('add-r-name').value = 'Rider';
    document.getElementById('add-r-phone').value = '7025550199';
    document.getElementById('add-r-intercom').value = 'Bluetooth Only';
    addManualRider()`);
  assert.equal(a.run('rides[0].roster[0].gear'), 'Bluetooth Only');
  assert.equal(a.run("document.getElementById('add-r-intercom').value"), '');
  assert.equal(a.run("document.getElementById('add-r-gmrs').checked"), false);
});

test('profile checkbox draft survives updates from another tab', () => {
  const a = app();
  a.run(`document.getElementById('my-gmrs').checked = true; dirtyFields.add('my-gmrs')`);
  a.localStorage.setItem('ride_org_v1_profile', JSON.stringify({ gear: 'Sena' }));
  a.handlers.storage({ storageArea: a.localStorage, key: 'ride_org_v1_profile' });
  assert.equal(a.run("document.getElementById('my-gmrs').checked"), true);
  assert.equal(a.run("document.getElementById('my-intercom').value"), 'Sena');
});
