import unittest
import uuid
import tempfile
from pathlib import Path
from unittest.mock import patch
from fastapi import HTTPException
from main import send_registration_otp, register, SendOtpRequest, RegisterRequest
from email_service import send_otp_email
from pricing import (
    haversine_distance_nm,
    estimate_flight_time_hours,
    calculate_quote_pricing,
    find_fuel_stops,
    estimate_co2_metrics
)
from database import DatabaseCursor, POSTGRES_SCHEMA, get_db, init_db
import database
from seed_data import seed_database_if_empty
from pdf_generator import generate_charter_quote_pdf
from auth import hash_password, verify_password, create_access_token, decode_access_token

class TestPrivateJetBrokerageCore(unittest.TestCase):

    def setUp(self):
        init_db()

    def test_postgres_adapter_translates_placeholders(self):
        class FakeCursor:
            query = None
            params = None

            def execute(self, query, params):
                self.query = query
                self.params = params

        cursor = FakeCursor()
        DatabaseCursor(cursor, postgres=True).execute(
            "SELECT * FROM airports WHERE airport_id = ? AND city LIKE ?",
            (7, "%London%"),
        )
        self.assertEqual(
            cursor.query,
            "SELECT * FROM airports WHERE airport_id = %s AND city LIKE %s",
        )
        self.assertEqual(cursor.params, (7, "%London%"))
        self.assertIn("SERIAL PRIMARY KEY", POSTGRES_SCHEMA)
        self.assertNotIn("AUTOINCREMENT", POSTGRES_SCHEMA)

    def test_production_requires_persistent_database_url(self):
        with patch.dict("os.environ", {"SOVEREIGN_ENV": "production", "DATABASE_URL": ""}):
            with self.assertRaisesRegex(RuntimeError, "DATABASE_URL must be set"):
                get_db()

    def test_empty_database_is_seeded_once(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            with patch.object(database, "DB_FILE", Path(temp_dir) / "charter.db"):
                seed_database_if_empty()
                conn = get_db()
                airport_count = conn.execute("SELECT COUNT(*) AS count FROM airports").fetchone()["count"]
                user_count = conn.execute("SELECT COUNT(*) AS count FROM users").fetchone()["count"]
                conn.close()
                seed_database_if_empty()
                conn = get_db()
                self.assertEqual(conn.execute("SELECT COUNT(*) AS count FROM airports").fetchone()["count"], airport_count)
                self.assertEqual(conn.execute("SELECT COUNT(*) AS count FROM users").fetchone()["count"], user_count)
                conn.close()
                self.assertGreater(airport_count, 30)

    def test_haversine_distance_known_routes(self):
        # Route 1: Teterboro (40.8501, -74.0608) to Miami Opa-Locka (25.9070, -80.2784)
        dist_teb_opf = haversine_distance_nm(40.8501, -74.0608, 25.9070, -80.2784)
        # Great circle distance is ~940-955 NM
        self.assertGreater(dist_teb_opf, 930)
        self.assertLess(dist_teb_opf, 960)

        # Route 2: London Luton (51.8747, -0.3683) to Nice (43.6653, 7.2150)
        dist_ltn_nce = haversine_distance_nm(51.8747, -0.3683, 43.6653, 7.2150)
        # Great circle distance is ~550-575 NM
        self.assertGreater(dist_ltn_nce, 540)
        self.assertLess(dist_ltn_nce, 580)

        # Route 3: Identical points should be 0.0 NM
        self.assertEqual(haversine_distance_nm(40.0, -74.0, 40.0, -74.0), 0.0)

    def test_flight_time_estimation(self):
        # 1000 NM at 500 knots speed + 0.5 hr buffer = 2.0 + 0.5 = 2.5 hours
        flight_time = estimate_flight_time_hours(1000.0, 500, takeoff_landing_buffer_hours=0.5)
        self.assertEqual(flight_time, 2.5)

        # Short hop: 200 NM at 400 kts = 0.5 hr flight + 0.5 hr buffer = 1.0 hr
        short_hop = estimate_flight_time_hours(200.0, 400, takeoff_landing_buffer_hours=0.5)
        self.assertEqual(short_hop, 1.0)

    def test_quote_pricing_and_commission(self):
        # 2.5 hours at $5,000/hr = $12,500 flight cost
        # Base price = 12,500 + 1250 (landing) + 450 (crew) = $14,200
        # Commission at 12% = 14,200 * 0.12 = $1,704
        # Total price = 14,200 + 1,704 = $15,904
        pricing = calculate_quote_pricing(
            distance_nm=1000.0,
            flight_time_hours=2.5,
            hourly_rate=5000.0,
            commission_rate=0.12,
            num_fuel_stops=0
        )
        self.assertEqual(pricing["flight_cost"], 12500.0)
        self.assertEqual(pricing["base_price"], 14200.0)
        self.assertEqual(pricing["commission_amount"], 1704.0)
        self.assertEqual(pricing["total_price"], 15904.0)

    def test_fuel_stop_detection(self):
        # Origin: New York Teterboro, Destination: London Luton
        # Distance ~3012 NM.
        # Phenom 300E range is 2010 NM (safe range 1809 NM) -> requires fuel stop (e.g. Gander CYQX or Shannon EINN)
        origin = {"airport_id": 1, "icao_code": "KTEB", "name": "Teterboro", "latitude": 40.8501, "longitude": -74.0608}
        dest = {"airport_id": 13, "icao_code": "EGGW", "name": "London Luton", "latitude": 51.8747, "longitude": -0.3683}
        candidates = [
            {"airport_id": 31, "icao_code": "EINN", "name": "Shannon Tech Stop", "latitude": 52.7019, "longitude": -8.9248},
            {"airport_id": 32, "icao_code": "CYQX", "name": "Gander Tech Stop", "latitude": 48.9369, "longitude": -54.5681},
            {"airport_id": 33, "icao_code": "BIKF", "name": "Keflavik", "latitude": 63.9850, "longitude": -22.6056}
        ]

        # Gulfstream G650ER range is 7500 NM -> should NOT require fuel stop
        no_stops = find_fuel_stops(origin, dest, 7500, candidates)
        self.assertEqual(len(no_stops), 0)

        # Aircraft with 3200 NM range (Challenger 350, safe range 2880 NM) -> 3012 NM direct exceeds safe range -> needs 1 stop
        stops = find_fuel_stops(origin, dest, 3200, candidates)
        self.assertEqual(len(stops), 1)
        self.assertIn(stops[0]["icao_code"], ["CYQX", "EINN", "BIKF"])

    def test_pdf_quote_generation(self):
        sample_quote = {
            "quote_id": 99,
            "client_name": "Alexander Vance",
            "departure_at": "2026-12-01 10:00",
            "passenger_count": 6,
            "distance_nm": 946.0,
            "flight_time_hours": 2.65,
            "base_price": 15215.0,
            "commission_amount": 1825.80,
            "commission_rate": 0.12,
            "total_price": 17040.80,
            "status": "approved",
            "approved_at": "2026-11-25 12:00:00",
            "origin": {"name": "Teterboro", "city": "New York", "country": "USA", "iata_code": "TEB", "icao_code": "KTEB"},
            "destination": {"name": "Miami Opa-Locka", "city": "Miami", "country": "USA", "iata_code": "OPF", "icao_code": "KOPF"},
            "aircraft": {
                "model": "Citation XLS+",
                "category": "Midsize Jet",
                "tail_number": "N560XL",
                "seats": 8,
                "range_nm": 2100,
                "speed_knots": 441,
                "hourly_rate": 5100.0,
                "amenities": "Wi-Fi, Lavatory, Leather"
            },
            "fuel_stops": []
        }
        pdf_bytes = generate_charter_quote_pdf(sample_quote)
        self.assertGreater(len(pdf_bytes), 1000)
        self.assertTrue(pdf_bytes.startswith(b"%PDF"))

    def test_auth_token_and_hashing(self):
        raw_pwd = "SuperSecretJetPassword#1"
        hashed = hash_password(raw_pwd)
        self.assertTrue(verify_password(raw_pwd, hashed))
        self.assertFalse(verify_password("wrongPassword", hashed))

        payload = {"user_id": 42, "role": "operator", "email": "test@apex.com"}
        token = create_access_token(payload)
        decoded = decode_access_token(token)
        self.assertIsNotNone(decoded)
        self.assertEqual(decoded["user_id"], 42)
        self.assertEqual(decoded["role"], "operator")

    def test_round_trip_and_co2_metrics(self):
        rt = calculate_quote_pricing(1000.0, 2.5, 5000.0, 0.12, num_fuel_stops=0, round_trip=True)
        self.assertEqual(rt["flight_time_hours"], 5.0)
        self.assertEqual(rt["flight_cost"], 25000.0)
        self.assertEqual(rt["landing_handling_fee"], 2500.0)
        self.assertEqual(rt["crew_allowance"], 1100.0)

        co2 = estimate_co2_metrics(5.0, "Midsize Jet")
        self.assertGreater(co2["fuel_gallons"], 0)
        self.assertGreater(co2["co2_tonnes"], 0)
        self.assertGreater(co2["offset_cost_usd"], 0)

    def test_two_stop_fuel_routing(self):
        # Mumbai to New York (~6775 NM) on a 3400 NM jet (safe range 3060 NM) needs 2 stops (Dubai -> London/Shannon)
        origin = {"airport_id": 28, "icao_code": "VABB", "name": "Mumbai", "latitude": 19.0896, "longitude": 72.8656}
        dest = {"airport_id": 1, "icao_code": "KTEB", "name": "Teterboro", "latitude": 40.8501, "longitude": -74.0608}
        candidates = [
            {"airport_id": 22, "icao_code": "OMDB", "name": "Dubai", "latitude": 25.2532, "longitude": 55.3657},
            {"airport_id": 13, "icao_code": "EGGW", "name": "London Luton", "latitude": 51.8747, "longitude": -0.3683},
            {"airport_id": 31, "icao_code": "EINN", "name": "Shannon", "latitude": 52.7019, "longitude": -8.9248},
            {"airport_id": 32, "icao_code": "CYQX", "name": "Gander", "latitude": 48.9369, "longitude": -54.5681},
        ]
        stops = find_fuel_stops(origin, dest, 3400, candidates)
        self.assertEqual(len(stops), 2)

    def test_email_otp_registration_flow(self):
        test_email = f"otp_test_{uuid.uuid4().hex[:8]}@example.com"

        # 1. Request OTP (runs in local dev fallback when SMTP_USER is unset)
        with (
            patch("main.send_otp_email", return_value={
                "sent": False,
                "delivery_mode": "dev_fallback",
                "dev_otp": "123456",
                "message": "SMTP not configured. Verification code generated in local dev mode.",
            }),
            patch("main.secrets.randbelow", return_value=23456),
        ):
            otp_data = send_registration_otp(SendOtpRequest(
                email=test_email,
                full_name="Test Aviator"
            ))
        self.assertEqual(otp_data["delivery_mode"], "dev_fallback")
        valid_otp = "123456"
        self.assertEqual(len(valid_otp), 6)

        # 2. Wrong OTP should fail with HTTPException(400)
        wrong_otp = "000000" if valid_otp != "000000" else "111111"
        with self.assertRaises(HTTPException) as ctx:
            register(RegisterRequest(
                full_name="Test Aviator",
                email=test_email,
                password="StrongPassword123!",
                otp_code=wrong_otp,
                role="client"
            ))
        self.assertEqual(ctx.exception.status_code, 400)

        # 3. Valid OTP registers the user and returns a JWT
        good_reg = register(RegisterRequest(
            full_name="Test Aviator",
            email=test_email,
            password="StrongPassword123!",
            otp_code=valid_otp,
            role="client"
        ))
        self.assertIn("token_type", good_reg)
        self.assertEqual(good_reg["user"]["email"], test_email)

        # Clean up test user and OTP rows from charter.db
        conn = get_db()
        conn.execute("DELETE FROM users WHERE email = ?", (test_email,))
        conn.execute("DELETE FROM email_otps WHERE email = ?", (test_email,))
        conn.commit()
        conn.close()

    def test_production_otp_fails_closed_without_smtp(self):
        with patch.dict("os.environ", {
            "SOVEREIGN_ENV": "production",
            "SMTP_USER": "",
            "SMTP_PASS": "",
        }), patch("builtins.print") as print_mock:
            with self.assertRaises(RuntimeError):
                send_otp_email("test@example.com", "123456")
        print_mock.assert_not_called()

if __name__ == "__main__":
    unittest.main()
