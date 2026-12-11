# Sovereign Aero — Private Jet Charter & Digital Brokerage Platform

A luxury digital brokerage platform connecting charter clients with aircraft operators through instant Haversine-based distance and flight-time pricing, transparent quote approvals, interactive route mapping, and an empty-leg marketplace.

---

## ✈️ Live Project Architecture

```
private-jet-brokerage/
├── backend/
│   ├── auth.py              # JWT token generation, verification & password hashing
│   ├── database.py          # SQLite/PostgreSQL schemas and database connection
│   ├── main.py              # FastAPI REST endpoints & role-based middleware
│   ├── pdf_generator.py     # Executive ReportLab PDF quote generator
│   ├── pricing.py           # Haversine distance, flight times, pricing & fuel stop engine
│   ├── seed_data.py         # 35+ global aviation hubs, 8 executive jets & sample bookings
│   ├── test_pricing.py      # Unit tests (100% pass)
│   └── charter.db           # SQLite database
├── frontend/
│   ├── src/
│   │   ├── components/      # Navbar, AirportSearchInput, FlightRouteMap, AuthModal
│   │   ├── views/           # HomeSearchView, FleetView, EmptyLegsView, Dashboards (Client/Operator/Broker)
│   │   ├── api.js           # API integration service
│   │   ├── App.jsx          # Root component & role routing
│   │   └── index.css        # Luxury navy/gold theme & glassmorphic utilities
│   ├── package.json
│   ├── tailwind.config.js   # Custom design tokens (#0A1128 navy & #D4AF37 gold)
│   └── vite.config.js
├── BUILD_LOG_AND_VIVA.md    # Complete 4-phase build log, bugs, viva questions & answers
└── README.md
```

---

## 🚀 How to Run Locally

### 1. Backend (FastAPI + SQLite or PostgreSQL)
```bash
cd private-jet-brokerage/backend
# Install dependencies
python -m pip install -r requirements.txt

# Initialize and seed database
python seed_data.py

# Run unit tests
python test_pricing.py

# Start backend server
python -m uvicorn main:app --port 8000 --reload
```
Backend API will be live at: **`http://127.0.0.1:8000`**  
Interactive API Docs (Swagger): **`http://127.0.0.1:8000/docs`**

---

## Production Configuration

Set these environment variables before deploying:

```bash
SOVEREIGN_JWT_SECRET=<long-random-secret>
SOVEREIGN_INITIAL_BROKER_PASSWORD=<unique-16+-character-password>
SOVEREIGN_CORS_ORIGINS=https://your-frontend-domain.example
SOVEREIGN_ENV=production
DATABASE_URL=<PostgreSQL connection string>

# Brevo SMTP relay (configure in Render Environment; never commit credentials)
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=2525
SMTP_USER=<Brevo SMTP login>
SMTP_PASS=<Brevo SMTP key>
SMTP_FROM=<verified sender address>
```

The JWT secret must remain private and be kept stable across backend restarts. Local development uses
only SQLite when `DATABASE_URL` is unset. Production requires PostgreSQL to avoid losing data on
Render's ephemeral filesystem. The first boot seeds an empty database with the project demo fleet and
sample records; it will not overwrite a database that already contains airport data. Production seed
accounts other than the broker receive random inaccessible passwords; the initial broker password is
read from `SOVEREIGN_INITIAL_BROKER_PASSWORD` and is never logged.

### 2. Frontend (React + Vite + Tailwind + Leaflet)
```bash
cd private-jet-brokerage/frontend
# Install dependencies
npm install

# Start Vite development server
npm run dev
```
Frontend will be live at: **`http://127.0.0.1:5173`**

---

## 👤 Demo Accounts

Demo account credentials should be created only in the local development database using secure,
environment-managed values. They must not be hard-coded in frontend source files.

---

## 🌟 Key Features

1. **Instant Haversine Distance & Flight-Time Calculator:**
   Great-circle navigation distance in Nautical Miles ($R = 3440.065\text{ NM}$) with aircraft cruise speeds and climb/descent buffer.
2. **Interactive Flight-Path Map (Leaflet.js):**
   Renders curved geodesic Great-Circle route arcs over dark-mode aviation maps with origin/destination markers and tech stop flags.
3. **Automated Technical Fuel-Stop Routing:**
   Automatically detects routes exceeding aircraft range (e.g. New York to London on a light jet) and suggests intermediate technical refueling stops (Shannon, Gander, Keflavik).
4. **Downloadable Executive PDF Quotes:**
   High-resolution executive PDF charter quotations generated via ReportLab with itemized pricing, tail specs, and broker approval watermark.
5. **Empty-Leg Deals Marketplace:**
   Lists repositioning flights at 50%–75% discounts with instant 1-click reservation.
6. **Booking Lifecycle State Machine:**
   Structured workflow transitions: **Pending ➔ Quoted ➔ Confirmed ➔ Completed**.
