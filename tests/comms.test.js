const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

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
    getItem: key => storage.has(key) ? storage.get(key) : null,
    removeItem: key => storage.delete(key)
  };
  const context = vm.createContext({
    document, localStorage,
    window: { addEventListener: (type, handler) => { handlers[type] = handler; }, location: {} },
    history: { replaceState() {} },
    navigator: {}, setTimeout: () => 1, clearTimeout() {}, console: { ...console, error() {} },
    URL, TextDecoder, TextEncoder, atob, btoa, crypto: webcrypto, File,
    Blob, Response, CompressionStream, DecompressionStream
  });
  vm.runInContext(script, context);
  vm.runInContext(`
    renderRideSelector = () => {};
    renderAll = () => {};
    renderRoster = () => {};
    renderQR = () => {};
    confirmImport = async () => true;
    deleteSigningKey = async () => {};
    switchTab = () => {};
    showToast = () => {};
    rides = [{ id: 'a', title: 'Ride', roster: [] }];
    activeRideId = 'a';
  `, context);
  return { run: code => vm.runInContext(code, context), context, elements, handlers, localStorage };
}

test('Sena channel survives save and full ride sharing, and old codes remain usable', async () => {
  const a = app();
  a.run("document.getElementById('edit-sena-ch').value = '7'; saveRideConfig()");
  assert.equal(a.run('rides[0].senaCh'), 7);
  assert.equal(await a.run("processImportedPayload(buildSharePayload('ride'))"), true);
  assert.equal(a.run('rides[0].senaCh'), 7);
  assert.equal(await a.run(`processImportedPayload('R1:{"t":"ride","ti":"Old ride","rs":[]}')`), true);
  assert.equal(a.run('rides[0].senaCh'), null);
});

test('profile configurations sync and share', async () => {
  const a = app();
  a.run(`profile = { name: 'Rider', phone: '+12345678901', device: 'inreach', gear: 'Cardo + GMRS/FRS' }; populateProfileForm()`);
  assert.equal(a.run("document.getElementById('my-intercom').value"), 'Cardo');
  assert.equal(a.run("document.getElementById('my-gmrs').checked"), true);
  a.run(`document.getElementById('my-intercom').value = 'Sena'; document.getElementById('my-gmrs').checked = true; saveMyProfile()`);
  assert.equal(a.run('profile.gear'), 'Sena + GMRS/FRS');
  assert.equal(a.run('rides[0].roster[0].gear'), 'Sena + GMRS/FRS');
  assert.equal(await a.run("processImportedPayload(buildSharePayload('rider'))"), true);
  assert.equal(a.run('rides[0].roster[0].gear'), 'Sena + GMRS/FRS');
  assert.equal(await a.run("processImportedPayload(buildSharePayload('ride'))"), true);
  assert.equal(a.run('rides[0].roster[0].gear'), 'Sena + GMRS/FRS');
});

test('large signed ride codes are compressed ASCII and still verify on import', async () => {
  const organizer = app();
  const rider = app();
  await setSigner(organizer);
  organizer.run(`rides[0].id = activeRideId = 'long'; rides[0].title = 'Long';
    rides[0].notes = 'Stop at the fuel station 🏍. '.repeat(300)`);
  const signed = await organizer.run('signedRidePayload()');
  assert.match(signed.code, /^R3:/);
  assert.match(signed.code, /^[\x20-\x7e]+$/);
  assert.ok(signed.code.length < 3000, `code is ${signed.code.length} characters`);
  assert.equal(await rider.run(`processImportedPayload(${JSON.stringify(signed.code)})`), true);
  assert.equal(rider.run("rides.find(r => r.id === 'long').notes.length"), 'Stop at the fuel station 🏍. '.length * 300);
});

test('full ride codes merge both ways without losing local relay numbers', async () => {
  const organizer = app();
  const rider = app();
  organizer.run(`rides = [{
    id: 'shared', title: 'Original', date: 'Saturday', startDate: '2035-09-05',
    startTime: '08:45', startAt: '2035-09-05T08:45:00.000Z',
    meetingTime: '09:00', stagingLocation: 'Trailhead', gmrsCh: 7,
    gmrsTone: '88.5', senaCh: 4, gpxUrl: 'https://drive.google.com/file/d/test/view',
    cardoUrl: 'https://example.com/cardo', eventUrl: 'https://example.com/event',
    notes: 'Be ready', roster: [{ name: 'Organizer', phone: '+17025550100',
      device: 'inreach', gear: 'Sena', relayPhone: '+17025550999' }]
  }]; activeRideId = 'shared'`);
  rider.run(`profile = { name: 'Rider', phone: '7025550101', device: 'satphone', gear: 'Cardo' }`);
  const firstCode = organizer.run("buildSharePayload('ride')");
  assert.equal(JSON.parse(firstCode.slice(3)).id, 'shared');
  assert.equal(JSON.parse(firstCode.slice(3)).rs, undefined);
  assert.equal(JSON.parse(organizer.run("buildSharePayload('roster')").slice(3)).rs.length, 1);
  assert.equal(await rider.run(`processImportedPayload(${JSON.stringify(firstCode)})`), true);
  assert.equal(rider.run("rides.find(r => r.id === 'shared').roster.length"), 1);
  const returnCode = rider.run("buildSharePayload('ride')");
  assert.equal(await organizer.run(`processImportedPayload(${JSON.stringify(returnCode)})`), true);
  assert.equal(organizer.run('rides.length'), 1);
  assert.equal(organizer.run('rides[0].roster.length'), 1);
  assert.equal(organizer.run('rides[0].roster[0].relayPhone'), '+17025550999');
  assert.equal(organizer.run("localStorage.getItem('ride_org_v1_active_ride_id')"), 'shared');
  assert.equal(JSON.parse(organizer.localStorage.getItem('ride_org_v1_rides'))[0].roster.length, 1);
  for (const [field, expected] of Object.entries({
    title: 'Original', date: 'Saturday', startDate: '2035-09-05', startTime: '08:45',
    startAt: '2035-09-05T08:45:00.000Z', meetingTime: '09:00', stagingLocation: 'Trailhead',
    gmrsCh: 7, gmrsTone: '88.5', senaCh: 4, gpxUrl: 'https://drive.google.com/file/d/test/view',
    cardoUrl: 'https://example.com/cardo', eventUrl: 'https://example.com/event', notes: 'Be ready'
  })) assert.equal(organizer.run(`rides[0][${JSON.stringify(field)}]`), expected);
  assert.equal(await organizer.run(`processImportedPayload(${JSON.stringify(returnCode)})`), true);
  assert.equal(organizer.run('rides[0].roster.length'), 1);
});

test('matching ride imports update supplied rider fields and preserve local riders and relay numbers', async () => {
  const a = app();
  a.run(`rides = [{ id: 'a', title: 'Before', date: 'Old', roster: [
    { name: 'Old name', phone: '(702) 555-0100', device: 'inreach', gear: 'Sena', relayPhone: '5551234' },
    { name: 'Local', phone: '+17025550102', device: 'satphone', gear: '', relayPhone: '5559876' }
  ] }]; profile = { name: 'Me', phone: '+17025550101', device: 'satphone', gear: '' }`);
  const code = 'R1:' + JSON.stringify({
    t: 'ride', id: 'a', ti: 'Updated', dt: 'New', sc: '8',
    rs: [{ n: 'Updated name', p: '+17025550100', g: '' }, { n: 'Me shared', p: '7025550101', d: 'satphone' }]
  });
  assert.equal(await a.run(`processImportedPayload(${JSON.stringify(code)})`), true);
  assert.equal(a.run('rides.length'), 1);
  assert.equal(a.run('rides[0].title'), 'Updated');
  assert.equal(a.run('rides[0].senaCh'), 8);
  assert.equal(a.run('rides[0].roster.length'), 3);
  assert.equal(a.run('rides[0].roster[0].name'), 'Updated name');
  assert.equal(a.run('rides[0].roster[0].device'), 'inreach');
  assert.equal(a.run('rides[0].roster[0].gear'), '');
  assert.equal(a.run('rides[0].roster[0].relayPhone'), '5551234');
  assert.equal(a.run('rides[0].roster[1].relayPhone'), '5559876');
});

test('legacy codes match title and date; distinct ride IDs never match by title', async () => {
  const a = app();
  a.run("rides = [{ id: 'a', title: 'Ride', date: 'Saturday', roster: [] }]");
  assert.equal(await a.run(`processImportedPayload('R1:{"t":"ride","ti":"Ride","dt":"Saturday","rs":[]}')`), true);
  assert.equal(a.run('rides.length'), 1);
  assert.equal(await a.run(`processImportedPayload('R1:{"t":"ride","id":"other","ti":"Ride","dt":"Saturday","rs":[]}')`), true);
  assert.equal(a.run('rides.length'), 2);
  assert.equal(a.run('activeRideId'), 'other');
  assert.equal(await a.run(`processImportedPayload('R1:{"t":"ride","ti":"New","dt":"Sunday","rs":[]}')`), true);
  assert.equal(await a.run(`processImportedPayload('R1:{"t":"ride","ti":"New","dt":"Sunday","rs":[]}')`), true);
  assert.equal(a.run('rides.length'), 3);
});

test('manual rider supports Bluetooth without GMRS and clears the controls', async () => {
  const a = app();
  a.run(`document.getElementById('add-r-name').value = 'Rider';
    document.getElementById('add-r-phone').value = '7025550199';
    document.getElementById('add-r-intercom').value = 'Bluetooth Only';
    addManualRider()`);
  assert.equal(a.run('rides[0].roster[0].gear'), 'Bluetooth Only');
  assert.equal(a.run("document.getElementById('add-r-intercom').value"), '');
  assert.equal(a.run("document.getElementById('add-r-gmrs').checked"), false);
});

test('profile checkbox draft survives updates from another tab', async () => {
  const a = app();
  a.run(`document.getElementById('my-gmrs').checked = true; dirtyFields.add('my-gmrs')`);
  a.localStorage.setItem('ride_org_v1_profile', JSON.stringify({ gear: 'Sena' }));
  a.handlers.storage({ storageArea: a.localStorage, key: 'ride_org_v1_profile' });
  assert.equal(a.run("document.getElementById('my-gmrs').checked"), true);
  assert.equal(a.run("document.getElementById('my-intercom').value"), 'Sena');
});

test('saving rejects unsafe links before changing the ride', async () => {
  for (const field of ['edit-gpx', 'edit-cardo', 'edit-event']) {
    const a = app();
    a.run(`document.getElementById('edit-title').value = 'Changed';
      document.getElementById(${JSON.stringify(field)}).value = 'javascript:alert(document.domain)';
      saveRideConfig()`);
    assert.equal(a.run('rides[0].title'), 'Ride');
    assert.equal(a.localStorage.getItem('ride_org_v1_rides'), null);
  }
  const a = app();
  a.run(`document.getElementById('edit-gpx').value = ' https://drive.google.com/file/d/abc/view ';
    document.getElementById('edit-cardo').value = 'https://example.com/cardo';
    document.getElementById('edit-event').value = 'https://example.com/event';
    saveRideConfig()`);
  assert.equal(a.run('rides[0].gpxUrl'), 'https://drive.google.com/file/d/abc/view');
  assert.equal(a.run('rides[0].cardoUrl'), 'https://example.com/cardo');
});

test('imports reject invalid links without creating or changing rides', async () => {
  for (const field of ['gx', 'cd', 'ev']) {
    for (const url of ['javascript:alert(document.domain)', 'http://example.com', '//example.com', 'not a url', 'https://trusted.example@evil.example/', 123]) {
      const a = app();
      const code = 'R1:' + JSON.stringify({ t: 'ride', id: 'a', ti: 'Changed', [field]: url });
      assert.equal(await a.run(`processImportedPayload(${JSON.stringify(code)})`), false);
      assert.equal(a.run('rides[0].title'), 'Ride');
      assert.equal(a.localStorage.getItem('ride_org_v1_rides'), null);
    }
  }
  const a = app();
  const code = 'R1:' + JSON.stringify({ t: 'ride', id: 'new', gx: 'javascript:alert(1)' });
  assert.equal(await a.run(`processImportedPayload(${JSON.stringify(code)})`), false);
  assert.equal(a.run('rides.length'), 1);
});

test('one-tap ride links reject the same unsafe URLs as pasted codes', async () => {
  const a = app();
  const code = 'R1:' + JSON.stringify({ t: 'ride', id: 'a', ti: 'Changed', cd: 'javascript:alert(document.domain)' });
  const encoded = Buffer.from(code).toString('base64url');
  await a.run(`window.location = { hash: '#ride=${encoded}', pathname: '/', search: '' }; importRideFromHash()`);
  assert.equal(a.run('rides[0].title'), 'Ride');
  assert.equal(a.localStorage.getItem('ride_org_v1_rides'), null);
});

test('stored unsafe links are disabled and only real Drive links are converted', async () => {
  const a = app();
  a.run(`setRideLink(document.getElementById('hub-cardo-btn'), document.getElementById('destination'), 'javascript:alert(document.domain)')`);
  assert.equal(a.elements.get('hub-cardo-btn').href, '#');
  assert.equal(a.elements.get('hub-cardo-btn').style.pointerEvents, 'none');
  assert.match(a.elements.get('destination').textContent, /Invalid link/);
  a.run(`setRideLink(document.getElementById('hub-cardo-btn'), document.getElementById('destination'), 'https://example.com/cardo')`);
  assert.equal(a.elements.get('hub-cardo-btn').href, 'https://example.com/cardo');
  assert.equal(a.elements.get('hub-cardo-btn').style.pointerEvents, 'auto');
  assert.equal(a.elements.get('destination').textContent, 'Destination: example.com');
  assert.equal(a.run("convertDriveToDirectGpx('javascript:alert(1)')"), '');
  assert.equal(a.run("convertDriveToDirectGpx('https://drive.google.com/file/d/abc/view')"), 'https://drive.google.com/uc?export=download&id=abc');
  assert.equal(a.run("convertDriveToDirectGpx('https://evil.example/file/d/abc/view')"), 'https://evil.example/file/d/abc/view');
});

test('malformed ride and rider fields never change existing stored rides', async () => {
  const cases = [
    null, [], { t: 'ride', mt: 7 }, { t: 'ride', mt: '25:00' },
    { t: 'ride', mt: '9:30' }, { t: 'ride', gx: 2 },
    { t: 'ride', sl: '\ud800' }, { t: 'ride', nt: 'x'.repeat(10001) },
    { t: 'ride', rs: {} }, { t: 'ride', rs: [null] },
    { t: 'ride', rs: [{ n: 7, p: '7025550100' }] },
    { t: 'ride', rs: [{ n: 'Rider', p: 7 }] },
    { t: 'rider', n: 7, p: '7025550100' },
    { t: 'rider', n: 'Rider', p: { number: '7025550100' } },
    { t: 'rider', n: 'Rider', p: '7025550100', g: [] }
  ];
  for (const data of cases) {
    const a = app();
    a.run('saveRides()');
    const before = a.localStorage.getItem('ride_org_v1_rides');
    const code = 'R1:' + JSON.stringify(data);
    assert.equal(await a.run(`processImportedPayload(${JSON.stringify(code)})`), false, code.slice(0, 100));
    assert.equal(a.run('rides[0].title'), 'Ride');
    assert.equal(a.run('rides[0].roster.length'), 0);
    assert.equal(a.localStorage.getItem('ride_org_v1_rides'), before);
  }
});

test('every imported field is type checked and the roster and code have size limits', async () => {
  const rideFields = ['id', 'ti', 'dt', 'sd', 'st', 'sa', 'mt', 'sl', 'gc', 'gt', 'sc', 'gx', 'cd', 'ev', 'nt'];
  const riderFields = ['n', 'p', 'd', 'g'];
  const a = app();
  for (const field of rideFields) {
    const code = 'R1:' + JSON.stringify({ t: 'ride', [field]: 7 });
    assert.equal(await a.run(`processImportedPayload(${JSON.stringify(code)})`), false, field);
  }
  for (const field of riderFields) {
    const code = 'R1:' + JSON.stringify({ t: 'rider', n: 'Name', p: '7025550100', [field]: 7 });
    assert.equal(await a.run(`processImportedPayload(${JSON.stringify(code)})`), false, field);
    const rosterCode = 'R1:' + JSON.stringify({ t: 'ride', rs: [{ n: 'Name', p: '7025550100', [field]: 7 }] });
    assert.equal(await a.run(`processImportedPayload(${JSON.stringify(rosterCode)})`), false, `roster ${field}`);
  }
  const largeRoster = 'R1:' + JSON.stringify({ t: 'ride', rs: Array(251).fill({ n: 'Rider', p: '7025550100' }) });
  assert.equal(await a.run(`processImportedPayload(${JSON.stringify(largeRoster)})`), false);
  assert.equal(await a.run(`processImportedPayload(${JSON.stringify('R1:' + ' '.repeat(200001))})`), false);
});

test('imports render the candidate before saving and roll back on a rendering error', async () => {
  const a = app();
  a.run(`saveRides(); console = { ...console, error() {} };
    renderAll = () => { if (getActiveRide().title === 'Bad render') throw new Error('render failure'); }`);
  const before = a.localStorage.getItem('ride_org_v1_rides');
  const code = 'R1:' + JSON.stringify({ t: 'ride', id: 'new', ti: 'Bad render' });
  assert.equal(await a.run(`processImportedPayload(${JSON.stringify(code)})`), false);
  assert.equal(a.run('rides.length'), 1);
  assert.equal(a.run('activeRideId'), 'a');
  assert.equal(a.localStorage.getItem('ride_org_v1_rides'), before);
  assert.equal(a.localStorage.getItem('ride_org_v1_active_ride_id'), null);

  a.run(`renderAll = () => {
    if (JSON.parse(localStorage.getItem(STORAGE_RIDES_KEY))[0].title !== 'Ride') throw new Error('saved before render');
  }`);
  const goodCode = 'R1:' + JSON.stringify({ t: 'ride', id: 'new', ti: 'Good', mt: '09:30' });
  assert.equal(await a.run(`processImportedPayload(${JSON.stringify(goodCode)})`), true);
  assert.equal(JSON.parse(a.localStorage.getItem('ride_org_v1_rides'))[0].meetingTime, '09:30');
});

test('rider imports and failed storage writes leave the previous ride intact', async () => {
  const a = app();
  a.run(`saveRides(); console = { ...console, error() {} };
    renderAll = () => { if (getActiveRide().roster.length) throw new Error('render failure'); }`);
  const before = a.localStorage.getItem('ride_org_v1_rides');
  const code = 'R1:' + JSON.stringify({ t: 'rider', n: 'Rider', p: '7025550100' });
  assert.equal(await a.run(`processImportedPayload(${JSON.stringify(code)})`), false);
  assert.equal(a.run('rides[0].roster.length'), 0);
  assert.equal(a.localStorage.getItem('ride_org_v1_rides'), before);
  a.run(`renderAll = () => {};
    localStorage.setItem = () => { throw new Error('storage full'); }`);
  assert.equal(await a.run(`processImportedPayload(${JSON.stringify(code)})`), false);
  assert.equal(a.run('rides[0].roster.length'), 0);
  assert.equal(a.localStorage.getItem('ride_org_v1_rides'), before);
});

test('reset requires confirmation and only removes this app data and incoming hash', async () => {
  const a = app();
  for (const key of ['ride_org_v1_rides', 'ride_org_v1_profile', 'ride_org_v1_active_ride_id', 'other-app']) {
    a.localStorage.setItem(key, 'saved');
  }
  await a.run(`let reloads = 0, replacement = '';
    window.location = { pathname: '/app/', search: '?x=1', reload: () => { reloads++; } };
    history.replaceState = (state, title, url) => { replacement = url; };
    confirm = () => false; resetAppData()`);
  assert.equal(a.localStorage.getItem('ride_org_v1_rides'), 'saved');
  assert.equal(a.run('reloads'), 0);
  await a.run('confirm = () => true; resetAppData()');
  for (const key of ['ride_org_v1_rides', 'ride_org_v1_profile', 'ride_org_v1_active_ride_id']) {
    assert.equal(a.localStorage.getItem(key), null);
  }
  assert.equal(a.localStorage.getItem('other-app'), 'saved');
  assert.equal(a.run('replacement'), '/app/?x=1');
  assert.equal(a.run('reloads'), 1);
});

test('another open tab reloads when app data is reset', async () => {
  const a = app();
  a.run(`let reloads = 0; window.location.reload = () => { reloads++; }`);
  a.handlers.storage({ storageArea: a.localStorage, key: 'ride_org_v1_rides', newValue: null });
  assert.equal(a.run('reloads'), 1);
});

async function setSigner(a) {
  const pair = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']);
  const spki = await webcrypto.subtle.exportKey('spki', pair.publicKey);
  a.context.testKey = { privateKey: pair.privateKey, publicKey: Buffer.from(spki).toString('base64url') };
  a.run('getOrganizerKey = async () => testKey');
}

test('signed rides require fingerprint trust and reject tampered, unsigned or differently signed updates', async () => {
  const organizer = app();
  const rider = app();
  const attacker = app();
  await Promise.all([setSigner(organizer), setSigner(rider), setSigner(attacker)]);
  organizer.run("rides[0].id = activeRideId = 'shared'; rides[0].title = 'Original'");
  const signed = await organizer.run('signedRidePayload()');
  rider.context.review = null;
  rider.run(`confirmImport = async (candidate, data, signature, needsTrust) => {
    review = { needsTrust, fingerprint: signature.fingerprint, preview: describeImport(candidate, data) };
    return false;
  }`);
  assert.equal(await rider.run(`processImportedPayload(${JSON.stringify(signed.code)})`), false);
  assert.equal(rider.run('rides.length'), 1);
  assert.equal(rider.localStorage.getItem('ride_org_v1_rides'), null);
  assert.equal(rider.context.review.needsTrust, true);
  assert.equal(rider.context.review.fingerprint, signed.fingerprint);
  assert.match(rider.context.review.preview, /New ride: Original/);

  rider.run('confirmImport = async () => true');
  assert.equal(await rider.run(`processImportedPayload(${JSON.stringify(signed.code)})`), true);
  assert.equal(rider.run("rides.find(r => r.id === 'shared').organizerKey"), organizer.context.testKey.publicKey);
  const before = rider.localStorage.getItem('ride_org_v1_rides');
  const plainCode = signed.code.startsWith('R3:') ? await organizer.run(`expandCode(${JSON.stringify(signed.code)})`) : signed.code;
  const altered = JSON.parse(plainCode.slice(3));
  altered.p = altered.p.replace('Original', 'Counterfeit');
  assert.equal(await rider.run(`processImportedPayload(${JSON.stringify('R2:' + JSON.stringify(altered))})`), false);
  assert.equal(await rider.run(`processImportedPayload(${JSON.stringify(altered.p)})`), false);
  attacker.run("rides[0].id = activeRideId = 'shared'; rides[0].title = 'Forged'");
  const forged = await attacker.run('signedRidePayload()');
  assert.equal(await rider.run(`processImportedPayload(${JSON.stringify(forged.code)})`), false);
  assert.equal(rider.localStorage.getItem('ride_org_v1_rides'), before);
  await assert.rejects(rider.run('signedRidePayload()'), /organizer/);

  organizer.run(`rides[0].notes = 'Updated notes'; rides[0].gpxUrl = 'https://example.com/new.gpx'`);
  const update = await organizer.run('signedRidePayload()');
  rider.run(`confirmImport = async (candidate, data, signature, needsTrust) => {
    review = { needsTrust, preview: describeImport(candidate, data) }; return true;
  }`);
  assert.equal(await rider.run(`processImportedPayload(${JSON.stringify(update.code)})`), true);
  assert.equal(rider.context.review.needsTrust, false);
  assert.match(rider.context.review.preview, /GPX link:.*example\.com\/new\.gpx/);
  assert.match(rider.context.review.preview, /Trail notes:.*Updated notes/);
});

test('rider changes require confirmation and previews show phone-matched identity changes', async () => {
  const a = app();
  a.run(`rides[0].roster = [{ name: 'Jim', phone: '+17025550100', device: 'inreach', gear: '', relayPhone: '5551234' }];
    saveRides();`);
  const before = a.localStorage.getItem('ride_org_v1_rides');
  a.context.review = null;
  a.run(`confirmImport = async (candidate, data) => {
    review = describeImport(candidate, data); return false;
  }`);
  const code = 'R1:' + JSON.stringify({ t: 'rider', n: 'Other', p: '7025550100', d: 'satphone' });
  assert.equal(await a.run(`processImportedPayload(${JSON.stringify(code)})`), false);
  assert.match(a.context.review, /name "Jim" -> "Other"/);
  assert.match(a.context.review, /device "inreach" -> "satphone"/);
  assert.equal(a.localStorage.getItem('ride_org_v1_rides'), before);
  assert.equal(a.run('rides[0].roster[0].name'), 'Jim');
});

test('changes in another tab during review prevent stale imports', async () => {
  const a = app();
  a.run(`confirmImport = async () => { rides[0].title = 'Changed elsewhere'; return true; }`);
  const code = 'R1:' + JSON.stringify({ t: 'ride', id: 'a', ti: 'Incoming' });
  assert.equal(await a.run(`processImportedPayload(${JSON.stringify(code)})`), false);
  assert.equal(a.run('rides[0].title'), 'Changed elsewhere');
  assert.equal(a.localStorage.getItem('ride_org_v1_rides'), null);
});

test('roster rider exports to vCard with escaped text, device, gear and relay number, and reads back', () => {
  const a = app();
  const vcf = a.run(`buildVcard({ name: 'Ann, "Trail; Boss" Lee', phone: '+17025550199', device: 'inreach', gear: 'Cardo + GMRS/FRS', relayPhone: '+17025550123' })`);
  assert.match(vcf, /^BEGIN:VCARD\r\nVERSION:3\.0\r\n/);
  assert.match(vcf, /N:Lee;Ann\\, "Trail\\; Boss";;;\r\n/);
  assert.match(vcf, /NOTE:RideOrganizer: Garmin inReach\\, Cardo \+ GMRS\/FRS\r\n/);
  const cards = JSON.parse(a.run(`JSON.stringify(parseVcards(${JSON.stringify(vcf)}))`));
  assert.deepEqual(cards, [{ name: 'Ann, "Trail; Boss" Lee', phones: ['+17025550199', '+17025550123'] }]);
});

test('vCard import reads folded, grouped and formatted numbers, skipping fax and phone-less cards', () => {
  const a = app();
  const text = [
    'BEGIN:VCARD', 'VERSION:3.0', 'N:Doe;Jane;;;', 'FN:Jane',
    'item1.TEL;type=CELL;type=pref:(702) 555-0199', 'TEL;TYPE=FAX:+1 702 555 0000',
    'TEL;TYPE=WORK:tel:+1-702-555-', ' 0123', 'END:VCARD',
    'BEGIN:VCARD', 'FN:No Phone', 'EMAIL:x@example.com', 'END:VCARD'
  ].join('\r\n');
  const cards = JSON.parse(a.run(`JSON.stringify(parseVcards(${JSON.stringify(text)}))`));
  assert.deepEqual(cards, [{ name: 'Jane', phones: ['+17025550199', '+17025550123'] }]);
});

test('saving a roster rider shares a .vcf file when sharing is available', async () => {
  const a = app();
  let shared = null;
  a.context.navigator.canShare = () => true;
  a.context.navigator.share = async data => { shared = data; };
  a.run("rides[0].roster = [{ name: 'Jim Lee', phone: '+17025550199', device: 'satphone', gear: '', relayPhone: '' }]");
  await a.run('saveRiderToContacts(0)');
  const [file] = shared.files;
  assert.equal(file.name, 'Jim_Lee.vcf');
  assert.equal(file.type, 'text/vcard');
  assert.match(await file.text(), /FN:Jim Lee\r\nTEL;TYPE=CELL:\+17025550199\r\n/);
});

test('Neither satellite option survives import and vCard export, while unknown devices are rejected', async () => {
  const a = app();
  assert.equal(await a.run(`processImportedPayload(${JSON.stringify('R1:' + JSON.stringify({ t: 'rider', n: 'Ann', p: '7025550199', d: 'none' }))})`), true);
  assert.equal(a.run('rides[0].roster[0].device'), 'none');
  assert.equal(await a.run(`processImportedPayload(${JSON.stringify('R1:' + JSON.stringify({ t: 'rider', n: 'Bob', p: '7025550198', d: 'phone' }))})`), false);
  assert.equal(a.run('rides[0].roster.length'), 1);
  const vcf = a.run(`buildVcard({ name: 'Ann', phone: '+17025550199', device: 'none', gear: '' })`);
  assert.match(vcf, /NOTE:RideOrganizer: Neither \(No Satellite Comms\)\r\n/);
});

test('roster editor corrects a rider, keeps relay numbers, and rejects another rider\'s number', () => {
  const a = app();
  a.run(`rides[0].roster = [
    { name: 'Jim', phone: '+17025550100', device: 'inreach', gear: '', relayPhone: '5551234' },
    { name: 'Ann', phone: '+17025550101', device: 'satphone', gear: '', relayPhone: '' }
  ]; startRiderEdit(0)`);
  a.run(`document.getElementById('rider-edit-name').value = 'James';
    document.getElementById('rider-edit-phone').value = '702 555 0100';
    document.getElementById('rider-edit-device').value = 'none';
    document.getElementById('rider-edit-intercom').value = 'Cardo';
    document.getElementById('rider-edit-gmrs').checked = true`);
  a.run('saveRiderEdit(0)');
  assert.equal(a.run('rides[0].roster[0].name'), 'James');
  assert.equal(a.run('rides[0].roster[0].device'), 'none');
  assert.equal(a.run('rides[0].roster[0].gear'), 'Cardo + GMRS/FRS');
  assert.equal(a.run('rides[0].roster[0].relayPhone'), '5551234');
  assert.equal(a.run('editingRider'), null);

  a.run(`startRiderEdit(0); document.getElementById('rider-edit-phone').value = '+17025550101'`);
  a.run('saveRiderEdit(0)');
  assert.equal(a.run('rides[0].roster[0].phone'), '+17025550100');
  assert.equal(a.run('rides[0].roster[0].name'), 'James');
});

test('editing your own roster entry also updates your profile', () => {
  const a = app();
  a.run(`profile = { name: 'Jim', phone: '+17025550100', device: 'inreach', gear: '' };
    rides[0].roster = [{ name: 'Jim', phone: '+17025550100', device: 'inreach', gear: '', relayPhone: '' }];
    startRiderEdit(0); document.getElementById('rider-edit-name').value = 'Jim';
    document.getElementById('rider-edit-phone').value = '+17025550100';
    document.getElementById('rider-edit-device').value = 'satphone'`);
  a.run('saveRiderEdit(0)');
  assert.equal(a.run('profile.device'), 'satphone');
  assert.equal(a.run("document.getElementById('my-device').value"), 'satphone');
  assert.equal(JSON.parse(a.localStorage.getItem(a.run('STORAGE_PROFILE_KEY'))).device, 'satphone');
});

test('optional inReach usernames are stored without the fixed domain, validated, and survive roster sharing', async () => {
  const a = app();
  a.run(`document.getElementById('my-name').value = 'Jim';
    document.getElementById('my-phone').value = '7025550100';
    document.getElementById('my-device').value = 'inreach';
    document.getElementById('my-inreach-addr').value = ' Jim.Ride ';
    saveMyProfile()`);
  assert.equal(a.run('profile.inreachUser'), 'jim.ride');
  assert.equal(a.run('rides[0].roster[0].inreachUser'), 'jim.ride');

  a.run(`document.getElementById('my-inreach-addr').value = 'Jim.Ride@inreach.garmin.com'; saveMyProfile()`);
  assert.equal(a.run('profile.inreachUser'), 'jim.ride');

  a.run(`document.getElementById('my-inreach-addr').value = 'jim@example.com'; saveMyProfile()`);
  assert.equal(a.run('profile.inreachUser'), 'jim.ride');

  assert.equal(await a.run(`processImportedPayload(${JSON.stringify('R1:' + JSON.stringify({ t: 'rider', n: 'Bob', p: '7025550198', iu: 'bob@example.com' }))})`), false);
  assert.equal(a.run('rides[0].roster.length'), 1);

  a.run(`document.getElementById('share-inreach').checked = true`);
  const payload = a.run(`buildSharePayload('roster')`);
  assert.match(payload, /"iu":"jim\.ride"/);
  a.run(`rides[0].roster[0].inreachUser = ''`);
  assert.equal(await a.run(`processImportedPayload(${JSON.stringify(payload)})`), true);
  assert.equal(a.run('rides[0].roster[0].inreachUser'), 'jim.ride');

  const vcf = a.run(`buildVcard({ name: 'Jim', phone: '+17025550100', device: 'inreach', gear: '', inreachUser: 'jim.ride' })`);
  assert.match(vcf, /EMAIL;TYPE=OTHER:jim\.ride@inreach\.garmin\.com\r\n/);
});

test('unchecking the QR inReach option omits only your own address from shared codes', () => {
  const a = app();
  a.run(`profile = { name: 'Jim', phone: '+17025550100', device: 'inreach', gear: '', inreachUser: 'jim.ride' };
    rides[0].roster = [
      { name: 'Jim', phone: '+17025550100', device: 'inreach', gear: '', inreachUser: 'jim.ride', relayPhone: '' },
      { name: 'Ann', phone: '+17025550101', device: 'inreach', gear: '', inreachUser: 'ann.ride', relayPhone: '' }
    ];
    document.getElementById('share-inreach').checked = true`);
  assert.match(a.run(`buildSharePayload('rider')`), /"iu":"jim\.ride"/);
  a.run(`document.getElementById('share-inreach').checked = false`);
  assert.doesNotMatch(a.run(`buildSharePayload('rider')`), /jim\.ride/);
  const roster = JSON.parse(a.run(`buildSharePayload('roster')`).slice(3)).rs;
  assert.equal(roster[0].iu, '');
  assert.equal(roster[1].iu, 'ann.ride');
});
