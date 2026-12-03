# START HERE — AI Car Inspection by Robotronix (POC handover)

Read this first. Then read the document for your role:

| You are | Read |
|---|---|
| **AI intern** (video damage model) | `docs/HANDOVER_AI_INTERN.md` |
| **Mobile developer** (Flutter) | `docs/HANDOVER_MOBILE_DEVELOPER.md`, then `docs/MOBILE_UI_UX_SPEC.md` (every screen, with a build prompt and screenshots) |
| Anyone who wants the full technical reference | `README.md` |

## What this product is

When a vehicle is handed to a customer (pickup) and comes back (return), the staff member records a short
walk-around video. The AI checks the return video for **new** damage. Staff accept or reject each AI finding.
A manager then decides each damage: charge the customer, no charge, send to repair, or not real.
Owners see what damage costs the business and how much is recovered.

It works for three businesses: **Rental** (self-drive cars), **Hotel and Resort** (guest car fleet, with Valet as a preview add-on)
and **Two Wheeler Rental**. Each business has its own users, data and dashboards.

## The three parts

```
 Mobile app (Flutter)  ──┐
                         ├──>  Backend (Python FastAPI + SQLite)  ──>  AI model (server/ai_model/adapter.py)
 Web app (React)  ───────┘        one server, one database, one API
```

| Part | Folder | Status |
|---|---|---|
| Web app — dashboards, fleet, bookings, damage, reports, handover wizard | `src/` | **Done and tested** |
| Backend — logins, data, video storage, rules, AI call | `server/` | **Done and tested** |
| AI model plug-in point | `server/ai_model/adapter.py` | **Ready.** It returns simulated results until the intern plugs in the real model |
| Mobile app UI/UX — working prototype | `src/mobile/` → open **http://localhost:5173/m** | **Done and tested** — this is the design the Flutter app must follow |
| Mobile app (Flutter) | `mobile_app/` | **Starting point written.** The developer builds it to match the prototype and tests it on a phone |

## Run everything on one laptop (10 minutes)

You need Python 3.10+ and Node 18+.

```bash
# Terminal 1 — backend
cd server
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000

# Terminal 2 — web app
npm install
npm run dev          # open http://localhost:5173
```

- Every demo account uses the password **demo123**. The customer OTP in the demo is **4821**.
- On the first start, the web app fills the empty server with demo data. To start fresh, stop the server and delete `server/data/`.
- Phones on the same Wi-Fi reach the server at `http://<laptop-IP>:8000`, for example `http://192.168.1.20:8000`. To find the IP, run `ipconfig` on Windows.

### Demo accounts (password demo123)

| Business | Staff (does handovers) | Manager (decides damage) | Owner / GM (money and insights) |
|---|---|---|---|
| Rental | Imran Khan (Counter Staff) | Pooja Sharma (Branch Manager) | Vikram Jain (Owner) |
| Hotel and Resort | Ravi Kumar (Chauffeur) | Arjun Singh (Transport Manager) | Meera Kapoor (General Manager) |
| Two Wheeler Rental | Sneha Patil (Counter Staff) | — (the owner does the manager's work) | Rahul Verma (Owner) |

The sign-in screen lists every account for the chosen business.

## What has been done

**Backend (`server/main.py`)**
- Login with a password for each person. Each user only sees their own business's data.
- One API is shared by the web and mobile apps: login, state, commit, AI detect, media, reset. See the API table in `README.md`.
- Server rules:
  - Staff cannot add vehicles or change damage decisions. Only managers can.
  - No user can read or change another business's records.
  - Handover records are sealed with a hash and cannot be edited.
- Uploaded videos, photos and AI frames are stored in `server/data/media/`.
- The AI model is called from a single function in a single file (`adapter.py`).
- The backend can also serve the built web app (`npm run build`), so one server runs everything.

**Web app (`src/`)**
- Role-based dashboards for staff, managers and owners in all three businesses.
- Fleet, vehicle pages, lifecycle buttons, bookings, expenses, and reports (revenue, ROI, payback, damage).
- Handover wizard covering pickup and return: video and photos, details, AI check with accept/reject, customer OTP, then sealed.
- **Damage module (the core of the product):**
  - Known damage is shown at every handover and is never charged twice.
  - Each damage has a case page with before/after evidence, a car or bike damage map, and history.
  - Manager decisions: charge, no charge, repair, not real. Disputes can be upheld or refunded.
  - When a repair is marked done, its actual cost is added to the vehicle's expenses.
  - A customer damage report can be printed or saved as PDF.
  - Insights for owners: most damaged parts and vehicles, repeat customers, recovery rate, and staff who are missing damage at pickup.

**Mobile app (`mobile_app/`)**
- Screens: login (server URL, business, account, password) → vehicles → handover.
- The handover screen shows known damage, records the video, runs the AI check (return only) with accept/reject, then takes the customer name and OTP and seals the record.
- It calls the same backend as the web app, so everything recorded on the phone appears on the web dashboards straight away.

## What is remaining (by owner)

| # | Task | Owner | Notes |
|---|---|---|---|
| 1 | Plug the trained model into `adapter.py`, set `SIMULATED = False`, and pass `test_adapter.py` | AI intern | `docs/HANDOVER_AI_INTERN.md` |
| 2 | Map the model's labels to the app's part and type names | AI intern | List in the intern doc |
| 3 | Save a frame image for each damage (`frame_path`) | AI intern | Strongly recommended, because staff see it as evidence |
| 4 | Make sure one 50-second, 15–25 MB video is processed in under about 60 seconds on the server machine | AI intern | Sample frames instead of using every frame |
| 5 | Build the Flutter screens to match the `/m` prototype. Create the Flutter project shell, run `flutter analyze`, fix small issues, and build the APK | Mobile developer | `docs/HANDOVER_MOBILE_DEVELOPER.md` |
| 6 | Test on a real Android phone against the laptop server, covering pickup and return | Mobile developer and AI intern together | Checklist in the mobile doc |
| 7 | Apply the Robotronix logo, app icon and splash screen | Mobile developer | Optional for the POC |
| 8 | Hosting: a cloud server with HTTPS | Later, not part of this POC | For a demo from anywhere, `ngrok http 8000` is enough |
| 9 | Real SMS OTP (the demo uses the fixed code 4821) | Later | |
| 10 | Production items: password change, backups, Postgres instead of SQLite, Play Store | Later | Not needed for the POC |

## Joint test — done when all of these pass

1. Start the server and sign in on the phone app as **Rental → Imran Khan**.
2. Pick a vehicle that is "In use", then do a **Return** handover with a real 30–50 second walk-around video.
3. The AI check shows findings from the **real model**. The "Simulated" label is gone.
4. Accept one finding, reject one, enter OTP 4821, and seal the handover.
5. On the web, sign in as **Pooja Sharma** (Rental manager) → **Damage** → **To review**. The accepted finding is there with the video and AI frame.
6. Charge it. Then sign in as **Vikram Jain** (owner): the Dashboard card "Damage & recovery" shows the change.

## Not included in the zip, and why

`node_modules/` (`npm install` recreates it), `dist/` (`npm run build` recreates it), `server/data/` (the database and videos are recreated on first start), and the Python cache.


## NEW: Service Station business (4th business)

Inspection-only flow for automobile service centres (check-in / pickup / arrival / delivery / drop, dock cameras or phone, optional OTP/WhatsApp, manual or automatic reports set by the Super Admin).
Demo users: Anil Mehta (Super Admin), Rajesh Gupta (Owner), Vikas Sharma (Workshop Manager), Kiran Patel (Service Advisor), Ramesh Yadav (Pickup Driver) - password demo123, OTP 4821.
**Full flow, screens, code and remaining work: see `docs/SERVICE_STATION.md`.**
