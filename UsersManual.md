# RideOrganizer User Manual

**RideOrganizer** is a free, offline-ready web app designed for motorcycle and off-road group rides. It keeps your ride's route file, GMRS radio channel, helmet intercom settings, and group contact list in one place—even when you are miles away from cell service. It can be installed in your phone as a web app. The goal is to simply the communication setup for group rides.

---

## Part 1: One-Time Setup (Do This Before Your First Ride)

You only need to install the app and enter your personal info **once**. Your phone will remember it for all future rides.

### Step 1: Install the App on Your Phone
Open the RideOrganizer link (`https://jroal.github.io/RideOrganizer/`) while you have cell or Wi-Fi signal:

* **On Android (Chrome):**
  1. Open the link in **Chrome**.
  2. Tap the **Install App** banner at the bottom (or tap the **⋮ menu** in the top-right corner → **Add to Home screen** / **Install app**).
* **On iPhone (Safari):**
  1. Open the link in **Safari** *(must be Safari—Chrome on iPhone will not show the install option)*.
  2. Tap the **Share** button (the square with an arrow pointing up at the bottom of your screen).
  3. Scroll down and tap **Add to Home Screen** → **Add**.

> **Tip:** If you clicked the link inside the Facebook app, tap **⋮** or the **Safari/Compass icon** and choose **Open in Chrome** or **Open in Safari** before adding it to your home screen.

### Step 2: Save Your Personal Rider Profile
1. Open the **RideOrganizer** icon on your home screen.
2. Tap the **Roster / SMS** tab at the bottom.
3. Fill in your details under **1. My Rider Profile**:
   * **My Name / Callsign:** Your name (e.g., *Jim*).
   * **My Mobile Number:** Your 10-digit cell number (include `+1`, e.g., `+17025550199`).
   * **My Satellite Comms:** Choose **Garmin inReach** if you carry an inReach communicator, **Satellite Phone Only** if you rely on your phone's built-in satellite texting (Pixel 9+, iPhone 14+, Galaxy S25+), or **Neither** if you have no satellite comms and will rely on cell service only.
   * **Helmet / Radio Gear:** Optional note (e.g., *Cardo + GMRS* or *Sena*).
   * **My inReach Address (optional):** Enter only your username, the part before `@inreach.garmin.com`, which is filled in for you. This is mainly for first-generation inReach units (original inReach Mini, Explorer+, SE+) that do not support Garmin Messenger group chats. Riders on those units can't join group threads, so others message them one-on-one at this address.
4. Tap **Save My Profile & Sync to Ride**.

---

## Part 2: Loading a Ride Before You Head Out

Your Ride Organizer will share the ride details before the trip using either a **One-Tap Ride Link** or a signed **Share Code** (`R2:...`, or a compressed `R3:...` code for larger rides).

Ride links must use HTTPS and cannot contain embedded credentials. HTTPS does not guarantee a link is safe: check the destination displayed below each button and trust the organizer before opening a link or downloading a file. Links can redirect to other sites. Older rides with unsafe links must be edited before those links can be used.

* **Using a One-Tap Ride Link:** Tap the link your organizer posted (open it in Chrome or Safari). The app will automatically load the ride's route, radio channels, and roster.
* **Using a Share Code (`R2:...`):**
  1. Copy the text code your organizer posted in the group chat.
  2. Open **RideOrganizer** → tap **QR Sync** at the bottom.
  3. Paste the text into the **Or Paste Shared Ride / Rider Code Text** box and tap **Import Code**.

Review the proposed ride and roster changes before choosing **Import**. For a new signed ride, compare the entire organizer fingerprint with the organizer through a separate trusted channel before checking the verification box. Later updates must be signed by that same organizer key. Unsigned older rides and rider cards are not authenticated; a signed code also does not prove individual rider identities or that it is the latest update.

Organizers can find their fingerprint in **QR Sync**. The private signing key stays on the organizing device. Other riders should share rider cards rather than full-ride updates. Resetting app data or clearing browser storage deletes the key; if it is lost, create a new ride and have riders verify the new fingerprint.

### Download the Route & Join Helmet Intercoms (While Still Online)
Tap the **Ride Hub** tab at the bottom to get your bike and helmet ready before losing cell service:
* **📥 Download GPX:** Downloads the route file directly to your phone so you can import it into **Garmin Tread**, **onX Offroad**, or **Garmin Explore**.
* **🎧 Join Cardo DMC:** If you use a Cardo headset, tap this button to open the Cardo Connect app and join the group automatically.
* **Sena Mesh / GMRS Radio:** Check the **GMRS Channel**, **Privacy Tone**, and **Sena Open Mesh Channel** boxes on the Ride Hub screen and set your radio and headset to match.

---

## Part 3: At the Trailhead (Before Leaving Cell Service)

Once everyone meets at the staging area, take two minutes to sync the group's contact list and open satellite text channels.

### Step 1: Sync the Group Roster (No Internet Needed)
1. **Add Missing Riders:** If you arrived at the trailhead without loading the ride first, open **QR Sync** → **Open Camera QR Scanner** and scan the Ride Organizer's **Full Ride + Roster QR** code.
2. **Share Your Rider Card:** If you weren't on the organizer's list yet, tap **My Rider Card Only QR** on your **QR Sync** screen so the organizer (or other riders) can scan your phone.
3. **Optional: Use Your Phone's Contacts:** In **Roster / SMS**, tap **📇 Import from Contacts** to pick people from your phone's contacts (Android Chrome), or **📁 Import .vcf File** to choose a contact file exported from Contacts (iPhone, Android). Pick a number, set the rider's satellite comms, then tap **Add to Roster**. To save a rider to your phone, tap **📇 Save to Contacts** on their card; your phone's share sheet opens so you can add them. Only the people you choose are read or saved; nothing is synced automatically.
4. **Fix a Rider's Details:** On a rider's card in **Roster / SMS**, tap **✎** to correct their name, number, satellite comms, inReach address, or intercom/GMRS gear, then tap **Save Changes**. Editing your own entry also updates your Rider Profile.
5. **Optional inReach Addresses (Older Devices):** Some first-generation inReach units (Mini, Explorer+, SE+) do not support Garmin Messenger group chats. For those riders, enter their username (the part before `@inreach.garmin.com`) in **inReach Address**. A **✉️ Message inReach Address** button then appears on their card for one-on-one messages. This is optional and mainly for those older devices; newer units can use Garmin Messenger. To leave your own address out of shared QR codes, clear **Include my inReach address in shared codes** in the **QR Sync** tab.

### Step 2: Set Up Off-Grid Texting (Mixed Groups)
If some riders have a **Garmin inReach** and others only have a **Satellite-Capable Phone**, Garmin requires a quick "handshake" text while you still have cell service so phone-only riders can reply later over satellite:

* **If You Have a Garmin inReach:**
  1. Open your **Garmin Messenger** app → **Device** (or **Settings** → **Messages**) and make sure **Include Coordinates / Location** is turned **ON**.
  2. In **RideOrganizer**, go to **Roster / SMS** and tap **👋 Send Handshake SMS** next to each **Sat Phone** rider (or copy their cell number into Garmin Messenger) to send a quick *"Trail check"* text.
* **If You Have a Satellite Phone Only (No inReach):**
  1. Watch for a *"Trail check"* text to arrive from each Garmin inReach rider in your normal **Messages** app.
  2. **Leave those text threads open** (pin them to the top of your Messages app so they are easy to find). You do **not** need to save them as contacts.
  3. *(Optional)* Copy the 10-digit number the text came from, paste it into the **Relay #** box next to that rider in **RideOrganizer**, and tap **Save**.

---

## Part 4: Using the App on the Trail (Zero Cell Service)

Once you leave cell coverage, **RideOrganizer** works completely offline:

* **Check Radio & Intercom Channels:** Open **Ride Hub** anytime to verify the group's GMRS channel, privacy tone, or Sena Mesh channel.
* **Text Another Rider:** Open **Roster / SMS** and tap the message button next to the rider you want to reach:
  * *InReach to InReach:* Use your **Garmin Messenger** app.
  * *Phone to InReach:* Tap **💬 Open Relay SMS Thread** in RideOrganizer (or reply directly inside the pinned text thread in your Messages app).
  * *Phone to Phone:* Tap **💬 Message** to text them via your phone's satellite connection.
* **Find a Rider on Your Offline Map:** If someone texts you their GPS coordinates (e.g., `36.1425, -115.4218`), copy their message, paste it into the **Off-Grid Coordinate Pin Dropper** at the bottom of **Ride Hub**, and tap **Open Map App** to drop a pin right on your map.

> **Trail Tip for Phone-Only Satellite Users:** Unlike a handlebar-mounted inReach that checks for messages automatically, smartphones must be stopped and pointed toward the open sky to send or check for waiting satellite texts. Keep messages short and plain text only (no photos or emojis).

---

## Part 5: For the Ride Organizer (Creating & Managing a Ride)

If you are leading or organizing a ride, use this workflow to set up the ride details ahead of time and manage the roster at the trailhead. Note: While the roster can support up to 250 riders, the full ride QR code can only support 20 to 25 riders.

### Step 1: Create & Configure the Ride (Before the Ride)
1. Open **RideOrganizer** and tap **+ Ride** at the top right to start a fresh ride (your own Rider Profile will be added to the roster automatically).
2. Switch to the **Organizer** tab at theRoster QR** code.
2. **Share Your Rider Card:** If you weren't on the organizer's list yet, tap **My Rider Card Only QR** on your **QR Sync** screen so the organizer (or other riders) can scan your phone.

### Step 2: Set Up Off-Grid Texting (Mixed Groups)
If some riders have a **Garmin inReach** and others only have a **Satellite-Capable Phone**, Garmin requires a quick "handshake" text while you still have cell service so phone-only riders can reply later over satellite:

* **If You Have a Garmin inReach:**
  1. Open your **Garmin Messenger** app → **Device** (or **Settings** → **Messages**) and make sure **Include Coordinates / Location** is turned **ON**.
  2. In **RideOrganizer**, go to **Roster / SMS** and tap **👋 Send Handshake SMS** next to each **Sat Phone** rider (or copy their cell number into Garmin Messenger) to send a quick *"Trail check"* text.
* **If You Have a Satellite Phone Only (No inReach):**
  1. Watch for a *"Trail check"* text to arrive from each Garmin inReach rider in your normal **Messages** app.
  2. **Leave those text threads open** (pin them to the top of your Messages app so they are easy to find). You do **not** need to save them as contacts.
  3. *(Optional)* Copy the 10-digit number the text came from, paste it into the **Relay #** box next to that rider in **RideOrganizer**, and tap **Save**.

---

## Part 4: Using the App on the Trail (Zero Cell Service)

Once you leave cell coverage, **RideOrganizer** works completely offline:

* **Check Radio & Intercom Channels:** Open **Ride Hub** anytime to verify the group's GMRS channel, privacy tone, or Sena Mesh channel.
* **Text Another Rider:** Open **Roster / SMS** and tap the message button next to the rider you want to reach:
  * *InReach to InReach:* Use your **Garmin Messenger** app.
  * *Phone to InReach:* Tap **💬 Open Relay SMS Thread** in RideOrganizer (or reply directly inside the pinned text thread in your Messages app).
  * *Phone to Phone:* Tap **💬 Message** to text them via your phone's satellite connection.
* **Find a Rider on Your Offline Map:** If someone texts you their GPS coordinates (e.g., `36.1425, -115.4218`), copy their message, paste it into the **Off-Grid Coordinate Pin Dropper** at the bottom of **Ride Hub**, and tap **Open Map App** to drop a pin right on your map.

> **Trail Tip for Phone-Only Satellite Users:** Unlike a handlebar-mounted inReach that checks for messages automatically, smartphones must be stopped and pointed toward the open sky to send or check for waiting satellite texts. Keep messages short and plain text only (no photos or emojis).

---

## Quick Troubleshooting

* **"My phone says Offline Mode at the top—is the app broken?"**
  No. **Offline Mode** is normal when you leave cell service. Your ride details, radio channels, QR scanner, roster, and coordinate pin dropper all continue working offline.
* **"I updated my ride or scanned a new QR code, and it looks outdated."**
  While you have internet, open the app URL in Chrome/Safari, refresh the page once, and close/reopen the app so it downloads the latest version.
* **"The app won't open because of saved data."**
  Close other RideOrganizer tabs, then tap **Reset app data** at the top and confirm. This permanently deletes saved rides, rosters, relay numbers, your profile, and your organizer signing key on this device. It works offline and does not clear the app cache.
* **"Can I delete old rides after the trip?"**
  Yes. Select the old ride from the dropdown menu at the top of the screen, tap the **Organizer** tab at the bottom, and tap **Delete This Ride**. Your personal profile stays saved.
