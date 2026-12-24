# City Health Care Solution

Android app for a hospital equipment, home care and ambulance shop in Agra. One app, three people: the **family** at home, the **team** on the road, the **shop owner**. In English and Hindi.

This is a working demo of the front end. There is no server: everything is saved on the phone it runs on.

## Get it on a phone

Open [the latest release](../../releases/tag/android-latest) on an Android phone (8 or newer), tap `City-Health-Care.apk`, and allow installs from this source.

## Try the whole loop

1. As the family, book a wheelchair. Pick a day, take a photo of an ID, sign, pay.
2. Tap your picture, switch to **Shop owner**, and give the job to Rakesh.
3. Switch to **Team**. Check the machine, drive, take a photo, teach the family, finish.
4. Go back to **Family**. The wheelchair now stands in the room. Keep it a month longer and the payment reaches the owner.
5. On **Ambulance**, hold the red button. A van is found and drives to you on the map.

"Start the demo again", under your picture, puts everything back.

## What works and what is acted out

| Works for real | Acted out in this demo |
|---|---|
| Prices, stock, free dates, late rent | The login code: any number gets in |
| Duty clashes, rest between shifts, who is free | Payments: no money moves |
| Signature, photos, reading stickers with the camera | Vans: they move along a sketched map, faster than in life |
| The assistant, typed or spoken, in both languages | WhatsApp messages the shop would send by itself |
| Notifications on the phone | Sync: two phones do not see each other's bookings |
| Call, WhatsApp and Maps buttons | |

People, prices, counts, number plates and addresses of customers are samples. The shop's name, address and phone numbers are real, so the call buttons do ring the shop.

## Work on it

Needs Node 22.

```bash
npm ci
npm run dev      # http://localhost:5173
npm test         # rules, store, assistant
npm run build    # dist/
```

Walk the main loops, and open every screen in both languages, in a real browser (needs Python with `playwright` and `pillow`):

```bash
python scripts/flow.py
```

Build the APK (needs the Android SDK and JDK 21), or let CI do it on every push to `main`:

```bash
npm run build && npx cap sync android
cd android && ./gradlew assembleDebug
```

### Where things are

| | |
|---|---|
| `src/data/catalog.ts` | Machines, prices, services, shop details. **Change sample prices here** |
| `src/data/seed.ts` | Sample stock, rentals, staff, vans |
| `src/data/store.ts` | Everything a tap can change, saved on the phone |
| `src/logic/` | Rules (rent, stock, rosters), the crew's day, the assistant |
| `src/family/`, `src/team/`, `src/owner/` | Screens for each person |
| `src/three/` | The 3D models, drawn in code |
| `src/assets/3d/` | Still pictures of those models. Remake them with `python scripts/render_icons.py` |
| `android/` | The Android shell (Capacitor) |

### Updates without removing the old app

Android only installs an update that is signed with the same key. Make one key once, and store it as a repository secret named `DEMO_KEYSTORE`:

```bash
keytool -genkeypair -keystore demo.keystore -storetype PKCS12 -storepass android -keypass android \
  -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=City Health Care demo"
base64 -w0 demo.keystore   # paste this into Settings > Secrets and variables > Actions
```

Keep `demo.keystore` out of the repository.

### Browser version

`netlify.toml` is ready: connect the repository in Netlify once and every push publishes the browser version.
