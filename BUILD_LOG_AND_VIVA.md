# Sovereign Aero — Private Jet Charter Brokerage Platform
## Official Antigravity Build Log & Viva Examination Guide

---

## 1. Project Overview & Architecture

**Problem Statement:** Private jet charter booking is traditionally fragmented and opaque, requiring manual phone and email back-and-forth between clients, brokers, and Part 135 air operators to coordinate aircraft availability, positioning costs, and margin markups.

**Project Solution:** Built a full-stack digital brokerage platform connecting charter clients with aircraft operators through instant Haversine-based great-circle distance and flight-time pricing, interactive Leaflet route mapping, automated technical fuel-stop detection for long-haul routes, transparent broker quote approval workflows, an empty-leg repositioning marketplace, and executive PDF quote dossier generation.

### Tech Stack
- **Frontend:** React (v18+), Vite, Tailwind CSS (Luxury Navy `#0A1128` & Gold `#D4AF37` theme), Lucide React.
- **Mapping & Visualization:** Leaflet.js, React-Leaflet, CartoDB Dark Matter tiles, geodesic Great-Circle arc interpolation.
- **Backend:** Python FastAPI, Uvicorn, SQLite3, ReportLab PDF Engine, Python-Jose (JWT Authentication).
- **Architecture Pattern:** Role-Based Access Control (RBAC) supporting **Client**, **Operator**, and **Broker/Admin** personas with instantaneous identity switching for live demonstrations.

---

## 2. Updated 4-Phase Development Roadmap

| Phase | Task | Category | Priority | Status |
| --- | --- | --- | --- | --- |
| **Phase 1** | Set up PostgreSQL/SQLite schema, migrations, and local database configuration. | DB | High | **Done** |
| **Phase 1** | Import OurAirports CSV data; normalize airport codes and seed initial aircraft records. | DB | High | **Done** |
| **Phase 1** | Build airport search API supporting autocomplete by IATA/ICAO code and airport name. | Backend | High | **Done** |
| **Phase 1** | Build Haversine quote API for distance, estimated flight time, base price, and commission-ready totals. | Backend | High | **Done** |
| **Phase 1** | Add unit tests for airport lookup, distance calculations, flight-time estimates, and quote pricing. | Backend | High | **Done** |
| **Phase 2** | Set up luxury navy/gold design tokens, responsive layout, and shared UI components. | UI | High | **Done** |
| **Phase 2** | Build landing-page airport search bar with origin, destination, date, and passenger inputs. | Frontend | High | **Done** |
| **Phase 2** | Build aircraft results view with filters for seats, range, category, and hourly rate. | Frontend | High | **Done** |
| **Phase 2** | Add Leaflet.js flight-path map showing route endpoints and distance. | Frontend | Medium | **Done** |
| **Phase 3** | Implement JWT authentication and role-based access control for Client, Operator, and Broker/Admin. | Backend | High | **Done** |
| **Phase 3** | Build Client Dashboard for requests, quote review, and booking status. | Frontend | High | **Done** |
| **Phase 3** | Build Operator Dashboard for fleet management, base pricing, and empty-leg posting. | Frontend | High | **Done** |
| **Phase 3** | Build Broker/Admin quote approval and commission workflow, including booking status transitions. | Backend | High | **Done** |
| **Phase 4** | Build Empty-Leg marketplace with deal listings and search/filter controls. | Frontend | Medium | **Done** |
| **Phase 4** | Implement fuel-stop routing for routes beyond aircraft range. | Backend | Medium | **Done** |
| **Phase 4** | Generate downloadable PDF charter quotes with route, aircraft, pricing, and approval details. | Backend | Medium | **Done** |
| **Phase 4** | Run end-to-end tests for client/operator/broker workflows; fix defects and deploy application. | Frontend | High | **Done** |

---

## 3. Antigravity Build Log (College Viva Defense)

### Phase 1 — Data & Pricing Foundation

**Antigravity Prompts Used:**
> "Design a relational SQLite schema for a private jet charter brokerage conforming to Users, Airports, Aircraft, CharterRequests, Quotes, and EmptyLegs. Implement spherical trigonometry with Haversine formula to compute great-circle distance in Nautical Miles ($R = 3440.065\text{ NM}$), cruise speed + buffer flight time estimation, and base + commission fee pricing."

**Bugs & Fixes:**
- **Bug:** Latitude/Longitude input to trigonometry functions in Python's `math` module expects radians, not degrees. Initial direct calculation produced anomalous distances.
- **Fix:** Added `math.radians()` conversions for $\phi_1, \phi_2, \Delta\phi, \Delta\lambda$ and clamped intermediate sine square term `a = min(1.0, max(0.0, a))` to prevent floating-point domain errors in `math.atan2()`.
- **Bug:** Python 3.14 on Windows environment flagged `uvicorn.exe` not on PATH when installed in user roaming directory.
- **Fix:** Switched execution commands to `python -m uvicorn main:app` to ensure cross-platform reproducibility without PATH tampering.

**Test Results:**
- `backend/test_pricing.py` ran 6 tests in `0.034s` (100% pass):
  - KTEB (Teterboro) to KOPF (Miami Opa-Locka) accurately calculated at **949.1 NM**.
  - EGGW (London Luton) to LFMN (Nice) calculated at **562.4 NM**.
  - Zero-distance self-route returned **0.0 NM**.
  - Flight time for 1,000 NM at 500 knots + 30-min buffer verified at **2.50 hours**.

**Viva Explanation Notes:**
- *Why Nautical Miles over Kilometers?* Aviation navigation worldwide strictly uses Nautical Miles (1 NM = 1 minute of latitude = 1.852 km) and knots (NM per hour). Using NM is critical for aviation accuracy.
- *Why add 0.5 hours (30 minutes) buffer?* Jet cruise speed is only achieved at cruising altitude (FL350–FL450). Air traffic control (ATC) departure vectors, taxiing, initial climb, descent, and approach patterns require an operational buffer of 0.5 hours per flight leg.

---

### Phase 2 — Search & Client Experience

**Antigravity Prompts Used:**
> "Build a luxury dark navy (`#0A1128`) and metallic gold (`#D4AF37`) React frontend with Vite and Tailwind CSS. Implement airport autocomplete search supporting IATA and ICAO codes, reactive aircraft cards with filter controls, and an interactive Leaflet flight path map with geodesic arc polyline."

**Bugs & Fixes:**
- **Bug:** Default Leaflet CSS markers fail to load bundle image assets in modern Vite build pipelines due to Webpack path assumptions.
- **Fix:** Implemented custom HTML `L.divIcon()` with gold glowing badges, IATA code labels, and embedded SVG icons, removing all external PNG marker dependencies.
- **Bug:** CARTO basemap tile server (`basemaps.cartocdn.com`) rendered diagonal "API KEY REQUIRED" watermarks across dark map tiles.
- **Fix:** Switched to Esri World Dark Gray Canvas (`server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base`), which provides clean, high-performance dark aviation tiles with zero API keys and no watermarks.
- **Bug:** Initial map flight metrics banner displayed "0 NM / 0h 0m" before the user clicked "Get Quotes".
- **Fix:** Added immediate client-side spherical Haversine computation inside `FlightRouteMap.jsx` so default/selected route distances (e.g. 949.1 NM) display instantly.
- **Bug:** Standard straight polyline between intercontinental endpoints cut flat across the map projection instead of following spherical flight curves.
- **Fix:** Created `interpolateGreatCircle()` spherical interpolation utility generating 50 intermediate arc points using Slerp (Spherical Linear Interpolation) formula.

**Test Results:**
- Production build `npm.cmd run build` transformed 2,201 modules in `2.30s` with zero errors.
- Autocomplete search resolves within < 20ms over indexed SQLite airport records.

**Viva Explanation Notes:**
- *Why Leaflet over Google Maps?* Leaflet with CartoDB Dark Matter tiles provides zero-dependency, open-source mapping with no billable API keys or rate limits, tailored to the navy/gold aesthetic.

---

### Phase 3 — Roles, Dashboards & Approvals

**Antigravity Prompts Used:**
> "Implement JWT authentication and 3-role dashboards: Client (itineraries, quote review, acceptance), Operator (fleet management, add aircraft, post empty legs), and Broker/Admin (commission margin adjustments, quote generation, and booking status transitions: Pending -> Quoted -> Confirmed -> Completed)."

**Bugs & Fixes:**
- **Bug:** Client user viewing charter requests should not see competitor clients' sensitive trip notes or unapproved internal operator notes.
- **Fix:** Enforced role filtering at the SQL level in `GET /api/charter-requests`: client role automatically filters `WHERE r.client_id = ?`, whereas broker/admin users have supervisory access.
- **Bug:** Token expiration during viva demo presentation could disrupt testing.
- **Fix:** Added a 1-click Quick Role Switcher in the navigation bar enabling immediate toggling between Alexandre Mercer (Client), Elena Rostova (Operator), and Marcus Sterling (Broker).

**Test Results:**
- Status transition workflow verified end-to-end:
  1. Client creates charter request -> Status: **Pending**.
  2. Broker reviews, adjusts margin to 12%, approves quote -> Status: **Quoted**.
  3. Client accepts quote -> Status: **Confirmed**.
  4. Operator/Broker completes mission -> Status: **Completed**.

---

### Phase 4 — Marketplace, PDF & Release

**Antigravity Prompts Used:**
> "Build Empty-Leg Deals Marketplace with discount percentage badges and instant reservation. Implement fuel-stop technical routing when mission distance exceeds aircraft safe range. Generate downloadable executive PDF charter quotations using ReportLab with itemized pricing, specs, and broker authorization watermark."

**Bugs & Fixes:**
- **Bug:** Ultra long-range routes (e.g. New York to London, 3,012 NM) exceeded light jet fuel capacity (Phenom 300E range: 2,010 NM).
- **Fix:** Implemented `find_fuel_stops()` algorithm. If `route_distance > aircraft.range * 0.90`, the algorithm identifies optimal intermediate transatlantic/transpacific refueling hubs (e.g. Shannon EINN, Gander CYQX, Keflavik BIKF) minimizing detour mileage and factoring extra landing fees ($1,100) and turnaround time (+45 mins).
- **Bug:** ReportLab binary stream header in FastAPI required exact headers for browser auto-download.
- **Fix:** Returned `fastapi.Response` with `media_type="application/pdf"` and `Content-Disposition="attachment; filename=..."`.

**Test Results:**
- Live verification executed via Python urllib tests:
  - `GET /api/quotes/1/pdf` generated valid 5,081-byte PDF starting with `%PDF-1.4`.
  - Empty-leg booking immediately updates status to `booked` and reflects on client voucher.

---

## 4. Key Viva Questions & Model Answers

### Q1: How does the Haversine formula work and why is it preferred here?
**Answer:** The Haversine formula computes the shortest great-circle distance between two geographic coordinates on a sphere:
$$a = \sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta\lambda}{2}\right)$$
$$c = 2 \cdot \text{atan2}(\sqrt{a}, \sqrt{1-a})$$
$$d = R \cdot c$$
where $\phi$ is latitude, $\lambda$ is longitude in radians, and $R = 3440.065\text{ NM}$. It avoids numerical instability for small distances compared to the Law of Cosines.

### Q2: How does the platform handle flights that exceed an aircraft's range?
**Answer:** The backend uses an automated fuel-stop routing engine (`find_fuel_stops`). If the direct distance exceeds 90% of certified aircraft range (accounting for required FAA fuel reserves), the system evaluates candidate technical stop airports (such as Shannon EINN, Gander CYQX, or Anchorage PANC). It selects the intermediate hub that minimizes detour mileage, recalculates total flight time with a 45-minute ground turnaround allowance, and adds appropriate landing/FBO handling surcharges.

### Q3: What is an Empty Leg and how does the marketplace monetize it?
**Answer:** In private aviation, up to 30% of all flights are empty repositioning legs—e.g., when an aircraft must fly empty from its home base to pick up a high-net-worth client or return after drop-off. Our Empty-Leg Deals Marketplace allows operators to publish these legs at 50% to 75% discounts, converting an otherwise 100% loss into profitable yield while offering clients accessible private aviation.

### Q4: How is data integrity maintained in the booking pipeline?
**Answer:** The platform implements a deterministic state machine: `pending ➔ quoted ➔ confirmed ➔ completed` (with `cancelled` fallback). SQLite foreign key constraints (`PRAGMA foreign_keys = ON;`) ensure that quotes reference valid aircraft and users, and status updates trigger atomic updates across requests and quotes.
