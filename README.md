# RideOrganizer

RideOrganizer is an installable, offline-ready progressive web app for organizing
group off-roading rides. The app includes ride setup, rider profiles, QR sharing,
and off-grid coordinate tools.

In Organizer, enter a meeting time and a staging-area address or decimal GPS
coordinates. The Ride Hub links the location to Google Maps and shows a map
preview; opening the preview shares the location with Google and requires an
internet connection. The details are saved on the device and included in full
ride share codes. The meeting time is the local time at the staging area.
Set the Sena Open Mesh channel in Organizer to show it in the Ride Hub and
include it in full ride codes. Rider profiles and manually added riders can
specify a helmet intercom and GMRS/FRS.

## Keeping rides and the app up to date

Rides and profiles are stored locally in the browser. Tabs using the same
browser storage automatically receive saved changes, while each tab can keep
its own selected ride. Different browsers, devices, and private browsing
sessions do not share data automatically. Use **QR Sync** to share a full ride
code; send a new code when details change. Importing it creates a separate
ride when there is no match; otherwise it updates ride details and merges the
roster while keeping locally saved relay phone numbers. Codes with a ride ID
match by ID; older codes match by title and date.

Every import shows the fields and roster entries that would change and requires
confirmation. Full ride codes (`R2:` or compressed `R3:`) are signed with a device-local ECDSA
organizer key. Before accepting a new organizer key, compare its complete
SHA-256 fingerprint with the organizer through a separate trusted channel.
Updates to a verified ride must use that same key. Unsigned legacy rides and
rider cards are unverified; rider cards can still change matching roster
entries after confirmation. A signature does not verify individual riders or
prove that a code is the latest version, so inspect changes even for signed
codes. HTTPS and browser storage are required for signing and verification.

The organizer's private key stays in this browser's storage and is not included
in shared codes. Only that device can sign updates; other riders should share
rider cards instead. Resetting app data, clearing browser storage, or losing
the device permanently deletes the key. After key loss, the organizer must
create a new ride and have riders independently verify its new fingerprint.

Set an **Event Start Date** and **Event Start Time** in Organizer to archive a
ride 28 elapsed days after its start. The time is interpreted in the saving
device's time zone, and full ride codes carry the exact start instant to other
devices. Archiving is checked when the app is opened or in use, including
offline. Rides without both fields remain active; the existing free-text date
and staging meeting time are not interpreted as the start.
Organizer also provides **Archive This Ride** and **Restore This Ride**.
Archived rides remain available in the ride selector and can still be deleted.
A restored overdue ride stays active until its start date or time changes or it is
archived manually. Archive status is local to each browser; full ride codes
include the start but not the archive status.

Use **Clear cache & reload** while online to fetch the latest app files. It
does not delete saved rides or profiles, but unsaved form edits will be lost.
The app also checks for a newer page when opened online and falls back to its
cached page when offline. Automatic cross-device synchronization would require
a shared online service.

If saved data prevents the app from opening, **Reset app data** is available in
the header, including offline. After confirmation it deletes this app's local
rides, rosters, relay numbers, profile and organizer key, then reloads; it does not clear
other apps' storage or the offline app cache. Close other app tabs before
resetting to avoid restoring old data.

## Disclaimer & Limitation of Liability

**1. Assumption of Risk (Motorized & Off-Road Riding)**
RideOrganizer is a voluntary coordination and convenience utility intended for motorcycle and off-road group rides. Operating a motorcycle or off-road vehicle carries inherent risks of serious injury, death, and property damage. Participation in any ride organized or coordinated using this software is strictly at your own risk. Neither the software author(s), contributors, nor any ride organizer assumes responsibility for rider safety, riding conditions, terrain hazards, weather, or the actions of other participants.

**2. No Guarantee of Communications or Emergency Rescue**
This application is a local software helper that formats links and contact rosters for third-party hardware and services (including Garmin inReach, cellular satellite messaging, GMRS radios, and Cardo intercom systems). **RideOrganizer does not transmit satellite, cellular, or radio signals itself.** Off-grid messaging, dynamic SMS relay numbers, and SOS features depend entirely on third-party networks, hardware battery life, clear sky visibility, and proper user configuration. Never rely on this application as a primary life-safety or emergency dispatch tool.

**3. Navigation, GPX Tracks & Third-Party Links**
GPS tracks, GPX downloads, waypoints, and coordinate links shared through this application are provided for general reference only. Trails, roads, land-use permissions, and hazards change frequently. Always verify routes against official land-management maps, obey posted signage and local laws (including FCC licensing rules for GMRS radio operation), and never interact with your phone or GPS screen while in motion.

**4. Privacy & Local Data Storage**
RideOrganizer runs locally in your web browser and stores rider names, phone numbers, and ride details solely on your device (`localStorage`) or inside QR codes/links you explicitly share. Phone contacts are used only when you choose them: picked contacts or an imported `.vcf` file are read in the app, and **Save to Contacts** hands a contact file to your device's share sheet or downloads it. Nothing is sent to the app's author or other services. You are responsible for obtaining consent before sharing another rider's contact details and for safeguarding any exported ride codes.

**5. "As-Is" Open-Source Software**
This software is provided **"AS IS"**, without warranty of any kind, express or implied, including but not limited to warranties of merchantability, fitness for a particular purpose, or non-infringement. In no event shall the authors or copyright holders be liable for any claim, damages, lost messages, missed alerts, or other liability arising from the use of this software.



Download this app: [https://jroal.github.io/RideOrganizer/](https://jroal.github.io/RideOrganizer/) 
<img width="1155" height="1155" alt="RideOrganizerQR" src="https://github.com/user-attachments/assets/54cc98ae-92ce-4ec9-87da-3546e6f9660d" />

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
