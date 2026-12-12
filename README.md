# RideOrganizer

RideOrganizer is an installable, offline-ready progressive web app for organizing
group off-roading rides. The app includes ride setup, rider profiles, QR sharing,
and off-grid coordinate tools.

## Run locally

With Python 3 installed, run:

```sh
npm start
```

Or run `python3 -m http.server 8000` and open <http://localhost:8000/>. Serve the
app from localhost or HTTPS for the service worker and installation to work.

## PWA files

- `index.html` contains the app.
- `manifest.json` provides install metadata.
- `sw.js` caches the app shell and dependencies for offline use.

To add Gemini-generated content, update `index.html` and any assets it uses.
Update `sw.js`'s `ASSETS_TO_CACHE` list and cache name when changing the files
that should be available offline. Do not cache private event or contact data
without implementing appropriate storage and synchronization.
