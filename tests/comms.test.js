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
