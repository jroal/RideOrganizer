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

## Keeping rides and the app up to date

Rides and profiles are stored locally in the browser. Tabs using the same
browser storage automatically receive saved changes, while each tab can keep
its own selected ride. Different browsers, devices, and private browsing
sessions do not share data automatically. Use **QR Sync** to share a full ride
code; send a new code when details change. Importing it creates a separate
copy rather than updating an earlier import.

Use **Clear cache & reload** while online to fetch the latest app files. It
does not delete saved rides or profiles, but unsaved form edits will be lost.
The app also checks for a newer page when opened online and falls back to its
cached page when offline. Automatic cross-device synchronization would require
a shared online service.

## PWA files

- `index.html` contains the app.
- `manifest.json` provides install metadata.
- `sw.js` caches the app shell and dependencies for offline use.

To add Gemini-generated content, update `index.html` and any assets it uses.
Update `sw.js`'s `ASSETS_TO_CACHE` list and cache name when changing the files
that should be available offline. Do not cache private event or contact data
without implementing appropriate storage and synchronization.
