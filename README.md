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

In Organizer, enter a meeting time and a staging-area address or decimal GPS
coordinates. The Ride Hub links the location to Google Maps and shows a map
preview; opening the preview shares the location with Google and requires an
internet connection. The details are saved on the device and included in full
ride share codes. The meeting time is the local time at the staging area.

## PWA files

- `index.html` contains the app.
- `manifest.json` provides install metadata.
- `sw.js` caches the app shell and dependencies for offline use.

When online, the app checks for a newer page; offline it uses the saved app
shell. QR libraries are cached after they load successfully. If an update is
installed while the app is open, use the refresh prompt after saving edits.
If an older installed version does not show recent changes, reconnect to the
internet and close and reopen or refresh the app. Do not clear site data:
rides and rider profiles are stored on the device.

To add Gemini-generated content, update `index.html` and any assets it uses.
Update `sw.js`'s `ASSETS_TO_CACHE` list and cache name when changing the files
that should be available offline. Do not cache private event or contact data
without implementing appropriate storage and synchronization.
