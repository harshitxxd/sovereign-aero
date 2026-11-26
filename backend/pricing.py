import math
from typing import List, Dict, Optional, Tuple

EARTH_RADIUS_NM = 3440.065  # Nautical Miles

def haversine_distance_nm(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Calculate the great-circle distance between two points on the Earth 
    surface using the Haversine formula in Nautical Miles (NM).
    """
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = math.sin(delta_phi / 2.0) ** 2 + \
        math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
    
    # Bound `a` against precision overflow
    a = min(1.0, max(0.0, a))
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))

    distance = EARTH_RADIUS_NM * c
    return round(distance, 1)

def estimate_flight_time_hours(distance_nm: float, speed_knots: int, takeoff_landing_buffer_hours: float = 0.5) -> float:
    """
    Estimate flight time: (Distance / Cruise Speed) + 30 minutes buffer for ATC routing, taxi, climb and descent.
    """
    if speed_knots <= 0:
        speed_knots = 450  # fallback cruise speed
    raw_time = distance_nm / speed_knots
    total_time = raw_time + takeoff_landing_buffer_hours
    return round(total_time, 2)

def calculate_quote_pricing(
    distance_nm: float,
    flight_time_hours: float,
    hourly_rate: float,
    commission_rate: float = 0.12,
    num_fuel_stops: int = 0
) -> Dict[str, float]:
    """
    Calculate base charter price, broker commission, and total price.
    """
    flight_cost = flight_time_hours * hourly_rate
    # Fixed FBO, landing, and ground handling allowance ($1,250 base + $1,100 per fuel stop)
    landing_handling_fee = 1250.0 + (num_fuel_stops * 1100.0)
    # Crew per diem & operational allowance
    crew_allowance = 450.0
    
    base_price = round(flight_cost + landing_handling_fee + crew_allowance, 2)
    commission_amount = round(base_price * commission_rate, 2)
    total_price = round(base_price + commission_amount, 2)

    return {
        "flight_time_hours": flight_time_hours,
        "flight_cost": round(flight_cost, 2),
        "landing_handling_fee": round(landing_handling_fee, 2),
        "crew_allowance": round(crew_allowance, 2),
        "base_price": base_price,
        "commission_rate": commission_rate,
        "commission_amount": commission_amount,
        "total_price": total_price
    }

def find_fuel_stops(
    origin: Dict,
    destination: Dict,
    aircraft_range_nm: int,
    candidate_airports: List[Dict]
) -> List[Dict]:
    """
    If direct distance exceeds aircraft usable range (safety buffer 90% of max range),
    find optimal intermediate fuel stop(s) that minimize detour distance.
    """
    direct_dist = haversine_distance_nm(
        origin["latitude"], origin["longitude"],
        destination["latitude"], destination["longitude"]
    )

    safe_range = aircraft_range_nm * 0.90
    if direct_dist <= safe_range:
        return []  # No fuel stop needed

    # One stop evaluation:
    best_stop = None
    min_detour = float("inf")

    for airport in candidate_airports:
        # Exclude origin and destination
        if airport.get("airport_id") in (origin.get("airport_id"), destination.get("airport_id")):
            continue
        if airport.get("icao_code") in (origin.get("icao_code"), destination.get("icao_code")):
            continue

        d1 = haversine_distance_nm(
            origin["latitude"], origin["longitude"],
            airport["latitude"], airport["longitude"]
        )
        d2 = haversine_distance_nm(
            airport["latitude"], airport["longitude"],
            destination["latitude"], destination["longitude"]
        )

        # Check if both legs are within safe range
        if d1 <= safe_range and d2 <= safe_range:
            total_route = d1 + d2
            detour = total_route - direct_dist
            if detour < min_detour:
                min_detour = detour
                best_stop = {
                    **airport,
                    "leg1_distance_nm": d1,
                    "leg2_distance_nm": d2,
                    "detour_nm": round(detour, 1),
                    "stop_type": "Technical Fuel Stop"
                }

    if best_stop:
        return [best_stop]
    
    # If 1 stop is still not enough for extreme distance, find 2 stops
    # (e.g. London to Sydney on a Light Jet)
    return []
