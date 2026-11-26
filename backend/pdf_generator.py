import io
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
)

# Brand Color Palette
NAVY_PRIMARY = colors.HexColor("#0A1128")
GOLD_ACCENT = colors.HexColor("#D4AF37")
NAVY_LIGHT = colors.HexColor("#1C2541")
TEXT_DARK = colors.HexColor("#1A1A2E")
TEXT_MUTED = colors.HexColor("#5A6075")
BG_CARD = colors.HexColor("#F8F9FC")
BORDER_COLOR = colors.HexColor("#E2E8F0")

def generate_charter_quote_pdf(quote_data: dict) -> bytes:
    """
    Generate an executive-grade PDF quote document using ReportLab.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=22,
        leading=26,
        textColor=NAVY_PRIMARY
    )
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=GOLD_ACCENT
    )
    section_title = ParagraphStyle(
        'SectionTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=16,
        textColor=NAVY_PRIMARY
    )
    body_text = ParagraphStyle(
        'Body',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=TEXT_DARK
    )
    body_bold = ParagraphStyle(
        'BodyBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9,
        leading=13,
        textColor=TEXT_DARK
    )
    total_label = ParagraphStyle(
        'TotalLabel',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=16,
        textColor=NAVY_PRIMARY
    )
    total_val = ParagraphStyle(
        'TotalValue',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=16,
        leading=20,
        textColor=GOLD_ACCENT,
        alignment=2 # Right aligned
    )

    elements = []

    # 1. Header Banner Table
    header_data = [
        [
            Paragraph("<b>SOVEREIGN AERO</b><br/><font size=8 color='#D4AF37'>DIGITAL PRIVATE JET BROKERAGE PLATFORM</font>", title_style),
            Paragraph(f"<b>CHARTER QUOTE</b><br/>Ref: #QUO-{quote_data.get('quote_id', '001')}<br/>Date: {datetime.now().strftime('%d %b %Y')}", subtitle_style)
        ]
    ]
    header_table = Table(header_data, colWidths=[360, 180])
    header_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('ALIGN', (1,0), (1,0), 'RIGHT')
    ]))
    elements.append(header_table)
    elements.append(Spacer(1, 10))
    elements.append(HRFlowable(width="100%", thickness=2, color=GOLD_ACCENT, spaceBefore=4, spaceAfter=14))

    # 2. Client & Itinerary Overview
    elements.append(Paragraph("1. ITINERARY & FLIGHT MISSION", section_title))
    elements.append(Spacer(1, 6))

    origin = quote_data.get('origin', {})
    destination = quote_data.get('destination', {})
    flight_time_h = quote_data.get('flight_time_hours', 0.0)
    hours = int(flight_time_h)
    mins = int(round((flight_time_h - hours) * 60))

    itinerary_data = [
        [
            Paragraph("<b>Client Name:</b>", body_bold),
            Paragraph(quote_data.get('client_name', 'Valued Client'), body_text),
            Paragraph("<b>Departure Date:</b>", body_bold),
            Paragraph(str(quote_data.get('departure_at', 'TBD')), body_text)
        ],
        [
            Paragraph("<b>Origin Airport:</b>", body_bold),
            Paragraph(f"{origin.get('name', 'Origin')} ({origin.get('iata_code', 'N/A')}/{origin.get('icao_code', 'N/A')})<br/>{origin.get('city', '')}, {origin.get('country', '')}", body_text),
            Paragraph("<b>Destination Airport:</b>", body_bold),
            Paragraph(f"{destination.get('name', 'Destination')} ({destination.get('iata_code', 'N/A')}/{destination.get('icao_code', 'N/A')})<br/>{destination.get('city', '')}, {destination.get('country', '')}", body_text)
        ],
        [
            Paragraph("<b>Great-Circle Distance:</b>", body_bold),
            Paragraph(f"<b>{quote_data.get('distance_nm', 0):,.1f} NM</b> (Haversine)", body_text),
            Paragraph("<b>Est. Flight Time:</b>", body_bold),
            Paragraph(f"<b>{hours}h {mins:02d}m</b> ({flight_time_h:.2f} hrs)", body_text)
        ],
        [
            Paragraph("<b>Passengers:</b>", body_bold),
            Paragraph(f"{quote_data.get('passenger_count', 1)} Guests", body_text),
            Paragraph("<b>Booking Status:</b>", body_bold),
            Paragraph(f"<font color='#008000'><b>{str(quote_data.get('status', 'Approved')).upper()}</b></font>", body_text)
        ]
    ]

    itinerary_table = Table(itinerary_data, colWidths=[120, 150, 120, 150])
    itinerary_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), BG_CARD),
        ('BOX', (0,0), (-1,-1), 1, BORDER_COLOR),
        ('INNERGRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    elements.append(itinerary_table)
    elements.append(Spacer(1, 14))

    # 3. Aircraft Specifications
    aircraft = quote_data.get('aircraft', {})
    elements.append(Paragraph("2. AIRCRAFT SPECIFICATIONS & AMENITIES", section_title))
    elements.append(Spacer(1, 6))

    aircraft_data = [
        [
            Paragraph("<b>Aircraft Model:</b>", body_bold),
            Paragraph(aircraft.get('model', 'Executive Jet'), body_text),
            Paragraph("<b>Tail / Registration:</b>", body_bold),
            Paragraph(aircraft.get('tail_number', 'Private Operator'), body_text)
        ],
        [
            Paragraph("<b>Cabin Category:</b>", body_bold),
            Paragraph(aircraft.get('category', 'Midsize Jet'), body_text),
            Paragraph("<b>Passenger Seating:</b>", body_bold),
            Paragraph(f"{aircraft.get('seats', 8)} Executive Club Seats", body_text)
        ],
        [
            Paragraph("<b>Certified Range:</b>", body_bold),
            Paragraph(f"{aircraft.get('range_nm', 0):,} Nautical Miles", body_text),
            Paragraph("<b>Cruise Speed:</b>", body_bold),
            Paragraph(f"{aircraft.get('speed_knots', 450)} Knots True Airspeed", body_text)
        ],
        [
            Paragraph("<b>Amenities:</b>", body_bold),
            Paragraph(aircraft.get('amenities', 'High-Speed Wi-Fi, Lavatory, Leather Seating, Bar'), body_text),
            Paragraph("<b>Operator Status:</b>", body_bold),
            Paragraph("Part 135 / AOC Certified Carrier", body_text)
        ]
    ]

    aircraft_table = Table(aircraft_data, colWidths=[120, 150, 120, 150])
    aircraft_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), BG_CARD),
        ('BOX', (0,0), (-1,-1), 1, BORDER_COLOR),
        ('INNERGRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    elements.append(aircraft_table)

    # Technical fuel stops if present
    fuel_stops = quote_data.get('fuel_stops', [])
    if fuel_stops and len(fuel_stops) > 0:
        elements.append(Spacer(1, 10))
        stop_names = ", ".join([f"{s.get('name', 'Tech Stop')} ({s.get('icao_code', '')})" for s in fuel_stops])
        elements.append(Paragraph(f"<b>Notice on Routing:</b> Flight requires technical refueling stop at: <b>{stop_names}</b>.", body_text))

    elements.append(Spacer(1, 14))

    # 4. Itemized Financial Breakdown
    elements.append(Paragraph("3. ITEMIZED FINANCIAL BREAKDOWN (USD)", section_title))
    elements.append(Spacer(1, 6))

    hourly_rate = aircraft.get('hourly_rate', 5000.0)
    flight_cost = flight_time_h * hourly_rate
    landing_fee = 1250.0 + (len(fuel_stops) * 1100.0)
    crew_fee = 450.0
    base_price = quote_data.get('base_price', flight_cost + landing_fee + crew_fee)
    comm_amount = quote_data.get('commission_amount', base_price * 0.12)
    total_price = quote_data.get('total_price', base_price + comm_amount)

    pricing_data = [
        [Paragraph("<b>Item Description</b>", body_bold), Paragraph("<b>Basis / Calculation</b>", body_bold), Paragraph("<b>Amount (USD)</b>", body_bold)],
        [
            Paragraph("Aircraft Flight Hourly Operations", body_text),
            Paragraph(f"{flight_time_h:.2f} hrs @ ${hourly_rate:,.2f} / hr", body_text),
            Paragraph(f"${flight_cost:,.2f}", body_text)
        ],
        [
            Paragraph("FBO, Landing & Ramp Handling Allowances", body_text),
            Paragraph("Departure + Arrival FBO handling fees", body_text),
            Paragraph(f"${landing_fee:,.2f}", body_text)
        ],
        [
            Paragraph("Crew Per Diem & Air Navigation Services", body_text),
            Paragraph("Flight crew operational allowance", body_text),
            Paragraph(f"${crew_fee:,.2f}", body_text)
        ],
        [
            Paragraph("<b>Base Charter Operations Subtotal</b>", body_bold),
            Paragraph("Direct operator flight fee", body_text),
            Paragraph(f"<b>${base_price:,.2f}</b>", body_bold)
        ],
        [
            Paragraph("Brokerage Management & Concierge Margin", body_text),
            Paragraph(f"Broker verified rate ({quote_data.get('commission_rate', 0.12)*100:.1f}%)", body_text),
            Paragraph(f"${comm_amount:,.2f}", body_text)
        ],
        [
            Paragraph("TOTAL ALL-INCLUSIVE CHARTER PRICE", total_label),
            Paragraph("Guaranteed fixed quote", body_text),
            Paragraph(f"${total_price:,.2f}", total_val)
        ]
    ]

    pricing_table = Table(pricing_data, colWidths=[240, 160, 140])
    pricing_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#EAEFF8")),
        ('BOX', (0,0), (-1,-1), 1, BORDER_COLOR),
        ('INNERGRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('BACKGROUND', (0,-1), (-1,-1), colors.HexColor("#0A112815")),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
        ('ALIGN', (2,0), (2,-1), 'RIGHT'),
    ]))
    elements.append(pricing_table)
    elements.append(Spacer(1, 14))

    # 5. Terms & Signature / Verification Block
    terms_text = (
        "<b>Charter Terms & Conditions:</b> Quote is valid for 72 hours from issue date. Price includes aircraft, crew, fuel, "
        "and standard VIP handling. De-icing, specialty catering upgrades, and customs after-hours surcharges billed as incurred. "
        "Operated under standard FAA Part 135 or EASA Air Operator Certificate (AOC) regulatory standards."
    )
    elements.append(Paragraph(terms_text, ParagraphStyle('Terms', parent=body_text, fontSize=7.5, leading=10, textColor=TEXT_MUTED)))
    elements.append(Spacer(1, 10))

    approval_data = [
        [
            Paragraph("<b>Broker Authorization & Verification:</b><br/>"
                      "Marcus Sterling, Managing Broker<br/>"
                      "<i>Sovereign Air Brokerage International</i><br/>"
                      f"<font color='#008000'>VERIFIED & APPROVED • {quote_data.get('approved_at', 'Verified')}</font>", body_text),
            Paragraph("<b>Client Confirmation Signature:</b><br/><br/>"
                      "___________________________________________<br/>"
                      f"Authorized Signature ({quote_data.get('client_name', 'Client')})", body_text)
        ]
    ]
    approval_table = Table(approval_data, colWidths=[270, 270])
    approval_table.setStyle(TableStyle([
        ('BOX', (0,0), (-1,-1), 1, BORDER_COLOR),
        ('BACKGROUND', (0,0), (-1,-1), BG_CARD),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    elements.append(approval_table)

    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()
