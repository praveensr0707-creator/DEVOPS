# AI-Based Smart EV Charging Station Finder, Demand Prediction and Emergency Assistance System

[![Python](https://img.shields.io/badge/Python-3.14-blue.svg)](https://python.org)
[![Flask](https://img.shields.io/badge/Flask-3.1-black.svg)](https://flask.palletsprojects.com/)
[![React](https://img.shields.io/badge/React-18-61dafb.svg)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5.4-purple.svg)](https://vitejs.dev)
[![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-1.9-orange.svg)](https://scikit-learn.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38bdf8.svg)](https://tailwindcss.com)

A full-stack, software-only college engineering project designed to eliminate EV range anxiety and optimize charging network utilization using machine learning, real-time spatial reachability analysis, and conflict-free slot reservations.

---

## ?? Key Features

### 1. Smart EV Charging Station Finder
- **Interactive OpenStreetMap Visualization**: Color-coded map markers indicating standard (<50 kW), fast (50-100 kW), and ultra-fast (120+ kW) stations.
- **Multi-Filter Engine**: Filter by metro city (Bengaluru, Delhi NCR, Mumbai, Pune, Hyderabad, Chennai), connector type (CCS2, Type 2, GB/T, CHAdeMO), and charging speed.
- **Alternative Station Recommender**: Automatic suggestions for nearby alternative stations if a target station is congested or at low availability.
- **Full Transparency**: Demonstration records with simulated real-time connector occupancy.

### 2. AI Charging Demand Prediction
- **Machine Learning Algorithm**: Trained **Random Forest Regression** (`RandomForestRegressor`) utilizing 64,800 historical charging session records.
- **Features Analyzed**: Station port capacity, hour of day, day of week, month, weekend flag, holiday flag, POI density index, and ambient temperature.
- **Validated Metrics**:
  - **R? Score**: `0.9210`
  - **Mean Absolute Error (MAE)**: `0.4800` concurrent sessions
  - **Root Mean Squared Error (RMSE)**: `0.6203` concurrent sessions
- **Demand Classification**:
  - **Low Demand** (< 35% utilization): Green - Immediate charging available.
  - **Medium Demand** (35% - 75% utilization): Amber - Normal turnover.
  - **High Demand** (> 75% utilization): Red - Peak congestion alert.
- **24-Hour Diurnal Curve**: Rendered using Recharts with peak and optimal charging hour indicators.
- **Interactive Simulator**: On-the-fly parameter tuner for students and evaluators.

### 3. Low-Battery Emergency Assistance
- **Range Reachability Calculation**: Evaluates vehicle remaining battery %, nominal range, and automatically enforces a **15% safe reserve margin** (`Effective Range = Nominal ? 0.85`).
- **Road Distance Routing**: OSRM routing engine with fallback to road-winding adjusted Haversine calculation.
- **Station Ranking**: Ranked by a composite priority score (proximity, charging speed, and open plug count).
- **Critical Out-of-Range Warning**: High-priority alert banner when no station is within safe reach.
- **Roadside Assistance Hotlines**: 24/7 EV flatbed towing, NHAI breakdown helpline (1033), and national emergency (112).
- **Power-Saving Guidance**: Actionable tips (Eco mode, AC shutoff, regenerative braking level 3).

### 4. Conflict-Free Slot Booking
- **Anti-Overlap Algorithm**: Queries the SQLite database for overlapping time intervals `[start_time, end_time)` on the chosen connector type.
- **Double-Booking Prevention**: Automatically rejects requests (HTTP 409 Conflict) when connector capacity is reached and recommends alternative time slots.
- **Digital Pass**: Reservation reference code (`EVB-XXXXXX`) with digital QR token and one-click cancellation to release slots.

### 5. Charging Cost & Duration Estimator
- **Preset EV Models**: Tata Nexon EV Max, MG ZS EV, Mahindra XUV400, Hyundai Ioniq 5, BYD Atto 3, Tesla Model 3.
- **Thermal Loss Accounting**: Configurable efficiency factor (default 90% accounting for 10% AC/DC conversion loss).
- **Duration Model**: Charging time calculation with constant-voltage taper penalty above 80% SOC.
- **Petrol Comparison**: Net fuel cost savings calculation against an equivalent petrol passenger car.

### 6. User Authentication & Role-Based Access
- **Password Security**: PBKDF2-SHA256 password hashing via Werkzeug.
- **Session Management**: JSON Web Tokens (JWT) with 24-hour expiration.
- **Roles**: Standard EV Driver (`user`) and Administrator (`admin`).

### 7. Administrative Portal
- **Station CRUD**: Add, edit, or delete charging stations with immediate database persistence.
- **Audit Log**: Review all user reservations across the network with administrative cancellation override.
- **One-Click Model Retrain**: Retrains the Random Forest Regressor and live-reloads metrics without server restart.
- **Demo Data Reset**: Reset stations and sample reservations to initial baseline.

---

## ??? Technology Stack

| Component | Technology |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide Icons |
| **Interactive Maps** | Leaflet 1.9, OpenStreetMap |
| **Data Visualizations** | Recharts (AreaChart, ReferenceLine) |
| **Backend** | Python 3.14, Flask 3.1, Flask-CORS |
| **Database** | SQLite3 (Parameterized queries, foreign keys, indexes) |
| **Machine Learning** | Scikit-Learn (Random Forest Regression), Pandas, NumPy, Joblib |
| **Authentication** | PyJWT, Werkzeug Security (PBKDF2) |
| **Testing** | Pytest (13 automated test suites) |

---

## ?? Project Directory Structure

```
d:\EV_Charging_Project??? backend?   ??? app.py                     # Flask entry point & API blueprint registry
?   ??? config.py                  # Environment config & constants
?   ??? database.py                # SQLite schema DDL, indexes, connection context
?   ??? auth.py                    # JWT token generation, verification & decorators
?   ??? seed_data.py               # Seeds 24+ charging stations & default users
?   ??? routes?   ?   ??? auth_routes.py         # Login, register, profile
?   ?   ??? station_routes.py      # Station search, filters, geo-queries, alternatives
?   ?   ??? prediction_routes.py   # Demand prediction, metrics, 24h curve, simulator
?   ?   ??? emergency_routes.py    # Range reachability & roadside rescue ranking
?   ?   ??? booking_routes.py      # Conflict-free slot booking & cancellations
?   ?   ??? cost_routes.py         # Energy math, loss calculation, petrol savings
?   ?   ??? admin_routes.py        # Station CRUD, booking audit, retrain trigger
?   ??? ml?   ?   ??? generate_dataset.py    # Synthesizes 64,800 historical charging records
?   ?   ??? train_model.py         # Random Forest training, evaluation & serialization
?   ?   ??? model_service.py       # Inference engine & 24h curve generator
?   ??? data?   ?   ??? charging_sessions.csv  # Generated historical session dataset
?   ??? models?   ?   ??? demand_rf_model.joblib # Serialized model binary
?   ?   ??? model_metadata.json    # Model evaluation metrics & feature importances
?   ??? tests?       ??? conftest.py            # Isolated SQLite test fixture & tokens
?       ??? test_auth.py           # Registration, password hashing, JWT checks
?       ??? test_booking.py        # Slot collision & conflict rejection tests
?       ??? test_emergency.py      # Reachability & safety margin tests
?       ??? test_ml_model.py       # Prediction validity & cost calculation tests
??? frontend?   ??? index.html                 # Leaflet CSS, fonts & root mount
?   ??? package.json               # React, Vite, Tailwind, Recharts dependencies
?   ??? vite.config.js             # Vite config with backend /api proxy
?   ??? tailwind.config.js         # Tailwind theme & color extensions
?   ??? src?   ?   ??? main.jsx               # React DOM entry
?   ?   ??? App.jsx                # Navigation, state management & modal routing
?   ?   ??? context?   ?   ?   ??? AuthContext.jsx    # Auth state & token storage
?   ?   ??? services?   ?   ?   ??? api.js             # Centralized fetch API wrapper
?   ?   ??? components?   ?   ?   ??? Navbar.jsx         # Responsive top navigation & auth controls
?   ?   ?   ??? Sidebar.jsx        # Desktop dashboard sidebar
?   ?   ?   ??? MapView.jsx        # Leaflet interactive map with custom pins
?   ?   ?   ??? StationCard.jsx    # Station detail card with port availability
?   ?   ?   ??? BookingModal.jsx   # Slot booking dialog with conflict feedback
?   ?   ?   ??? AuthModal.jsx      # Login & register tabbed form
?   ?   ?   ??? Toast.jsx          # Notification toast banner
?   ?   ??? pages?   ?       ??? LandingPage.jsx    # Project showcase hero & feature cards
?   ?       ??? Dashboard.jsx      # Metrics overview & quick shortcuts
?   ?       ??? StationFinder.jsx  # Map + filter toolbar + alternatives
?   ?       ??? DemandPredictor.jsx# 24h diurnal curve & parameter simulator
?   ?       ??? EmergencyAssist.jsx# Battery range reachability & SOS contacts
?   ?       ??? CostEstimator.jsx  # EV model presets & fuel comparison
?   ?       ??? MyBookings.jsx     # Active passes with QR tokens & cancellations
?   ?       ??? AdminDashboard.jsx # Station CRUD & model retrain control
??? requirements.txt               # Backend Python requirements
??? .env.example                   # Environment variable template
??? README.md                      # This comprehensive documentation
```

---

## ?? Execution & Setup Instructions

### 1. Prerequisites
- **Python 3.10+** (tested with Python 3.14)
- **Node.js 18+** & **npm** (portable Node.js LTS included in AppData)

### 2. Backend Setup
1. Open PowerShell / Terminal in the project root:
   ```powershell
   cd d:\EV_Charging_Project
   ```
2. Install Python dependencies:
   ```powershell
   python -m pip install -r requirements.txt
   ```
3. Initialize the database and seed demonstration stations:
   ```powershell
   python -m backend.seed_data
   ```
4. (Optional) Re-generate training data and train the ML model:
   ```powershell
   python -m backend.ml.generate_dataset
   python -m backend.ml.train_model
   ```
5. Run the Flask backend server:
   ```powershell
   python backend\app.py
   ```
   *The backend will be live at `http://127.0.0.1:5000`.*

### 3. Frontend Setup
1. In a second terminal, navigate to the frontend directory:
   ```powershell
   cd d:\EV_Charging_Project\frontend
   ```
2. Install dependencies (if not already installed):
   ```powershell
   npm install
   ```
3. Start the Vite development server:
   ```powershell
   npm run dev
   ```
   *The frontend will be live at `http://localhost:5173`.*

> [!NOTE]
> **Single-Server Production Mode**: The Flask backend is configured to serve the compiled frontend directly. When built (`npm run build`), navigating to `http://127.0.0.1:5000/` serves the full application without needing Vite running separately!

---

## ?? Automated Testing

Execute the test suite containing 13 automated tests across authentication, slot conflicts, emergency reachability, and machine learning:

```powershell
python -m pytest backend	ests -v
```

**Test Coverage**:
- `test_auth.py`: Registration, duplicate email rejection, password hashing verification, JWT token expiration & protected route access.
- `test_booking.py`: Slot reservation creation, overlap detection rejecting saturated slots (HTTP 409), user reservation queries, cancellation releasing slots.
- `test_emergency.py`: Effective range buffer calculation, distance sorting, critical SOS alert when out of range, roadside assistance phone directory.
- `test_ml_model.py`: R? score threshold validation (> 0.80), station hourly predictions, 24h diurnal curve generation, cost estimator loss math.

---

## ?? Pre-Configured Demonstration Accounts

| Role | Email | Password | Access Level |
|---|---|---|---|
| **System Admin** | `admin@evcharge.org` | `Admin@12345` | Full station CRUD, all bookings audit, tariff updates, model retrain |
| **EV Driver** | `driver@evcharge.org` | `User@12345` | Find stations, reserve slots, view passes, cost calculations |

*You can also click the quick demo buttons on the Sign In modal to autofill either account instantly.*

---

## ?? Academic Disclaimers & Known Limitations
1. **Software Simulation**: This project is entirely software-based. Station availability and connector states are simulated through mathematical heuristics and database records.
2. **Emergency Rescue**: The Emergency Assistance module provides realistic reachability analysis and verified roadside assistance contact numbers; it does not dispatch physical emergency vehicles.
3. **OpenStreetMap / OSRM**: Map tiles and driving routes require internet access to fetch from OpenStreetMap and the public OSRM router. If offline, the system automatically falls back to road-winding adjusted Haversine spherical distance calculations.
