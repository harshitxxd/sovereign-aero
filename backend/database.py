import sqlite3
import os
from pathlib import Path

DB_FILE = Path(__file__).resolve().parent / "charter.db"

def get_db():
    conn = sqlite3.connect(str(DB_FILE))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()

    cursor.executescript("""
    CREATE TABLE IF NOT EXISTS users (
        user_id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('client', 'operator', 'broker')),
        status TEXT DEFAULT 'active',
        company_name TEXT,
        phone TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS airports (
        airport_id INTEGER PRIMARY KEY AUTOINCREMENT,
        iata_code TEXT,
        icao_code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        city TEXT NOT NULL,
        country TEXT NOT NULL,
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        elevation_ft INTEGER DEFAULT 0,
        runway_length_ft INTEGER DEFAULT 7500,
        is_major_fbo INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS aircraft (
        aircraft_id INTEGER PRIMARY KEY AUTOINCREMENT,
        operator_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
        tail_number TEXT UNIQUE,
        model TEXT NOT NULL,
        category TEXT NOT NULL,
        seats INTEGER NOT NULL,
        range_nm INTEGER NOT NULL,
        speed_knots INTEGER NOT NULL,
        hourly_rate REAL NOT NULL,
        home_base_airport_id INTEGER REFERENCES airports(airport_id) ON DELETE SET NULL,
        availability_status TEXT DEFAULT 'available',
        baggage_capacity_cuft INTEGER DEFAULT 80,
        amenities TEXT DEFAULT 'High-speed Wi-Fi, Full Enclosed Lavatory, Club Leather Seating, Gourmet Refreshment Bar',
        image_url TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS charter_requests (
        request_id INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
        origin_airport_id INTEGER REFERENCES airports(airport_id) ON DELETE RESTRICT,
        destination_airport_id INTEGER REFERENCES airports(airport_id) ON DELETE RESTRICT,
        departure_at TEXT NOT NULL,
        return_at TEXT,
        passenger_count INTEGER NOT NULL,
        preferred_category TEXT,
        status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'quoted', 'confirmed', 'completed', 'cancelled')),
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS quotes (
        quote_id INTEGER PRIMARY KEY AUTOINCREMENT,
        request_id INTEGER REFERENCES charter_requests(request_id) ON DELETE CASCADE,
        aircraft_id INTEGER REFERENCES aircraft(aircraft_id) ON DELETE RESTRICT,
        broker_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
        distance_nm REAL NOT NULL,
        flight_time_hours REAL NOT NULL,
        base_price REAL NOT NULL,
        commission_amount REAL NOT NULL,
        commission_rate REAL DEFAULT 0.12,
        total_price REAL NOT NULL,
        fuel_stops TEXT DEFAULT '[]',
        status TEXT DEFAULT 'draft' CHECK(status IN ('draft', 'approved', 'accepted', 'rejected')),
        approved_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS empty_legs (
        empty_leg_id INTEGER PRIMARY KEY AUTOINCREMENT,
        operator_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
        aircraft_id INTEGER REFERENCES aircraft(aircraft_id) ON DELETE RESTRICT,
        origin_airport_id INTEGER REFERENCES airports(airport_id) ON DELETE RESTRICT,
        destination_airport_id INTEGER REFERENCES airports(airport_id) ON DELETE RESTRICT,
        departure_window TEXT NOT NULL,
        available_seats INTEGER NOT NULL,
        regular_price REAL NOT NULL,
        discount_price REAL NOT NULL,
        status TEXT DEFAULT 'available' CHECK(status IN ('available', 'booked', 'expired')),
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS email_otps (
        otp_id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL,
        otp_hash TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        attempts INTEGER DEFAULT 0,
        used INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_airports_iata ON airports(iata_code);
    CREATE INDEX IF NOT EXISTS idx_airports_icao ON airports(icao_code);
    CREATE INDEX IF NOT EXISTS idx_airports_city ON airports(city);
    CREATE INDEX IF NOT EXISTS idx_aircraft_category ON aircraft(category);
    CREATE INDEX IF NOT EXISTS idx_requests_client ON charter_requests(client_id);
    CREATE INDEX IF NOT EXISTS idx_quotes_request ON quotes(request_id);
    CREATE INDEX IF NOT EXISTS idx_empty_legs_status ON empty_legs(status);
    CREATE INDEX IF NOT EXISTS idx_email_otps_email ON email_otps(email);
    """);

    conn.commit()
    conn.close()

if __name__ == "__main__":
    init_db()
    print("Database initialized successfully.")
