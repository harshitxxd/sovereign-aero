import heapq
import math
from typing import List, Dict

EARTH_RADIUS_NM = 3440.065  # Nautical Miles

# Average fuel burn (gallons/hour) by aircraft category for CO2 estimation
CATEGORY_FUEL_BURN_GPH = {
    "Turboprop": 95.0,
    "Light Jet": 165.0,
    "Midsize Jet": 240.0,
    "Super Midsize": 310.0,
    "Heavy Jet": 420.0,
    "Ultra Long Range": 490.0,
}

# ~9.57 kg CO2 per gallon of Jet-A fuel
KG_CO2_PER_GALLON = 9.57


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

    a = min(1.0, max(0.0, a))
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))

    distance = EARTH_RADIUS_NM * c
    return round(distance, 1)


def estimate_flight_time_hours(distance_nm: float, speed_knots: int, takeoff_landing_buffer_hours: float = 0.5) -> float:
    """
    Estimate flight time: (Distance / Cruise Speed) + buffer for ATC routing, taxi, climb and descent.
    """
    if speed_knots <= 0:
        speed_knots = 450
    raw_time = distance_nm / speed_knots
    total_time = raw_time + takeoff_landing_buffer_hours
    return round(total_time, 2)


def estimate_co2_metrics(flight_time_hours: float, category: str) -> Dict[str, float]:
    """
    Estimate Jet-A fuel consumption, metric tonnes of CO2, and voluntary carbon offset cost ($25/tonne).
    """
    gph = CATEGORY_FUEL_BURN_GPH.get(category, 260.0)
    fuel_gallons = round(flight_time_hours * gph, 1)
    co2_tonnes = round((fuel_gallons * KG_CO2_PER_GALLON) / 1000.0, 2)
    offset_cost_usd = round(co2_tonnes * 25.0, 2)
    return {
        "fuel_gallons": fuel_gallons,
        "co2_tonnes": co2_tonnes,
        "offset_cost_usd": offset_cost_usd,
    }


def calculate_quote_pricing(
    distance_nm: float,
    flight_time_hours: float,
    hourly_rate: float,
    commission_rate: float = 0.08,
    num_fuel_stops: int = 0,
    round_trip: bool = False,
    min_billable_hours_per_leg: float = 2.0,
    gst_rate: float = 0.0,
) -> Dict[str, float]:
    """
    Calculate base charter price, broker commission, optional domestic GST, and total price.
    Enforces a 2-hour minimum billable floor per leg (standard charter operator practice).
    """
    legs_multiplier = 2 if round_trip else 1
    total_hours = round(flight_time_hours * legs_multiplier, 2)
    min_billing_applied = flight_time_hours < min_billable_hours_per_leg
    per_leg_billable = max(flight_time_hours, min_billable_hours_per_leg)
    billable_hours = round(per_leg_billable * legs_multiplier, 2)
    flight_cost = billable_hours * hourly_rate

    # Fixed FBO, landing, and ground handling allowance ($1,250 base per leg + $1,100 per fuel stop)
    landing_handling_fee = (1250.0 * legs_multiplier) + (num_fuel_stops * legs_multiplier * 1100.0)
    # Crew per diem & overnight layover allowance for round-trips
    crew_allowance = 450.0 + (650.0 if round_trip else 0.0)

    base_price = round(flight_cost + landing_handling_fee + crew_allowance, 2)
    commission_amount = round(base_price * commission_rate, 2)
    subtotal = round(base_price + commission_amount, 2)
    tax_amount = round(subtotal * gst_rate, 2) if gst_rate > 0 else 0.0
    total_price = round(subtotal + tax_amount, 2)

    return {
        "flight_time_hours": total_hours,
        "billable_hours": billable_hours,
        "min_billing_applied": min_billing_applied,
        "flight_cost": round(flight_cost, 2),
        "landing_handling_fee": round(landing_handling_fee, 2),
        "crew_allowance": round(crew_allowance, 2),
        "base_price": base_price,
        "commission_rate": commission_rate,
        "commission_amount": commission_amount,
        "gst_rate": gst_rate,
        "tax_amount": tax_amount,
        "total_price": total_price,
        "round_trip": round_trip,
    }


def is_route_feasible(direct_distance_nm: float, aircraft_range_nm: int, fuel_stops: List[Dict]) -> bool:
    """Return True if the route is within 90% safe range non-stop or has valid fuel stops."""
    return direct_distance_nm <= (aircraft_range_nm * 0.90) or len(fuel_stops) > 0


def find_fuel_stops(
    origin: Dict,
    destination: Dict,
    aircraft_range_nm: int,
    candidate_airports: List[Dict]
) -> List[Dict]:
    """
    If direct distance exceeds aircraft usable range (90% safety buffer),
    use Dijkstra's shortest-path algorithm over candidate FBO airports to find
    the minimum-distance sequence of technical refueling stops (1, 2, or more legs).
    """
    direct_dist = haversine_distance_nm(
        origin["latitude"], origin["longitude"],
        destination["latitude"], destination["longitude"]
    )

    safe_range = aircraft_range_nm * 0.90
    if direct_dist <= safe_range:
        return []

    filtered_candidates = [
        a for a in candidate_airports
        if a.get("airport_id") not in (origin.get("airport_id"), destination.get("airport_id"))
        and a.get("icao_code") not in (origin.get("icao_code"), destination.get("icao_code"))
    ]

    # Nodes: 0 = origin, 1..N = candidates, N+1 = destination
    nodes = [origin] + filtered_candidates + [destination]
    dest_idx = len(nodes) - 1

    # Dijkstra: (total_dist, stop_count, current_idx, path_indices)
    pq = [(0.0, 0, 0, [0])]
    best_cost = {0: 0.0}

    while pq:
        total_dist, stop_count, u, path = heapq.heappop(pq)
        if u == dest_idx:
            stop_indices = path[1:-1]
            stops = []
            for idx_pos, node_idx in enumerate(stop_indices):
                prev_node = nodes[path[idx_pos]]
                curr_node = nodes[node_idx]
                leg_d = haversine_distance_nm(
                    prev_node["latitude"], prev_node["longitude"],
                    curr_node["latitude"], curr_node["longitude"]
                )
                stops.append({
                    **curr_node,
                    "leg_distance_nm": leg_d,
                    "stop_type": f"Technical Fuel Stop {idx_pos + 1}" if len(stop_indices) > 1 else "Technical Fuel Stop",
                })
            return stops

        if total_dist > best_cost.get(u, float("inf")):
            continue

        u_node = nodes[u]
        for v in range(1, dest_idx + 1):
            if v in path:
                continue
            v_node = nodes[v]
            edge_dist = haversine_distance_nm(
                u_node["latitude"], u_node["longitude"],
                v_node["latitude"], v_node["longitude"]
            )
            if edge_dist <= safe_range:
                # Slight penalty per stop (15 NM equivalent) prefers fewer stops on near-ties
                new_cost = total_dist + edge_dist + (15.0 if v != dest_idx else 0.0)
                if new_cost < best_cost.get(v, float("inf")):
                    best_cost[v] = new_cost
                    heapq.heappush(pq, (new_cost, stop_count + (1 if v != dest_idx else 0), v, path + [v]))

    return []
