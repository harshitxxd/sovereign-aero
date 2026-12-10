import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Users,
  Search,
  Fuel,
  Shield,
  ArrowRight,
  ArrowLeftRight,
  CheckCircle,
  Leaf,
  Scale,
  X,
  Sparkles,
  FileText
} from 'lucide-react';
import AirportSearchInput from '../components/AirportSearchInput';
import FlightRouteMap from '../components/FlightRouteMap';
import AircraftImage from '../components/AircraftImage';
import Drawer from '../components/ui/Drawer';
import heroImg from '../assets/hero.png';
import cabinImg from '../assets/cabin-interior.jpg';
import inflightImg from '../assets/jet-inflight.jpg';
import { api, formatMoney } from '../api';

const CONCIERGE_ADDONS = [
  "VIP Chauffeur Tarmac Transfer",
  "Gourmet Catering & Sommelier Bar",
  "High-Speed Ka-Band Wi-Fi",
  "Pet-Friendly Cabin Prep",
];

function loadSavedSearch() {
  try {
    const raw = localStorage.getItem('sovereign_search_state');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function HomeSearchView({
  onNavigateToClient,
  preselectedAircraft,
  onClearPreselectedAircraft,
  currency = "USD",
  currentUser = null,
  onOpenAuth
}) {
  const saved = loadSavedSearch();
  const [origin, setOrigin] = useState(saved.origin || null);
  const [destination, setDestination] = useState(saved.destination || null);
  const [tripType, setTripType] = useState(saved.tripType || 'one-way');
  const [departureDate, setDepartureDate] = useState(saved.departureDate || '2026-12-15 10:00');
  const [returnDate, setReturnDate] = useState(saved.returnDate || '2026-12-19 16:00');
  const [passengers, setPassengers] = useState(saved.passengers || 4);
  const [preferredCategory, setPreferredCategory] = useState('All');
  const [selectedAddons, setSelectedAddons] = useState([]);

  const [quoteResults, setQuoteResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [selectedOption, setSelectedOption] = useState(null);
  const [drawerOption, setDrawerOption] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const [maxHourlyRate, setMaxHourlyRate] = useState(15000);
  const [sortBy, setSortBy] = useState('price');

  useEffect(() => {
    try {
      localStorage.setItem('sovereign_search_state', JSON.stringify({
        origin,
        destination,
        tripType,
        departureDate,
        returnDate,
        passengers,
      }));
    } catch {
      // Ignore storage quota errors
    }
  }, [origin, destination, tripType, departureDate, returnDate, passengers]);

  useEffect(() => {
    if (origin && destination) return;
    const loadDefaultRoute = async () => {
      try {
        const airports = await api.searchAirports("TEB");
        const destAirports = await api.searchAirports("OPF");
        if (!origin && airports.length > 0) setOrigin(airports[0]);
        if (!destination && destAirports.length > 0) setDestination(destAirports[0]);
      } catch (e) {
        console.error(e);
      }
    };
    loadDefaultRoute();
  }, []);

  useEffect(() => {
    if (preselectedAircraft && origin && destination) {
      setPreferredCategory(preselectedAircraft.category || 'All');
      runCalculation(origin, destination, preselectedAircraft.aircraft_id);
    }
  }, [preselectedAircraft, origin, destination]);

  const runCalculation = async (orig, dest, specificAircraftId = null) => {
    if (!orig || !dest) {
      setError("Please select both origin and destination airports.");
      return;
    }
    if (orig.airport_id === dest.airport_id) {
      setError("Origin and destination cannot be identical.");
      return;
    }
    if (tripType === 'round-trip' && returnDate && departureDate && returnDate.replace('T', ' ') <= departureDate.replace('T', ' ')) {
      setError("Return date must be after departure date.");
      return;
    }

    setError(null);
    setLoading(true);
    setBookingSuccess(null);
    setCompareIds([]);
    try {
      const data = await api.calculateQuote({
        origin_airport_id: orig.airport_id,
        destination_airport_id: dest.airport_id,
        aircraft_id: specificAircraftId || undefined,
        passenger_count: passengers,
        commission_rate: 0.08,
        round_trip: tripType === 'round-trip',
      });
      setQuoteResults(data);
      if (data.options.length > 0) {
        setSelectedOption(data.options[0]);
      }
    } catch (err) {
      setError(err.message || "Failed to calculate flight quotation");
    } finally {
      setLoading(false);
    }
  };

  const handleCalculate = async (e) => {
    if (e) e.preventDefault();
    if (onClearPreselectedAircraft) onClearPreselectedAircraft();
    await runCalculation(origin, destination, null);
  };

  const handleSwapAirports = () => {
    const temp = origin;
    setOrigin(destination);
    setDestination(temp);
  };

  const toggleAddon = (addon) => {
    setSelectedAddons((prev) =>
      prev.includes(addon) ? prev.filter((a) => a !== addon) : [...prev, addon]
    );
  };

  const toggleCompare = (e, aircraftId) => {
    e.stopPropagation();
    setCompareIds((prev) => {
      if (prev.includes(aircraftId)) return prev.filter((id) => id !== aircraftId);
      if (prev.length >= 3) return [...prev.slice(1), aircraftId];
      return [...prev, aircraftId];
    });
  };

  const handleBookMission = async (option) => {
    if (!currentUser) {
      if (onOpenAuth) {
        onOpenAuth(`Sign in or create a Client account to request ${option.aircraft.model}.`);
      }
      return;
    }
    setSubmittingRequest(true);
    setError(null);
    try {
      const addonNote = selectedAddons.length > 0 ? ` Concierge: ${selectedAddons.join(', ')}.` : '';
      const reqRes = await api.instantBookCharter({
        origin_airport_id: origin.airport_id,
        destination_airport_id: destination.airport_id,
        aircraft_id: option.aircraft.aircraft_id,
        departure_at: departureDate,
        return_at: tripType === 'round-trip' ? returnDate : null,
        passenger_count: passengers,
        preferred_category: option.aircraft.category,
        notes: `${tripType === 'round-trip' ? 'Round-Trip' : 'One-Way'} Instant Portal Quote for ${option.aircraft.model} (${option.aircraft.tail_number}).${addonNote}`,
        round_trip: tripType === 'round-trip',
      });

      setDrawerOption(null);
      setBookingSuccess({
        request_id: reqRes.request_id,
        aircraft: option.aircraft,
        total_price: reqRes.total_price ?? option.pricing.total_price,
      });
    } catch (err) {
      setError(err.message || "Failed to submit booking mission. Please sign in as a Client.");
    } finally {
      setSubmittingRequest(false);
    }
  };

  const filteredOptions = (quoteResults?.options || [])
    .filter((opt) => {
      if (preferredCategory !== 'All' && opt.aircraft.category !== preferredCategory) return false;
      if (opt.aircraft.hourly_rate > maxHourlyRate) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'time') return a.flight_time_hours - b.flight_time_hours;
      if (sortBy === 'seats') return b.aircraft.seats - a.aircraft.seats;
      return a.pricing.total_price - b.pricing.total_price;
    });

  const comparedOptions = (quoteResults?.options || []).filter((o) =>
    compareIds.includes(o.aircraft.aircraft_id)
  );

  return (
    <div className="space-y-8 pb-16">
      
      {/* Compact Dispatch Header & Search Console with In-Flight Jet Background */}
      <section className="relative rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.1)] p-6 sm:p-8">
        <img
          src={inflightImg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-20 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-white/65 pointer-events-none"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-bold uppercase tracking-[0.16em] mb-3">
              <Shield className="w-3.5 h-3.5 text-blue-600" /> Direct Part 135 Dispatch • Haversine &amp; Dijkstra Routing
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-luxury font-bold text-slate-900 leading-[1.08]">
              Precision Private Jet Charter,{' '}
              <span className="gold-accent-text">Priced Instantly</span>
            </h1>
            <p className="mt-3 text-slate-600 text-sm leading-relaxed max-w-xl">
              Compare aircraft options with great-circle routing, transparent estimated pricing, and optional refueling hubs. Final availability and carrier acceptance require operator confirmation.
            </p>
          </div>

          <div className="hidden lg:block relative w-80 xl:w-96 h-44 rounded-2xl overflow-hidden border border-slate-200 shadow-md flex-shrink-0">
            <img
              src={heroImg}
              alt="Sovereign Aero Executive Jet on Sunlit Tarmac"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/65 via-transparent to-transparent" />
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-[11px]">
              <span className="font-mono font-bold tracking-wider">24/7 FLIGHT DESK</span>
              <span className="bg-emerald-500/90 text-white px-2 py-0.5 rounded-full text-[10px] font-bold">
                ARGUS VERIFIED
              </span>
            </div>
          </div>
        </div>

        {preselectedAircraft && (
          <div className="relative z-10 mb-5 bg-gold-50 border border-gold-300 rounded-2xl px-4 py-2.5 flex items-center justify-between text-xs">
            <span className="text-slate-800 font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-gold-600" />
              Quoting pre-selected aircraft:{' '}
              <strong className="text-slate-900">{preselectedAircraft.model} ({preselectedAircraft.tail_number})</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                if (onClearPreselectedAircraft) onClearPreselectedAircraft();
                runCalculation(origin, destination, null);
              }}
              className="text-blue-700 hover:underline font-bold"
            >
              Show All Fleet Options
            </button>
          </div>
        )}

        <form
          onSubmit={handleCalculate}
          className="relative z-10 bg-slate-50/95 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200 text-xs font-semibold shadow-sm">
              <button
                type="button"
                onClick={() => setTripType('one-way')}
                className={`px-3.5 py-1.5 rounded-lg transition ${
                  tripType === 'one-way'
                    ? 'bg-slate-900 text-white font-bold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                One-Way Charter
              </button>
              <button
                type="button"
                onClick={() => setTripType('round-trip')}
                className={`px-3.5 py-1.5 rounded-lg transition ${
                  tripType === 'round-trip'
                    ? 'bg-slate-900 text-white font-bold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Round-Trip
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {CONCIERGE_ADDONS.map((addon) => {
                const active = selectedAddons.includes(addon);
                return (
                  <button
                    key={addon}
                    type="button"
                    onClick={() => toggleAddon(addon)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
                      active
                        ? 'bg-blue-50 border-blue-300 text-blue-700 font-semibold'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {addon}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-3">
              <AirportSearchInput
                label="Origin (Departure)"
                placeholder="Airport, IATA or City..."
                value={origin}
                onSelect={setOrigin}
                isOrigin={true}
              />
            </div>

            <div className="md:col-span-1 flex justify-center pb-0.5">
              <button
                type="button"
                onClick={handleSwapAirports}
                title="Swap Origin & Destination"
                className="p-2.5 rounded-xl bg-white border border-slate-300 hover:border-blue-600 text-blue-700 transition active:scale-95 shadow-sm"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
            </div>

            <div className="md:col-span-3">
              <AirportSearchInput
                label="Destination (Arrival)"
                placeholder="Airport, IATA or City..."
                value={destination}
                onSelect={setDestination}
                isOrigin={false}
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="charter-departure-date" className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                {tripType === 'round-trip' ? 'Departure' : 'Departure Date'}
              </label>
              <input
                id="charter-departure-date"
                name="departure_date"
                type="datetime-local"
                value={departureDate.includes('T') ? departureDate : departureDate.replace(' ', 'T')}
                onChange={(e) => setDepartureDate(e.target.value.replace('T', ' '))}
                className="w-full bg-white border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 rounded-xl py-2.5 px-3 text-xs text-slate-900 focus:outline-none shadow-sm"
              />
            </div>

            {tripType === 'round-trip' && (
              <div className="md:col-span-3">
                <label htmlFor="charter-return-date" className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                  Return Date
                </label>
                <input
                  id="charter-return-date"
                  name="return_date"
                  type="datetime-local"
                  value={returnDate.includes('T') ? returnDate : returnDate.replace(' ', 'T')}
                  onChange={(e) => setReturnDate(e.target.value.replace('T', ' '))}
                  className="w-full bg-white border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 rounded-xl py-2.5 px-3 text-xs text-slate-900 focus:outline-none shadow-sm"
                />
              </div>
            )}

            <div className={`${tripType === 'round-trip' ? 'md:col-span-12 flex justify-end' : 'md:col-span-3 flex'} gap-2`}>
              <div className="w-24">
                <label htmlFor="charter-passengers" className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  Pax
                </label>
                <input
                  id="charter-passengers"
                  name="passengers"
                  type="number"
                  min="1"
                  max="19"
                  value={passengers}
                  onChange={(e) => setPassengers(parseInt(e.target.value, 10) || 1)}
                  className="w-full bg-white border border-slate-300 focus:border-blue-600 rounded-xl py-2.5 px-2 text-sm text-center font-semibold text-slate-900 focus:outline-none shadow-sm"
                />
              </div>

              <div className={tripType === 'round-trip' ? 'w-52' : 'flex-1'}>
                <label className="block text-[11px] text-transparent mb-1.5 select-none">Action</label>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl cobalt-btn font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? (
                    <span className="animate-pulse">Computing...</span>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      Get Quotes
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-bold text-[11px] uppercase tracking-wider">Quick VIP Routes:</span>
            {[
              { label: 'Mumbai (BOM) → Udaipur (UDR)', o: 'BOM', d: 'UDR' },
              { label: 'Delhi (DEL) → Goa (GOI)', o: 'DEL', d: 'GOI' },
              { label: 'New York (TEB) → Miami (OPF)', o: 'TEB', d: 'OPF' },
              { label: 'London (LTN) → Nice (NCE)', o: 'LTN', d: 'NCE' },
              { label: 'NY (TEB) → London (LTN)', o: 'TEB', d: 'LTN', tag: 'Fuel-Stop' },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={async () => {
                  const [origRes, destRes] = await Promise.all([
                    api.searchAirports(preset.o),
                    api.searchAirports(preset.d),
                  ]);
                  if (origRes[0]) setOrigin(origRes[0]);
                  if (destRes[0]) setDestination(destRes[0]);
                }}
                className={`px-3 py-1 rounded-full text-[11px] font-medium transition shadow-sm border ${
                  preset.tag
                    ? 'bg-amber-50 border-amber-200 hover:border-amber-400 text-amber-800'
                    : 'bg-white border-slate-200 hover:border-blue-400 hover:text-blue-700 text-slate-700'
                }`}
              >
                {preset.label} {preset.tag && <span className="font-bold">[{preset.tag}]</span>}
              </button>
            ))}
          </div>
        </form>
      </section>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-700 font-bold text-xs hover:underline">Dismiss</button>
        </div>
      )}

      {bookingSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center border border-emerald-200">
              <CheckCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-luxury font-bold text-slate-900 text-xl">Charter Mission Request Created</h3>
              <p className="text-slate-600 text-xs">
                Request #REQ-{bookingSuccess.request_id} for {bookingSuccess.aircraft.model} has been submitted and quoted at{' '}
                <strong className="text-slate-900">{formatMoney(bookingSuccess.total_price, currency)}</strong>.
                Final carrier availability and operator confirmation are still required.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateToClient()}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 shadow-sm"
          >
            Open Client Portal <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pre-Quote Scenic In-Flight Video / Motion Banner (replaces map until Get Quotes is clicked) */}
      {!quoteResults && (
        <section className="relative rounded-3xl overflow-hidden border border-slate-200 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.12)] h-[320px] sm:h-[360px] bg-slate-900">
          <img
            src={inflightImg}
            alt="Private jet cruising above clouds in daylight"
            className="absolute inset-0 w-full h-full object-cover object-center animate-aerial-cruise"
          />
          <video
            autoPlay
            muted
            loop
            playsInline
            poster={inflightImg}
            className="relative z-[1] w-full h-full object-cover object-center opacity-0 transition-opacity duration-700"
            onCanPlay={(e) => {
              e.currentTarget.classList.remove('opacity-0');
            }}
          >
            <source src="/videos/jet-flight.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 z-[2] bg-gradient-to-t from-slate-950/80 via-slate-900/25 to-transparent" />
          <div className="absolute inset-0 z-[2] bg-gradient-to-r from-slate-950/65 via-transparent to-transparent" />

          <div className="absolute z-[3] bottom-6 left-6 right-6 sm:bottom-8 sm:left-8 sm:right-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-xl text-white space-y-2">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-[10px] font-bold uppercase tracking-[0.18em] text-gold-300">
                Global Great-Circle Dispatch
              </span>
              <h2 className="font-luxury font-bold text-2xl sm:text-4xl leading-tight">
                Above the Weather. On Your Schedule.
              </h2>
              <p className="text-xs sm:text-sm text-slate-200/90">
                {origin && destination
                  ? `Ready to calculate live aircraft options & route map for ${origin.city} (${origin.iata_code || origin.icao_code}) → ${destination.city} (${destination.iata_code || destination.icao_code}).`
                  : 'Select your departure and arrival hubs above to launch the live great-circle route map and instant quotes.'}
              </p>
            </div>

            {origin && destination && (
              <button
                type="button"
                disabled={loading}
                onClick={() => handleCalculate()}
                className="px-5 py-3 rounded-xl cobalt-btn font-bold text-xs uppercase tracking-wider flex items-center gap-2 self-start sm:self-auto whitespace-nowrap"
              >
                <Search className="w-4 h-4" />
                Calculate Route &amp; Map
              </button>
            )}
          </div>
        </section>
      )}

      {/* Split-Screen Mission Workspace: Sticky Map (Left) + Quotes Feed (Right) */}
      {origin && destination && quoteResults && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          
          {/* Left Sticky Map Column */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-luxury font-bold text-xl text-slate-900 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-600 inline-block" />
                Live Flight Path
              </h2>
              <span className="text-[11px] font-mono font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                {quoteResults.direct_distance_nm.toLocaleString()} NM Direct
              </span>
            </div>

            <FlightRouteMap
              origin={origin}
              destination={destination}
              fuelStops={selectedOption?.fuel_stops || []}
              distanceNm={selectedOption?.route_distance_nm || quoteResults?.direct_distance_nm || 0}
              flightTimeHours={selectedOption?.flight_time_hours || 0}
            />

            {selectedOption && (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold block">
                    Selected Aircraft on Map
                  </span>
                  <span className="font-luxury font-bold text-lg text-slate-900">
                    {selectedOption.aircraft.model}
                  </span>
                  <span className="ml-2 font-mono text-[11px] text-blue-700">
                    {selectedOption.aircraft.tail_number}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOption(selectedOption)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-blue-700 font-bold text-[11px] transition"
                >
                  Inspect Quote
                </button>
              </div>
            )}
          </div>

          {/* Right Quote Results Column */}
          <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="font-luxury font-bold text-2xl sm:text-3xl text-slate-900">
                    Available Aircraft ({filteredOptions.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    {tripType === 'round-trip' ? 'Round-trip' : 'One-way'} quotes • Click any jet to update route map
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {compareIds.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => setShowCompareModal(true)}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold flex items-center gap-1.5 hover:bg-blue-100 transition"
                    >
                      <Scale className="w-3.5 h-3.5" /> Compare ({compareIds.length})
                    </button>
                  )}

                  <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs shadow-sm">
                    <span className="text-slate-500">Max/hr:</span>
                    <input
                      type="range"
                      min="3000"
                      max="15000"
                      step="500"
                      value={maxHourlyRate}
                      onChange={(e) => setMaxHourlyRate(parseInt(e.target.value, 10))}
                      className="w-20 accent-blue-600 cursor-pointer"
                    />
                    <span className="text-slate-900 font-mono font-bold">
                      {maxHourlyRate >= 15000 ? 'Any' : formatMoney(maxHourlyRate, currency)}
                    </span>
                  </div>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-600 shadow-sm"
                  >
                    <option value="price">Lowest Price</option>
                    <option value="time">Fastest Flight</option>
                    <option value="seats">Largest Cabin</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {['All', 'Light Jet', 'Midsize Jet', 'Super Midsize', 'Heavy Jet', 'Ultra Long Range', 'Turboprop'].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setPreferredCategory(cat)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold transition ${
                      preferredCategory === cat
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {filteredOptions.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3 shadow-sm">
                  <h3 className="font-luxury font-bold text-2xl text-slate-900">No Aircraft Match Current Filters</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Try lowering your passenger count ({passengers}), increasing the max hourly rate, or resetting the category filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPreferredCategory('All');
                      setMaxHourlyRate(15000);
                    }}
                    className="px-4 py-2 rounded-xl cobalt-btn font-bold text-xs uppercase tracking-wider"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredOptions.map((opt) => {
                  const isSelected = selectedOption?.aircraft.aircraft_id === opt.aircraft.aircraft_id;
                  const isCompared = compareIds.includes(opt.aircraft.aircraft_id);
                  const hasFuelStop = opt.fuel_stops_required;

                  return (
                    <div
                      key={opt.aircraft.aircraft_id}
                      onClick={() => setSelectedOption(opt)}
                      className={`group terminal-card rounded-2xl overflow-hidden cursor-pointer flex flex-col justify-between ${
                        isSelected ? 'ring-2 ring-blue-600 border-blue-600' : ''
                      }`}
                    >
                      <div>
                        <div className="relative h-40 overflow-hidden bg-slate-100">
                          <AircraftImage
                            src={opt.aircraft.image_url}
                            alt={opt.aircraft.model}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-black/20" />
                          
                          <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-lg border border-slate-200 text-[10px] font-bold text-slate-800 uppercase tracking-wider">
                            {opt.aircraft.category}
                          </div>

                          <button
                            type="button"
                            onClick={(e) => toggleCompare(e, opt.aircraft.aircraft_id)}
                            className={`absolute top-3 right-3 px-2.5 py-1 rounded-lg text-[10px] font-bold border backdrop-blur-md transition ${
                              isCompared
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-white/90 text-slate-800 border-white/60 hover:border-blue-500'
                            }`}
                          >
                            {isCompared ? '✓ Compare' : '+ Compare'}
                          </button>

                          {hasFuelStop && (
                            <div className="absolute bottom-3 left-3 bg-amber-500 text-white font-bold text-[10px] px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-md">
                              <Fuel className="w-3 h-3" />
                              {opt.fuel_stops.length > 1
                                ? `${opt.fuel_stops.length} Stops: ${opt.fuel_stops.map(s => s.iata_code || s.icao_code).join(' → ')}`
                                : `Tech Stop: ${opt.fuel_stops[0]?.iata_code || opt.fuel_stops[0]?.icao_code}`}
                            </div>
                          )}
                        </div>

                        <div className="p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-luxury font-bold text-xl text-slate-900 group-hover:text-blue-700 transition">
                              {opt.aircraft.model}
                            </h3>
                            <span className="text-[11px] font-mono font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded shrink-0 whitespace-nowrap">
                              {opt.aircraft.tail_number}
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 text-center text-xs">
                            <div>
                              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Seats</span>
                              <span className="font-bold text-slate-900">{opt.aircraft.seats}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Time</span>
                              <span className="font-bold text-blue-700 font-mono">
                                {Math.floor(opt.flight_time_hours)}h {Math.round((opt.flight_time_hours % 1) * 60)}m
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Cruise</span>
                              <span className="font-bold text-slate-900 font-mono">{opt.aircraft.speed_knots} kt</span>
                            </div>
                          </div>

                          {opt.co2_metrics && (
                            <div className="flex items-center justify-between text-[11px] bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 text-emerald-800">
                              <span className="flex items-center gap-1 font-medium">
                                <Leaf className="w-3 h-3 text-emerald-600" />
                                {opt.co2_metrics.co2_tonnes}t CO₂
                              </span>
                              <span className="font-mono font-semibold text-emerald-700">
                                Offset: {formatMoney(opt.co2_metrics.offset_cost_usd, currency)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="p-4 pt-0">
                        <div className="border-t border-slate-100 pt-3 flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
                              {tripType === 'round-trip' ? 'Round-Trip Estimate' : 'Estimated Quote'}
                            </span>
                            <span className="font-luxury font-bold text-xl text-slate-900">
                              {formatMoney(opt.pricing.total_price, currency)}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedOption(opt);
                                setDrawerOption(opt);
                              }}
                              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-[11px] flex items-center gap-1 transition"
                            >
                              <FileText className="w-3.5 h-3.5" /> Details
                            </button>
                            <button
                              type="button"
                              disabled={submittingRequest}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleBookMission(opt);
                              }}
                              className="px-3.5 py-2 rounded-xl cobalt-btn font-bold text-[11px] uppercase tracking-wider"
                            >
                              Request
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              )}
            </div>
        </div>
      )}

      {/* Curated Aviation Experience Strip (shown before quote calculation) */}
      {!quoteResults && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              img: heroImg,
              tag: 'Private FBO Access',
              title: '15-Minute Tarmac Boarding',
              desc: 'Bypass commercial terminals with direct airside access across 51+ global private FBO hubs.'
            },
            {
              img: cabinImg,
              tag: 'Bespoke Cabin Comfort',
              title: 'Tailored In-Flight Concierge',
              desc: 'Club leather seating, high-speed Ka-Band Wi-Fi, sommelier catering, and pet-friendly prep.'
            },
            {
              img: inflightImg,
              tag: 'Dijkstra Range Engine',
              title: 'Non-Stop & Tech-Stop Precision',
              desc: 'Automatic great-circle routing with optimal refueling hubs computed for every mission.'
            }
          ].map((item) => (
            <div key={item.title} className="terminal-card rounded-2xl overflow-hidden group">
              <div className="relative h-44 overflow-hidden bg-slate-100">
                <img
                  src={item.img}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/55 via-transparent to-transparent" />
                <span className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-sm text-slate-900 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg">
                  {item.tag}
                </span>
              </div>
              <div className="p-5">
                <h3 className="font-luxury font-bold text-xl text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Slide-Over Quote Detail Drawer */}
      <Drawer
        isOpen={Boolean(drawerOption)}
        onClose={() => setDrawerOption(null)}
        subtitle={drawerOption ? `${drawerOption.aircraft.category} • ${drawerOption.aircraft.tail_number}` : ''}
        title={drawerOption?.aircraft.model || ''}
        footer={
          drawerOption && (
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
                  {tripType === 'round-trip' ? 'Round-Trip Total' : 'All-Inclusive Quote'}
                </span>
                <span className="font-luxury font-bold text-2xl text-slate-900">
                  {formatMoney(drawerOption.pricing.total_price, currency)}
                </span>
              </div>
              <button
                type="button"
                disabled={submittingRequest}
                onClick={() => handleBookMission(drawerOption)}
                className="px-5 py-2.5 rounded-xl cobalt-btn font-bold text-xs uppercase tracking-wider"
              >
                {currentUser ? 'Submit Mission Request' : 'Sign In to Request'}
              </button>
            </div>
          )
        }
      >
        {drawerOption && (
          <div className="space-y-5 text-xs">
            <div className="rounded-2xl overflow-hidden border border-slate-200 h-48 bg-slate-100">
              <AircraftImage
                src={drawerOption.aircraft.image_url}
                alt={drawerOption.aircraft.model}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-center">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Route Distance</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{drawerOption.route_distance_nm.toLocaleString()} NM</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Flight Time</span>
                <span className="font-mono font-bold text-blue-700 text-sm">
                  {Math.floor(drawerOption.flight_time_hours)}h {Math.round((drawerOption.flight_time_hours % 1) * 60)}m
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Cabin Capacity</span>
                <span className="font-bold text-slate-900 text-sm">{drawerOption.aircraft.seats} Guests</span>
              </div>
            </div>

            {drawerOption.fuel_stops_required && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-amber-900 flex items-start gap-2.5">
                <Fuel className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Technical Fuel Stop(s) Required</div>
                  <div className="text-amber-800 mt-0.5">
                    {drawerOption.fuel_stops.map(s => `${s.city} (${s.iata_code || s.icao_code})`).join(' → ')}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2.5 bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Itemized Charter Breakdown
              </div>
              <div className="flex justify-between text-slate-600">
                <span>
                  Flight Ops ({drawerOption.pricing.billable_hours ?? drawerOption.flight_time_hours.toFixed(2)}h @ {formatMoney(drawerOption.aircraft.hourly_rate, currency)}/h)
                  {drawerOption.pricing.min_billing_applied && (
                    <span className="ml-1.5 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                      Min. 2h/day
                    </span>
                  )}
                </span>
                <span className="font-semibold text-slate-900">{formatMoney(drawerOption.pricing.flight_cost, currency)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Landing, FBO &amp; Crew Allowances</span>
                <span className="font-semibold text-slate-900">
                  {formatMoney(drawerOption.pricing.landing_handling_fee + drawerOption.pricing.crew_allowance, currency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Brokerage Management ({Math.round((drawerOption.pricing.commission_rate ?? 0.08) * 100)}%)</span>
                <span className="font-semibold text-gold-700">{formatMoney(drawerOption.pricing.commission_amount, currency)}</span>
              </div>
              {drawerOption.pricing.tax_amount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>
                    Est. India Domestic GST (18%)
                    <span className="block text-[10px] text-slate-400">Indicative; confirm against official GST rules</span>
                  </span>
                  <span className="font-semibold text-slate-900">{formatMoney(drawerOption.pricing.tax_amount, currency)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900 text-sm">
                <span>Estimated Total</span>
                <span>{formatMoney(drawerOption.pricing.total_price, currency)}</span>
              </div>
            </div>

            {drawerOption.co2_metrics && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-900">
                  <Leaf className="w-4 h-4 text-emerald-600" />
                  <div>
                    <div className="font-bold">Carbon Telemetry</div>
                    <div className="text-[11px] text-emerald-700">
                      {drawerOption.co2_metrics.co2_tonnes}t CO₂ • {drawerOption.co2_metrics.fuel_gallons} gal Jet-A
                    </div>
                  </div>
                </div>
                <span className="font-mono font-bold text-emerald-800">
                  Offset: {formatMoney(drawerOption.co2_metrics.offset_cost_usd, currency)}
                </span>
              </div>
            )}

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Cabin Amenities</div>
              <p className="text-slate-700 leading-relaxed">{drawerOption.aircraft.amenities}</p>
            </div>
          </div>
        )}
      </Drawer>

      {/* Side-by-Side Comparison Modal */}
      {showCompareModal && comparedOptions.length >= 2 && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-4xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-luxury font-bold text-2xl text-slate-900 flex items-center gap-2">
                <Scale className="w-5 h-5 text-blue-600" /> Side-by-Side Jet Comparison
              </h3>
              <button onClick={() => setShowCompareModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="p-3">Specification</th>
                    {comparedOptions.map((o) => (
                      <th key={o.aircraft.aircraft_id} className="p-3 text-slate-900 font-luxury text-base">
                        {o.aircraft.model}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="p-3 text-slate-500 font-medium">Category</td>
                    {comparedOptions.map((o) => (
                      <td key={o.aircraft.aircraft_id} className="p-3 text-blue-700 font-semibold">{o.aircraft.category}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-500 font-medium">Passenger Capacity</td>
                    {comparedOptions.map((o) => (
                      <td key={o.aircraft.aircraft_id} className="p-3 text-slate-900 font-bold">{o.aircraft.seats} Guests</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-500 font-medium">Max Range / Cruise</td>
                    {comparedOptions.map((o) => (
                      <td key={o.aircraft.aircraft_id} className="p-3 text-slate-700 font-mono">
                        {o.aircraft.range_nm.toLocaleString()} NM • {o.aircraft.speed_knots} kts
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-500 font-medium">Est. Flight Time</td>
                    {comparedOptions.map((o) => (
                      <td key={o.aircraft.aircraft_id} className="p-3 text-slate-900 font-semibold font-mono">
                        {Math.floor(o.flight_time_hours)}h {Math.round((o.flight_time_hours % 1) * 60)}m
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-500 font-medium">Fuel Stops Required</td>
                    {comparedOptions.map((o) => (
                      <td key={o.aircraft.aircraft_id} className="p-3">
                        {o.fuel_stops_required
                          ? <span className="text-amber-700 font-semibold">{o.fuel_stops.map(s => s.iata_code || s.icao_code).join(' → ')}</span>
                          : <span className="text-emerald-700 font-semibold">Non-Stop</span>}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-500 font-medium">Est. CO₂ Emissions</td>
                    {comparedOptions.map((o) => (
                      <td key={o.aircraft.aircraft_id} className="p-3 text-emerald-700 font-medium">
                        {o.co2_metrics?.co2_tonnes} tonnes
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-500 font-medium">Total Quote Price</td>
                    {comparedOptions.map((o) => (
                      <td key={o.aircraft.aircraft_id} className="p-3 font-luxury font-bold text-lg text-slate-900">
                        {formatMoney(o.pricing.total_price, currency)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3"></td>
                    {comparedOptions.map((o) => (
                      <td key={o.aircraft.aircraft_id} className="p-3">
                        <button
                          type="button"
                          onClick={() => {
                            setShowCompareModal(false);
                            handleBookMission(o);
                          }}
                          className="px-4 py-2 rounded-xl cobalt-btn font-bold text-[11px] uppercase tracking-wider"
                        >
                          Request This Jet
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
