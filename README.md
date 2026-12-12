# RideOrganizer

A minimal, framework-free progressive web app starter for organizing group
off-roading events. Replace the placeholder with your own app content; event
management, contact sharing, and GPX storage are not implemented yet.

## Run locally

With Python 3 installed, run:

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000/>. Alternatively, with Node.js and Python 3 installed,
run `npm start`. The app needs localhost or HTTPS for the service worker and
installation to work; opening `index.html` directly is not sufficient.

## Add your Gemini content

- Replace the placeholder in `index.html` and add any CSS, JavaScript, and other
  files your generated app needs. Keep the manifest link and the `app.js` script
  reference if you want to retain this starter's PWA setup.
- Update `manifest.webmanifest` and the icons in `icons/` to suit your app.
- `service-worker.js` caches only the starter shell for offline use. Add any
  public assets your app needs offline to its `SHELL` list, and change the
  `CACHE_NAME` whenever those cached files change. Do not cache private event or
  contact data there. Offline storage and synchronization of app data must be
  implemented separately.

If the generated content uses a framework or build system, follow its setup
instructions instead and adapt the manifest and service worker paths to its
output. Deploy over HTTPS to enable installation and offline access.
