# Sovereign Aero — Private Jet Charter & Digital Brokerage Platform

A luxury digital brokerage platform connecting charter clients with aircraft operators through instant Haversine-based distance and flight-time pricing, transparent quote approvals, interactive route mapping, and an empty-leg marketplace.

---

## ✈️ Live Project Architecture

```
private-jet-brokerage/
├── backend/
│   ├── auth.py              # JWT token generation, verification & password hashing
│   ├── database.py          # SQLite schema, indices & database connection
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

### 1. Backend (FastAPI + SQLite)
```bash
cd private-jet-brokerage/backend
# Install dependencies
python -m pip install fastapi uvicorn reportlab python-jose passlib bcrypt python-multipart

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
SOVEREIGN_CORS_ORIGINS=https://your-frontend-domain.example

# Optional: Enable real Email OTP delivery via Gmail App Password (falls back to terminal log if blank)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-gmail@gmail.com
SMTP_PASS=your-16-char-app-password
SMTP_FROM=your-gmail@gmail.com
```

The JWT secret must remain private and be kept stable across backend restarts. Local development uses
only a clearly marked fallback value.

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

## 👥 Demo User Credentials (Quick Role Switcher Available in UI)

| Role | Name | Email | Password | Permissions & Features |
| --- | --- | --- | --- | --- |
| **Client** | Alexandre Mercer | `client@apexjets.com` | `client123` | Search routes, instant quotes, request flights, accept quotes, download PDF. |
| **Operator** | Elena Rostova | `operator@skylinefleet.com` | `operator123` | Manage fleet, add aircraft, adjust base hourly rates, post empty legs. |
| **Broker / Admin** | Marcus Sterling | `broker@sovereigncharter.com` | `broker123` | Adjust commission margins, authorize quotes, manage booking pipeline, system KPIs. |

*(Note: The navbar features a 1-click **Quick Role Switcher** dropdown to seamlessly switch roles during viva and live presentations without retyping credentials).*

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
