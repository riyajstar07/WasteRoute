# WasteRoute

A web app for municipal waste vans. Before a driver goes to a collection point, the app shows how full each
point is, so they don't drive to one that has no room. A driver can hold space at a point for 30 minutes and
records the dump by scanning the QR code on the point's board. When a point is 80% full, the clearing truck for
that zone is notified. If it stays full for 4 hours, the admin is notified too.

Citizens can report waste dumped on the road by sending a photo. There is also a small Hindi helper (Sahayak)
that drivers can talk to, because many of them find typing hard.

A housing society, hotel or office can also call a van to its gate. The driver enters the weight of wet, dry,
sanitary and special care waste, and the gate confirms it with a 4-digit code. When the van checks in at a dumping
point, the app adds that point to the record. The society gets a monthly record (CSV or print) and a receipt with a
QR code that anyone can open. The record helps with the yearly return under India's Solid Waste Management Rules,
2026. It is not a government certificate, and it ends at the dumping point, not at the processing plant.

Every screen works in Hindi and English; a button in the menu switches the language.

Live site: https://waste-route.vercel.app
API: https://wasteroute-api.onrender.com (free plan; the first request can take a minute or two when the server has been asleep)

Built with React, Spring Boot and MySQL. Maps use Leaflet with OpenStreetMap. Claude is used for the AI parts,
but it is optional and the app works without it.

## Screens

| Login | Admin dashboard |
|---|---|
| ![Login page](docs/screens/login.jpg) | ![Admin dashboard](docs/screens/admin.jpg) |

| Driver: find a point | Citizen: report waste (Hindi) |
|---|---|
| <img src="docs/screens/driver.jpg" alt="Driver map" width="300"> | <img src="docs/screens/citizen-report.jpg" alt="Citizen report form" width="300"> |

**Rewards page** (points, shop coupons and leaderboard)

![Rewards page](docs/screens/rewards.jpg)

## How it works

![How the parts connect](docs/img/architecture.svg)

![A driver's trip, step by step](docs/img/driver-flow.svg)

![What happens to a citizen's report](docs/img/complaint-flow.svg)

```
WasteRoute/
├── backend/    Spring Boot API (controller, service, repository, MySQL)
└── frontend/   React app (driver, truck, citizen and admin screens)
```

---

## 1. Run it

You need **Java 21 or newer**, **Node 20+**, and **MySQL 8**.

### a) Database
MySQL creates the database by itself the first time (`createDatabaseIfNotExist=true`).
The MySQL user needs permission to create it. You can also create it yourself:

```sql
CREATE DATABASE wasteroute_db;
```

### b) Backend (port 8080)
Set your MySQL login as environment variables (don't write the password into the code):

```bash
cd backend
export DB_USERNAME=root
export DB_PASSWORD='your-mysql-password'
./mvnw spring-boot:run
```

Windows (PowerShell): `$env:DB_USERNAME="root"; $env:DB_PASSWORD="..."; .\mvnw.cmd spring-boot:run`

Tables are created automatically (`ddl-auto=update`) and demo data is added on the first start.

**No MySQL handy?** Run with the in-memory H2 database instead (data is lost on restart):

```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=h2
```

### c) Frontend (port 5173)
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. To try it on your phone, open `http://<your-laptop-ip>:5173` on the same Wi-Fi.
(Camera and real GPS on a phone need HTTPS; on plain HTTP use **Demo** location mode and type the QR code.)

### d) Turn on the AI (optional)
Sahayak works without AI using simple keyword rules. For full AI (understands any Hindi/Hinglish sentence,
fills complaints from a photo, writes the admin summary) sign in once and restart the backend:

```bash
ant auth login   # or set ANTHROPIC_API_KEY
```

The key/sign-in stays on the server; the browser never sees it. Model: `claude-opus-5-5`
(change with env var `AI_MODEL`). Server-side fallbacks are enabled, so if the model declines a request
the API retries it on a fallback model automatically.

---

## 2. Demo accounts

Created by `backend/src/main/java/com/wasteroute/config/DataSeeder.java` (only when the database is empty).
They are also one-click buttons on the login page. **Change these passwords before any real use.**

| Role | Phone | Password | Notes |
|---|---|---|---|
| Admin | 9000000001 | Admin@123 | Whole city |
| Van driver | 9000000002 | Demo@1234 | Van UP32-V-1101, 1 t, North Zone |
| Van driver | 9000000003 | Demo@1234 | Van UP32-V-1102, 1.5 t, South Zone |
| Truck team | 9000000004 | Demo@1234 | Truck UP32-T-2201, North Zone |
| Truck team | 9000000005 | Demo@1234 | Truck UP32-T-2202, South Zone |
| Citizen | 9000000006 | Demo@1234 | |

Demo points are around Lucknow (change `DEMO_LAT` / `DEMO_LNG`). Each seeded point's QR code is `WR-P<id>-DEMO`.
Point A starts 100 % full and red for 5 hours, so the escalation alert shows up a few seconds after start.

---

## 3. Demo script (5 minutes)

1. **Driver** → *Find space*: map pins show fill %. Tap **Reserve** on the best point → 30:00 countdown.
2. **Check in** → choose *Demo: stand at a point…* (or scan the QR with the camera) → **Done, I've unloaded**.
3. Press the **mic** and say *"खाली जगह बताओ"* or *"रिज़र्व करो"*. Sahayak answers out loud in Hindi.
4. Unload at a point until it passes 80 % → **Truck** gets an alert → *Mark cleared* with a photo.
5. **Citizen** → *Report* → photo + type → admin assigns a van → citizen sees *Cleaned*.
6. **Admin** → live overview, Hindi summary, 14-day chart, busiest points, CSV export, print QR labels,
   add points / vehicles / users, block users, assign complaints.

---

## 4. Business rules (`backend/src/main/resources/application.yml`)

| Rule | Value |
|---|---|
| Colours | green < 60 %, yellow 60–79 %, red ≥ 80 % |
| Reservation hold | 30 min (expired ones are freed every 30 s) |
| Check-in distance | within 200 m of the point (GPS) + the point's QR |
| Free space | capacity − current load − active reservations |
| Truck alert | when a point turns red, and again at 100 % |
| Escalation to admin | red for 240 min without clearing (`ESCALATION_MINUTES`) |
| "Full by" prediction | last 24 h fill rate, recalculated every 5 min |
| Search radius | 15 km |

Two vans can't grab the last space at the same time: reserve, check-in and clear lock the point row
(`SELECT … FOR UPDATE`).

---

### Points and coupons (`RewardService.java`)

No cash is involved. People earn points for checked work and spend them on coupons from local shops.
A shop gives a small offer and gets its name shown in the app. Admins earn no points because they approve the work.

| Who | Points | When |
|---|---|---|
| Citizen | 10 | their report is cleaned (at most 3 reports a day) |
| Van driver | 5 | check-in with QR and GPS (at most 8 a day) |
| Van driver, truck team | 25 | they clean a citizen report and add a photo |
| Truck team | 30 | they clear a red point within 2 hours |

Rules against cheating:
- The same work is never paid twice (each entry has a unique key in the database).
- A second report within 50 m of an open or recent one gets no points.
- The admin can close a report as fake. After 3 fake reports the citizen gets no more points.
- The admin gets an alert when the same driver cleans 5 reports from the same citizen in 7 days.

After cleaning, the citizen gives the vehicle 1 to 5 stars. The leaderboard shows points earned this month.
A coupon code works once, for 30 days; the admin enters it on the Rewards page when a shop asks.
The four coupons added on the first start are **examples, not real shops**. Hide them and add real ones from the admin's Rewards page.

## 5. Backend structure (`com.wasteroute`)

| Package | What's in it |
|---|---|
| `controller` | REST endpoints under `/api/v1` (Auth, Point, Driver, Truck, Complaint, Ai, Notification, Admin, Public) |
| `service` | All business logic: `PointService`, `ReservationService`, `DumpService`, `ClearingService`, `ComplaintService`, `AlertService`, `DashboardService`, `AiService`, `AdminService`, `AuthService`, `StorageService` |
| `repository` | Spring Data JPA repositories (custom JPQL sums, pessimistic lock) |
| `entity` | `User`, `Zone`, `Vehicle`, `DumpPoint`, `Reservation`, `DumpLog`, `Clearing`, `Complaint`, `Notification` |
| `scheduler` | Reservation expiry, prediction, escalation jobs (`@Scheduled`) |
| `security` | JWT (12 h) filter, role checks (`DRIVER`, `TRUCK`, `CITIZEN`, `ADMIN`), BCrypt passwords |
| `config` | Security/CORS, upload folder, demo data seeder |
| `exception` | One JSON error format: `{success, message, errorCode, fieldErrors, alternatives}` |

Main endpoints: `POST /auth/login`, `GET /points`, `GET /points/nearest-available`, `POST /reservations`,
`POST /dumps`, `GET /truck/pending-points`, `POST /points/{id}/clear`, `POST /complaints`, `POST /complaints/{id}/rate`,
`GET /rewards/me`, `POST /rewards/coupons/{id}/claim`, `GET /rewards/leaderboard?role=`, `POST /ai/command`,
`POST /ai/chat`, `GET /dashboard/summary`, `GET /reports/export`, plus `/admin/*` CRUD.

## 6. Environment variables

| Variable | Default | Use |
|---|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/wasteroute_db?...` | MySQL URL |
| `DB_USERNAME` / `DB_PASSWORD` | `root` / empty | MySQL login |
| `JWT_SECRET` | a dev value | **Set your own long random value** for anything beyond local demo |
| `FRONTEND_ORIGIN` | localhost:5173 + LAN | Allowed CORS origins |
| `ANTHROPIC_API_KEY` | not set | Optional AI (or `ant auth login`) |
| `AI_MODEL` | `claude-opus-5-5` | Claude model |
| `DEMO_LAT` / `DEMO_LNG` | Lucknow | Map centre and demo data location |
| `ESCALATION_MINUTES` | 240 | Escalation time |
| `VITE_API_ORIGIN` (frontend) | `http://<same host>:8080` | Backend address |

---

## 7. Deploy (one Docker image)

The `Dockerfile` in the repo root builds the React app, puts it inside the Spring Boot jar and runs everything on
one URL (`$PORT`, default 8080). Any Docker host works (Render, Railway, Fly.io, a VPS).

Set these environment variables on the host:

| Variable | Value |
|---|---|
| `DB_URL` | `jdbc:mysql://<host>:<port>/<database>?useSSL=true&serverTimezone=Asia/Kolkata` |
| `DB_USERNAME` / `DB_PASSWORD` | from your MySQL provider |
| `JWT_SECRET` | a long random string (48+ characters) |
| `ANTHROPIC_API_KEY` | optional, for full AI |

Without a MySQL database you can still run a demo with `SPRING_PROFILES_ACTIVE=h2` (data resets on every restart).
Uploaded photos are shrunk in the browser (longest side 1280 px) and saved in the database, so they survive restarts and redeploys.

**Render free plan:** a free server sleeps after 15 minutes without visitors. `KeepAwake.java` calls the server's own
address every 10 minutes so it stays on. This uses at most about 735 of the 750 free hours a month, so keep only **one**
free service in the Render workspace.

### Frontend on Vercel

1. On vercel.com: **Add New → Project → import `riyajstar07/WasteRoute`**.
2. Set **Root Directory** to `frontend` (framework: Vite is detected from `frontend/vercel.json`).
3. Add the environment variable `VITE_API_ORIGIN` = your backend URL (e.g. `https://wasteroute-api.onrender.com`).
4. On the backend, add the Vercel URL to `FRONTEND_ORIGIN`, e.g.
   `FRONTEND_ORIGIN=https://wasteroute.vercel.app,https://*.vercel.app`.

Vercel cannot run the Spring Boot backend (Java, scheduled jobs). Run the backend with the Dockerfile on a
Docker host such as Render.
