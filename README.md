# Robotronix — Vehicle Intelligence & Handover Platform (Demo)

Photo + video proof vehicle handovers with AI damage check, for 3 businesses:
Rental (self-drive cars) · Hotel and Resort (guest car fleet, with Valet as a preview add-on) · Two Wheeler Rental.

Three parts, one backend:

| Part | Folder | Who uses it |
|---|---|---|
| Web app (React) | `src/` | Owners, managers, staff: dashboards, fleet, bookings, reviews, reports, handovers |
| Backend (Python FastAPI + SQLite) | `server/` | Logins, all data, video/photo storage, AI model |
| Mobile UI prototype (React, `/m`) | `src/mobile/` | Design reference for the app: open http://localhost:5173/m |
| Mobile app (Flutter) | `mobile_app/` | Staff / chauffeurs: pickup + return handover with walk-around video |

## Run it (2 terminals)

```bash
# 1. backend  (Python 3.10+)
cd server
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000

# 2. web app  (Node 18+)
npm install
npm run dev        # open http://localhost:5173
```

On the very first start the web app sends its demo data and demo users to the empty server.
All accounts use password **demo123** (set `DEMO_PASSWORD` env var before first start to change it).
Data lives in `server/data/` (database + uploaded videos). Delete that folder to start completely fresh.

**Production / single server:** `npm run build`, then run only the backend - it serves the built app from `dist/` at http://<server>:8000.
**Phones / demo from anywhere:** use the laptop IP (`http://192.168.x.x:8000`) or `ngrok http 8000`.

## AI intern - plug in the model (only one file)

`server/ai_model/adapter.py` → `analyze_video(video_path)` returns a list of damages:
`{"part", "type"}` required; `"severity", "confidence", "timestamp_sec", "frame_path"` optional.

1. Copy weights/code into `server/ai_model/`, load the model at STEP 1, call it at STEP 2.
2. Set `SIMULATED = False` (removes the "Simulated AI observation" label).
3. Add libraries to `server/requirements.txt`.
4. Test without the app: `cd server && python ai_model/test_adapter.py car.mp4` → prints result, time, and **FORMAT OK** or what to fix.
5. Restart the server and do a **Return handover** with a video (web or mobile).

Use the part names listed in `docs/HANDOVER_AI_INTERN.md` (snake_case, e.g. `left_front_door`). `frame_path` images are shown to staff as evidence - recommended.
Staff must Accept / Reject every finding; only accepted ones go to Damage reviews.

## Mobile developer - Flutter app

```bash
cd mobile_app
flutter create . --org com.robotronix --project-name ai_car_inspection --platforms android,ios
flutter pub get
flutter analyze            # written without an SDK at hand - fix anything small it reports
flutter run                # or: flutter build apk --release
```
Android `android/app/src/main/AndroidManifest.xml`: add `<uses-permission android:name="android.permission.INTERNET"/>`
and `android:usesCleartextTraffic="true"` on `<application>` (needed for an http:// LAN server).
iOS `Info.plist`: `NSCameraUsageDescription`, `NSMicrophoneUsageDescription`.
APK: `build/app/outputs/flutter-apk/app-release.apk` - share by WhatsApp/Drive, no Play Store needed for the POC.

Screens: `login_screen` (business, account, password, server URL) → `vehicles_screen` (fleet with status; tap for the next handover)
→ `handover_screen` (video + odometer → AI check with accept/reject on return → customer name + OTP → sealed).
Bookings, reviews and reports stay on the web app.

## API (server/main.py - also browsable at http://localhost:8000/docs)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/status` | is the server seeded |
| GET | `/api/accounts/{business}` | names + roles for the sign-in screen |
| POST | `/api/login` | `{scenario, name, password}` → `{token, scenario, user}` |
| GET | `/api/state` | vehicles, events, bookings, expenses of **your** business only |
| POST | `/api/commit` | save changed records `{vehicles, events, bookings, expenses}`; events are append-only and sealed by the server |
| POST | `/api/ai/detect` | multipart `video` + photos → stored file names + AI findings (`skip_ai=1` = store only) |
| GET | `/api/media/{file}?token=` | uploaded video / photo / AI frame |
| POST | `/api/reset` | restore demo data for your business (managers/owners) |

Server rules: staff can't add vehicles or reset data, no one can touch another business's records, timeline entries can't be edited.

## Folder map — where to change what

| I want to…                                  | Edit this file                         |
|---------------------------------------------|----------------------------------------|
| Plug in the real AI damage model            | `server/ai_model/adapter.py` (only this!) |
| Add / edit vehicles, customers, trend data  | `src/data/<scenario>.js`               |
| Change business name, colour, demo users, dashboard numbers | `src/data/scenarios.js` |
| Change landing page text                    | `src/data/landing.js`                  |
| Change photo angles or checklists           | `src/data/checklists.js`               |
| Change which status can go to which         | `src/logic/lifecycle.js`               |
| Add a new dashboard number                  | `src/logic/metrics.js`                 |
| Change purchase prices / running costs      | `src/data/finance.js`                  |
| Change report calculations (ROI, net, ...)  | `src/logic/reports.js`                 |
| Change colours / fonts                      | `src/styles/theme.css`                 |
| Change animations                           | `src/animations/motion.js`             |
| How data is saved / changed                 | `src/logic/store.jsx` → `server/main.py` |

Pages are in `src/pages/` and reusable pieces are in `src/components/`.

## Key ideas (read once)

1. **Add-ons.** Optional modules (like Valet for hotels) are previews in `src/data/addons.js`, listed per business in `scenarios.js → addons`.
2. **Lifecycle tables decide the buttons.** You never set a status by hand. Add a row in `lifecycle.js` and the button appears on the vehicle page.
3. **Every handover uses the same wizard:** Photos → Details → AI check (return only) → OTP sign-off → sealed.
4. **AI never decides alone.** Every AI finding needs a person to Accept or Reject it. While `SIMULATED = True` in `server/ai_model/adapter.py`, the UI labels results "Simulated AI observation".

## Damage (the core of the platform)

Every damage is one record (`damages` collection) from detection to closure. Logic: `src/logic/damage.js`, actions: `src/logic/store.jsx`.

```
found at handover / recorded by manager → open → charged → (disputed → upheld / refunded)
                                             ↘ no charge (waived) · send to repair → repaired · not real (rejected)
```

- **Known damage is never charged twice.** A damage stays "on the vehicle" until repaired. Every handover starts by showing it
  (map + list); AI findings that match it (same part + type) are marked "Already recorded" and pre-rejected.
- **Pickup:** staff record any damage before handing over, so the customer is not blamed later. The trip still goes ahead.
- **Return:** accepted AI findings + damage added by hand become open records; the vehicle goes to "Damage review" until every one is decided.
- **Repairs:** the actual repair cost is added to the vehicle's expenses, so reports and ROI stay correct.
- **Money:** charges and refunds are timeline events with a charge amount, so "recovered" in all reports includes them.

| Who | Where | Sees / does |
|---|---|---|
| Staff / chauffeur | Handover wizard, Dashboard, Damage → Reported by me | Known damage before each handover, add damage, accept/reject AI; own reports and their status (no money) |
| Branch / transport manager | Damage (To review, Disputes, In repair, All damage, Insights), case page, vehicle page | Before/after evidence, damage map, edit details, charge / no charge / repair / reject, disputes, mark repaired with cost, record damage, customer report (print/PDF) |
| Owner / GM | Dashboard "Damage & recovery", Damage → Insights, Reports → Damage | Repair value vs recovered, recovery rate, open liability, most damaged parts/vehicles, repeat customers, damage after whose pickup |

Pages: `pages/Damage.jsx` (tabs), `pages/DamageCase.jsx` (one case + decisions), `pages/DamageReport.jsx` (printable report),
`components/DamageMap.jsx` (car/bike diagram), `components/damage.jsx` (rows, form, evidence), `components/handover/KnownDamage.jsx`.
The server only lets managers change an existing damage record; staff can only add new ones.

## Reports & money (read once)

- Each vehicle has a purchase cost, bookings (income) and expenses (service, repair, fuel ...).
- Demo history (6 months) is generated by `generateHistory()` in `src/data/finance.js`. New bookings and expenses you add in the app are saved on top.
- **Reports** page: owners see investment, ROI and payback; managers see operations; staff see only their own handovers (`accessLevel()` in `lifecycle.js`).
- Net = revenue + damage recovered − running cost. Annual ROI = net for the period, scaled to a year, ÷ purchase cost.

## Vehicle photos

Photos are in `public/vehicles/` (from Wikimedia Commons, free licences). Source and licence for each are in `image-manifest.json`.
**Before any client demo**, open `http://localhost:5173/dev/images`, check that every photo shows the right model, and fill in `verified_by`.
Missing photos (Force Traveller, KTM 390 Adventure) show a clean icon instead. To add one, drop `<key>.jpg` into the folder.

## 5-minute demo script

1. **Car Rental → Pooja (Branch Manager):** dashboard, then click "Overdue returns". Open the Grand i10 → **Return handover** → record/attach a walk-around video → *Use sample frames* → Details → AI check: **Accept** → OTP `4821` → sealed.
2. **Damage reviews:** charge the customer, then check the dashboard "recovered" number go up.
3. **Hotel → Arjun (Transport Manager):** open the Audi Q2 (Reserved) → **Start trip handover**. Then open **Valet Inspection** under Add-ons.
4. Use **Reset demo** in the top bar to start fresh.


## NEW: Service Station business (4th business)

Inspection-only flow for automobile service centres (check-in / pickup / arrival / delivery / drop, dock cameras or phone, optional OTP/WhatsApp, manual or automatic reports set by the Super Admin).
Demo users: Anil Mehta (Super Admin), Rajesh Gupta (Owner), Vikas Sharma (Workshop Manager), Kiran Patel (Service Advisor), Ramesh Yadav (Pickup Driver) - password demo123, OTP 4821.
**Full flow, screens, code and remaining work: see `docs/SERVICE_STATION.md`.**
