import json
import os
import secrets
from datetime import datetime
from database import get_db, init_db, reset_postgres_sequences, uses_postgres
from auth import hash_password

def seed_database():
    init_db()
    conn = get_db()
    cursor = conn.cursor()

    # Clear existing data for a clean fresh seed
    cursor.execute("DELETE FROM quotes;")
    cursor.execute("DELETE FROM charter_requests;")
    cursor.execute("DELETE FROM empty_legs;")
    cursor.execute("DELETE FROM aircraft;")
    cursor.execute("DELETE FROM airports;")
    cursor.execute("DELETE FROM users;")

    # 1. Users
    users = [
        # Client
        (
            1, "Alexandre Mercer", "client@apexjets.com",
            hash_password("client123"), "client", "active",
            "Apex Global Family Office", "+1 (212) 555-0199"
        ),
        # Operator
        (
            2, "Elena Rostova", "operator@skylinefleet.com",
            hash_password("operator123"), "operator", "active",
            "Skyline Executive Aviation Ltd", "+1 (305) 555-8822"
        ),
        # Broker / Admin
        (
            3, "Marcus Sterling", "broker@sovereigncharter.com",
            hash_password("broker123"), "broker", "active",
            "Sovereign International Air Brokerage", "+1 (415) 555-7733"
        ),
        # Second Client
        (
            4, "Sophia Rothschild", "sophia@mayfairholdings.co.uk",
            hash_password("client123"), "client", "active",
            "Mayfair Private Capital", "+44 20 7946 0912"
        ),
        # Second Operator
        (
            5, "Dieter Weber", "weber@alpinejets.ch",
            hash_password("operator123"), "operator", "active",
            "Alpine Air Charter AG", "+41 22 799 4400"
        )
    ]
    if os.getenv("SOVEREIGN_ENV", "development").lower() == "production":
        initial_broker_password = os.getenv("SOVEREIGN_INITIAL_BROKER_PASSWORD", "")
        if len(initial_broker_password) < 16:
            conn.close()
            raise RuntimeError(
                "Set SOVEREIGN_INITIAL_BROKER_PASSWORD to a unique password of at least 16 characters before first production startup."
            )
        users = [
            (
                *user[:3],
                hash_password(
                    initial_broker_password if user[4] == "broker" else secrets.token_urlsafe(32)
                ),
                *user[4:],
            )
            for user in users
        ]
    cursor.executemany("""
    INSERT INTO users (user_id, full_name, email, password_hash, role, status, company_name, phone)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, users)

    # 2. Airports (Top global private aviation, general aviation hubs, and technical fuel stop points)
    airports = [
        # North America Executive & Major Hubs
        (1, "TEB", "KTEB", "Teterboro Airport", "Teterboro / New York", "United States", 40.8501, -74.0608, 9, 7000, 1),
        (2, "VNY", "KVNY", "Van Nuys Airport", "Los Angeles", "United States", 34.2098, -118.4899, 802, 8001, 1),
        (3, "OPF", "KOPF", "Miami-Opa Locka Executive Airport", "Miami", "United States", 25.9070, -80.2784, 9, 8002, 1),
        (4, "ASE", "KASE", "Aspen-Pitkin County Airport", "Aspen", "United States", 39.2232, -106.8688, 7820, 7006, 1),
        (5, "PBI", "KPBI", "Palm Beach International Airport", "West Palm Beach", "United States", 26.6832, -80.0956, 19, 10001, 1),
        (6, "LAS", "KLAS", "Harry Reid International Airport", "Las Vegas", "United States", 36.0840, -115.1537, 2181, 14512, 1),
        (7, "SFO", "KSFO", "San Francisco International Airport", "San Francisco", "United States", 37.6188, -122.3754, 13, 11870, 1),
        (8, "MDW", "KMDW", "Chicago Midway International Airport", "Chicago", "United States", 41.7868, -87.7522, 620, 6522, 1),
        (9, "JFK", "KJFK", "John F. Kennedy International Airport", "New York", "United States", 40.6398, -73.7789, 13, 14511, 1),
        (10, "MCO", "KMCO", "Orlando International Airport", "Orlando", "United States", 28.4294, -81.3090, 96, 12005, 1),
        (11, "DAL", "KDAL", "Dallas Love Field", "Dallas", "United States", 32.8471, -96.8518, 487, 8800, 1),
        (12, "APA", "KAPA", "Centennial Airport", "Denver", "United States", 39.5701, -104.8493, 5885, 10000, 1),

        # Europe Executive & Hubs
        (13, "LTN", "EGGW", "London Luton Airport", "London", "United Kingdom", 51.8747, -0.3683, 526, 7087, 1),
        (14, "FAB", "EGLF", "Farnborough Airport", "Farnborough / London", "United Kingdom", 51.2758, -0.7763, 238, 8005, 1),
        (15, "LBG", "LFPB", "Paris Le Bourget Airport", "Paris", "France", 48.9694, 2.4414, 218, 9843, 1),
        (16, "NCE", "LFMN", "Nice Côte d'Azur Airport", "Nice", "France", 43.6653, 7.2150, 12, 9744, 1),
        (17, "GVA", "LSGG", "Geneva Airport", "Geneva", "Switzerland", 46.2381, 6.1089, 1411, 12795, 1),
        (18, "ZRH", "LSZH", "Zurich Airport", "Zurich", "Switzerland", 47.4647, 8.5492, 1416, 12139, 1),
        (19, "IBZ", "LEIB", "Ibiza Airport", "Ibiza", "Spain", 38.8729, 1.3731, 24, 9186, 1),
        (20, "LIN", "LIML", "Milan Linate Airport", "Milan", "Italy", 45.4451, 9.2767, 353, 8012, 1),
        (21, "MUC", "EDDM", "Munich Airport", "Munich", "Germany", 48.3537, 11.7860, 1487, 13123, 1),

        # Middle East & Asia Pacific
        (22, "DXB", "OMDB", "Dubai International Airport", "Dubai", "United Arab Emirates", 25.2532, 55.3657, 62, 14590, 1),
        (23, "DWC", "OMDW", "Al Maktoum International Airport", "Dubai South", "United Arab Emirates", 24.8960, 55.1614, 171, 14764, 1),
        (24, "SIN", "WSSS", "Singapore Changi Airport", "Singapore", "Singapore", 1.3644, 103.9915, 22, 13123, 1),
        (25, "XSP", "WSSL", "Seletar Airport", "Singapore", "Singapore", 1.4169, 103.8661, 49, 6024, 1),
        (26, "HND", "RJTT", "Tokyo Haneda Airport", "Tokyo", "Japan", 35.5494, 139.7798, 35, 11024, 1),
        (27, "SYD", "YSSY", "Sydney Kingsford Smith Airport", "Sydney", "Australia", -33.9461, 151.1772, 21, 13000, 1),
        (28, "BOM", "VABB", "Chhatrapati Shivaji Maharaj International", "Mumbai", "India", 19.0896, 72.8656, 39, 12008, 1),
        (29, "DEL", "VIDP", "Indira Gandhi International Airport", "New Delhi", "India", 28.5562, 77.1000, 777, 14500, 1),
        (38, "BLR", "VOBL", "Kempegowda International Airport", "Bengaluru / Bangalore", "India", 13.1986, 77.7066, 3000, 13123, 1),
        (39, "HYD", "VOHS", "Rajiv Gandhi International Airport", "Hyderabad", "India", 17.2403, 78.4294, 2024, 13976, 1),
        (40, "GOI", "VOGO", "Dabolim Airport", "Goa (Dabolim)", "India", 15.3808, 73.8313, 184, 11250, 1),
        (41, "GOX", "VOGA", "Manohar International Airport", "Goa (Mopa)", "India", 15.7667, 73.8667, 564, 11482, 1),
        (42, "MAA", "VOMM", "Chennai International Airport", "Chennai", "India", 12.9941, 80.1709, 52, 12000, 1),
        (43, "CCU", "VECC", "Netaji Subhas Chandra Bose International", "Kolkata", "India", 22.6547, 88.4467, 16, 11900, 1),
        (44, "AMD", "VAAH", "Sardar Vallabhbhai Patel International", "Ahmedabad", "India", 23.0772, 72.6347, 189, 11500, 1),
        (45, "JAI", "VIJP", "Jaipur International Airport", "Jaipur", "India", 26.8242, 75.8122, 1263, 11500, 1),
        (46, "UDR", "VAUD", "Maharana Pratap Airport", "Udaipur", "India", 24.6177, 73.8961, 1684, 9000, 1),
        (47, "COK", "VOCI", "Cochin International Airport", "Kochi / Cochin", "India", 10.1520, 76.4019, 30, 11155, 1),
        (48, "PNQ", "VAPO", "Pune Airport", "Pune", "India", 18.5822, 73.9197, 1942, 8320, 1),
        (49, "IXC", "VICG", "Shaheed Bhagat Singh International", "Chandigarh", "India", 30.6735, 76.7885, 1012, 10400, 1),
        (50, "VNS", "VIBN", "Lal Bahadur Shastri International", "Varanasi", "India", 25.4524, 82.8594, 266, 9005, 1),
        (51, "ATQ", "VIAR", "Sri Guru Ram Dass Jee International", "Amritsar", "India", 31.7096, 74.7973, 756, 12005, 1),
        (30, "HKG", "VHHH", "Hong Kong International Airport", "Hong Kong", "Hong Kong", 22.3080, 113.9185, 28, 12467, 1),

        # Key Technical Fuel Stop Airports for Transatlantic / Transpacific routing
        (31, "SNN", "EINN", "Shannon Airport (Tech Stop Hub)", "Shannon", "Ireland", 52.7019, -8.9248, 46, 10495, 1),
        (32, "YQX", "CYQX", "Gander International Airport (Tech Stop)", "Gander", "Canada", 48.9369, -54.5681, 496, 10200, 1),
        (33, "KEF", "BIKF", "Keflavik International Airport", "Reykjavik", "Iceland", 63.9850, -22.6056, 171, 10020, 1),
        (34, "ANC", "PANC", "Ted Stevens Anchorage International", "Anchorage", "United States", 61.1743, -149.9962, 152, 12400, 1),
        (35, "HNL", "PHNL", "Daniel K. Inouye International Airport", "Honolulu", "United States", 21.3187, -157.9224, 13, 12300, 1),
        (36, "BGI", "TBPB", "Grantley Adams International Airport", "Bridgetown", "Barbados", 13.0746, -59.4925, 169, 11000, 1),
        (37, "SXM", "TNCM", "Princess Juliana International Airport", "St. Maarten", "Sint Maarten", 18.0410, -63.1089, 13, 7546, 1)
    ]
    cursor.executemany("""
    INSERT INTO airports (airport_id, iata_code, icao_code, name, city, country, latitude, longitude, elevation_ft, runway_length_ft, is_major_fbo)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, airports)

    # 3. Aircraft Fleet
    aircraft_list = [
        (
            1, 2, "N300EJ", "Embraer Phenom 300E", "Light Jet",
            7, 2010, 453, 4200.0, 1, "available", 84,
            "High-speed Ka-band Wi-Fi, Bongiovi Acoustic Sound, Forward Galley, Refreshment Center",
            "/aircraft/jet-inflight.jpg"
        ),
        (
            2, 2, "N560XL", "Cessna Citation XLS+", "Midsize Jet",
            8, 2100, 441, 5100.0, 3, "available", 90,
            "Stand-up Cabin, Fully Reclining Club Leather, Gogo Inflight Internet, Enclosed Aft Lavatory",
            "https://images.unsplash.com/photo-1520437358207-323b43b50729?auto=format&fit=crop&w=1200&q=80"
        ),
        (
            3, 2, "N350CL", "Bombardier Challenger 350", "Super Midsize",
            9, 3200, 470, 6800.0, 1, "available", 106,
            "Flat Floor Cabin, Lufthansa Nice HD CMS, Microwave & Espresso Bar, Exceptional Mountain Access",
            "https://images.unsplash.com/photo-1570710891163-6d3b5c47248b?auto=format&fit=crop&w=1200&q=80"
        ),
        (
            4, 2, "N650ER", "Gulfstream G650ER", "Ultra Long Range",
            14, 7500, 516, 11500.0, 2, "available", 195,
            "100% Fresh Air Replenishment, Low Cabin Altitude (3,000 ft), Private Master Stateroom, Jet ConneX Ka-Band",
            "/aircraft/jet-tarmac.jpg"
        ),
        (
            5, 5, "HB-GLB", "Bombardier Global 7500", "Ultra Long Range",
            16, 7700, 530, 12800.0, 18, "available", 210,
            "Four True Living Spaces, Nuage Zero-Gravity Seats, Master Suite with Full Shower, Pur Air System",
            "/aircraft/cabin-interior.jpg"
        ),
        (
            6, 5, "HB-F8X", "Dassault Falcon 8X", "Heavy Jet",
            12, 6450, 488, 9600.0, 17, "available", 140,
            "Trijet London City Airport Steep Approach Certified, Whisper-Quiet Sound Level, 3-Zone Custom Layout",
            "https://images.unsplash.com/photo-1474302770737-173ee21bab63?auto=format&fit=crop&w=1200&q=80"
        ),
        (
            7, 2, "N350KA", "Beechcraft King Air 350i", "Turboprop",
            8, 1800, 312, 2800.0, 4, "available", 71,
            "Rugged Short-Field Performance, Quiet Cabin Active Noise Cancellation, Double-Club Seating",
            "/aircraft/jet-tarmac.jpg"
        ),
        (
            8, 5, "HB-P24", "Pilatus PC-24 Super Versatile Jet", "Light Jet",
            8, 2000, 440, 4400.0, 18, "available", 90,
            "Pallet-sized Cargo Door, Unpaved / Short Grass Runway Certified, BMW DesignWorks Interior",
            "/aircraft/jet-inflight.jpg"
        )
    ]
    cursor.executemany("""
    INSERT INTO aircraft (
        aircraft_id, operator_id, tail_number, model, category,
        seats, range_nm, speed_knots, hourly_rate, home_base_airport_id,
        availability_status, baggage_capacity_cuft, amenities, image_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, aircraft_list)

    # 4. Charter Requests (Diverse statuses: pending, quoted, confirmed, completed)
    requests = [
        # Request 1: Quoted (Pending client acceptance)
        (
            1, 1, 1, 3, "2026-12-05 09:00", "2026-12-08 17:00", 4,
            "Midsize Jet", "quoted", "Client VIP transfer for Art Basel Miami. Special catering requested: Dom Perignon & Beluga Caviar."
        ),
        # Request 2: Confirmed booking
        (
            2, 1, 2, 4, "2026-12-18 10:30", "2026-12-23 15:00", 6,
            "Super Midsize", "confirmed", "Ski trip to Aspen. Ski equipment and luggage for 6 passengers."
        ),
        # Request 3: Pending broker review
        (
            3, 4, 13, 16, "2026-12-28 11:00", None, 5,
            "Heavy Jet", "pending", "Year-end holiday charter from London Luton to Nice Côte d'Azur."
        ),
        # Request 4: Completed flight
        (
            4, 1, 1, 13, "2026-11-10 14:00", None, 8,
            "Ultra Long Range", "completed", "Transatlantic board meeting. New York Teterboro to London Luton."
        )
    ]
    cursor.executemany("""
    INSERT INTO charter_requests (
        request_id, client_id, origin_airport_id, destination_airport_id,
        departure_at, return_at, passenger_count, preferred_category,
        status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, requests)

    # 5. Quotes (Prepared & Approved by Broker)
    quotes = [
        # Quote 1 for Request 1 (Teterboro -> Opa-Locka, 946 NM, Citation XLS+)
        (
            1, 1, 2, 3, 946.0, 2.65, 15215.0, 1825.80, 0.12, 17040.80,
            "[]", "approved", "2026-11-20 10:15:00"
        ),
        # Quote 2 for Request 2 (Van Nuys -> Aspen, 642 NM, Challenger 350)
        (
            2, 2, 3, 3, 642.0, 1.87, 14416.0, 1729.92, 0.12, 16145.92,
            "[]", "accepted", "2026-11-22 14:30:00"
        ),
        # Quote 3 for Request 4 (Teterboro -> London Luton, 3012 NM, Gulfstream G650ER)
        (
            3, 4, 4, 3, 3012.0, 6.34, 74610.0, 8953.20, 0.12, 83563.20,
            "[]", "accepted", "2026-11-08 09:00:00"
        )
    ]
    if uses_postgres():
        quotes = [
            (*quote[:-1], datetime.fromisoformat(quote[-1]))
            for quote in quotes
        ]
    cursor.executemany("""
    INSERT INTO quotes (
        quote_id, request_id, aircraft_id, broker_id,
        distance_nm, flight_time_hours, base_price,
        commission_amount, commission_rate, total_price,
        fuel_stops, status, approved_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, quotes)

    # 6. Empty-Leg Deals Marketplace
    empty_legs = [
        (
            1, 2, 1, 1, 3, "2026-12-02 to 2026-12-04",
            7, 18500.0, 6900.0, "available",
            "Repositioning flight from Teterboro to Miami Opa-Locka. Exclusive Phenom 300E private cabin at 62% off."
        ),
        (
            2, 2, 4, 2, 6, "2026-12-06 to 2026-12-07",
            14, 22000.0, 7500.0, "available",
            "Gulfstream G650ER empty leg Van Nuys to Las Vegas. Luxury weekend getaway."
        ),
        (
            3, 5, 5, 17, 16, "2026-12-10 to 2026-12-12",
            16, 28000.0, 9800.0, "available",
            "Geneva to Nice positioning. Ultra-luxe Bombardier Global 7500."
        ),
        (
            4, 2, 3, 5, 1, "2026-12-15 to 2026-12-17",
            9, 21500.0, 7900.0, "available",
            "Challenger 350 returning from Palm Beach to Teterboro New York."
        ),
        (
            5, 5, 6, 13, 18, "2026-12-20 to 2026-12-22",
            12, 24000.0, 8500.0, "available",
            "Dassault Falcon 8X repositioning London Luton to Zurich."
        )
    ]
    cursor.executemany("""
    INSERT INTO empty_legs (
        empty_leg_id, operator_id, aircraft_id, origin_airport_id,
        destination_airport_id, departure_window, available_seats,
        regular_price, discount_price, status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, empty_legs)

    reset_postgres_sequences(conn)
    conn.commit()
    conn.close()
    print("Database seeded with luxury fleet, global airports, roles, requests, quotes, and empty legs!")


def seed_database_if_empty():
    init_db()
    conn = get_db()
    table_counts = [
        conn.execute(f"SELECT COUNT(*) AS count FROM {table}").fetchone()["count"]
        for table in (
            "users",
            "airports",
            "aircraft",
            "charter_requests",
            "quotes",
            "empty_legs",
            "email_otps",
        )
    ]
    conn.close()
    if table_counts[1] > 0:
        return
    if any(table_counts):
        raise RuntimeError("Database contains partial data; refusing to seed or overwrite it.")
    seed_database()


if __name__ == "__main__":
    seed_database()
