import sqlite3

indian_airports = [
    ('BLR', 'VOBL', 'Kempegowda International Airport', 'Bengaluru / Bangalore', 'India', 13.1986, 77.7066, 3000, 13123, 1),
    ('HYD', 'VOHS', 'Rajiv Gandhi International Airport', 'Hyderabad', 'India', 17.2403, 78.4294, 2024, 13976, 1),
    ('GOI', 'VOGO', 'Dabolim Airport', 'Goa (Dabolim)', 'India', 15.3808, 73.8313, 184, 11250, 1),
    ('GOX', 'VOGA', 'Manohar International Airport', 'Goa (Mopa)', 'India', 15.7667, 73.8667, 564, 11482, 1),
    ('MAA', 'VOMM', 'Chennai International Airport', 'Chennai', 'India', 12.9941, 80.1709, 52, 12000, 1),
    ('CCU', 'VECC', 'Netaji Subhas Chandra Bose International', 'Kolkata', 'India', 22.6547, 88.4467, 16, 11900, 1),
    ('AMD', 'VAAH', 'Sardar Vallabhbhai Patel International', 'Ahmedabad', 'India', 23.0772, 72.6347, 189, 11500, 1),
    ('JAI', 'VIJP', 'Jaipur International Airport', 'Jaipur', 'India', 26.8242, 75.8122, 1263, 11500, 1),
    ('UDR', 'VAUD', 'Maharana Pratap Airport', 'Udaipur', 'India', 24.6177, 73.8961, 1684, 9000, 1),
    ('COK', 'VOCI', 'Cochin International Airport', 'Kochi / Cochin', 'India', 10.1520, 76.4019, 30, 11155, 1),
    ('PNQ', 'VAPO', 'Pune Airport', 'Pune', 'India', 18.5822, 73.9197, 1942, 8320, 1),
    ('IXC', 'VICG', 'Shaheed Bhagat Singh International', 'Chandigarh', 'India', 30.6735, 76.7885, 1012, 10400, 1),
    ('VNS', 'VIBN', 'Lal Bahadur Shastri International', 'Varanasi', 'India', 25.4524, 82.8594, 266, 9005, 1),
    ('ATQ', 'VIAR', 'Sri Guru Ram Dass Jee International', 'Amritsar', 'India', 31.7096, 74.7973, 756, 12005, 1)
]

def add_airports():
    conn = sqlite3.connect('charter.db')
    cursor = conn.cursor()
    for a in indian_airports:
        cursor.execute("""
        INSERT OR IGNORE INTO airports (iata_code, icao_code, name, city, country, latitude, longitude, elevation_ft, runway_length_ft, is_major_fbo)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, a)
    conn.commit()

    cursor.execute("SELECT airport_id, iata_code, icao_code, name, city FROM airports WHERE country = 'India' ORDER BY city")
    all_indian = cursor.fetchall()
    print(f"Total Indian airports in database: {len(all_indian)}")
    for air in all_indian:
        print(f"- {air[1]} ({air[2]}): {air[4]} - {air[3]}")
    conn.close()

if __name__ == "__main__":
    add_airports()
