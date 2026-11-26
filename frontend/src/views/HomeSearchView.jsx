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
  Sparkles
} from 'lucide-react';
import AirportSearchInput from '../components/AirportSearchInput';
import FlightRouteMap from '../components/FlightRouteMap';
import { api, formatMoney } from '../api';

const CONCIERGE_ADDONS = [
  "VIP Chauffeur Tarmac Transfer",
  "Gourmet Catering & Sommelier Bar",
  "High-Speed Ka-Band Wi-Fi",
  "Pet-Friendly Cabin Prep",
];

export default function HomeSearchView({
  onNavigateToClient,
  preselectedAircraft,
  onClearPreselectedAircraft,
  currency = "USD"
}) {
  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [tripType, setTripType] = useState('one-way'); // 'one-way' | 'round-trip'
  const [departureDate, setDepartureDate] = useState('2026-12-15 10:00');
  const [returnDate, setReturnDate] = useState('2026-12-19 16:00');
  const [passengers, setPassengers] = useState(4);
  const [preferredCategory, setPreferredCategory] = useState('All');
  const [selectedAddons, setSelectedAddons] = useState([]);

  // Results & Calculation
  const [quoteResults, setQuoteResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Selected Option, Comparison & Booking
  const [selectedOption, setSelectedOption] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [submittingRequest, setSubmittingRequest] = useState(false);

  // Filter & Sort state for results
  const [maxHourlyRate, setMaxHourlyRate] = useState(15000);
  const [sortBy, setSortBy] = useState('price'); // 'price' | 'time' | 'seats'

  useEffect(() => {
    const loadDefaultRoute = async () => {
      try {
        const airports = await api.searchAirports("TEB");
        const destAirports = await api.searchAirports("OPF");
        if (airports.length > 0) setOrigin(airports[0]);
        if (destAirports.length > 0) setDestination(destAirports[0]);
      } catch (e) {
        console.error(e);
      }
    };
    loadDefaultRoute();
  }, []);

  // Auto-calculate when coming from Fleet Catalog "Quote This Jet"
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
        commission_rate: 0.12,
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
    setSubmittingRequest(true);
    setError(null);
    try {
      const addonNote = selectedAddons.length > 0 ? ` Concierge: ${selectedAddons.join(', ')}.` : '';
      const reqRes = await api.createCharterRequest({
        origin_airport_id: origin.airport_id,
        destination_airport_id: destination.airport_id,
        departure_at: departureDate,
        return_at: tripType === 'round-trip' ? returnDate : null,
        passenger_count: passengers,
        preferred_category: option.aircraft.category,
        notes: `${tripType === 'round-trip' ? 'Round-Trip' : 'One-Way'} selection: ${option.aircraft.model} (${option.aircraft.tail_number}). Quoted Total: $${option.pricing.total_price.toLocaleString()}.${addonNote}`
      });

      await api.createQuote({
        request_id: reqRes.request_id,
        aircraft_id: option.aircraft.aircraft_id,
        commission_rate: 0.12,
        status: "approved",
        round_trip: tripType === 'round-trip',
      });

      setBookingSuccess({
        request_id: reqRes.request_id,
        aircraft: option.aircraft,
        total_price: option.pricing.total_price
      });
    } catch (err) {
      setError(err.message || "Failed to submit booking mission. Ensure your active role is Client.");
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
    <div className="space-y-10 pb-16">
      
      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden border border-gold-500/30 shadow-2xl bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 p-6 sm:p-12">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gold-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/30 text-gold-400 text-xs font-semibold uppercase tracking-wider mb-4">
            <Shield className="w-3.5 h-3.5" /> Direct Operator Fleet &amp; Instant Haversine Pricing
          </div>
          <h1 className="text-3xl sm:text-5xl font-luxury font-bold text-white tracking-wide leading-tight">
            Seamless Private Jet Charter <span className="gold-gradient-text">On Demand</span>
          </h1>
          <p className="mt-4 text-slate-300 text-sm sm:text-base leading-relaxed">
            Connect directly with verified Part 135 air operators. Compute real-time great-circle distance,
            flight-time estimations, transparent broker commissions, and Dijkstra multi-stop refueling routes.
          </p>
        </div>

        {/* Preselected Jet Banner */}
        {preselectedAircraft && (
          <div className="mt-6 bg-gold-500/10 border border-gold-500/40 rounded-xl px-4 py-2.5 flex items-center justify-between text-xs">
            <span className="text-gold-300 font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-gold-400" />
              Quoting pre-selected aircraft: <strong className="text-white">{preselectedAircraft.model} ({preselectedAircraft.tail_number})</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                if (onClearPreselectedAircraft) onClearPreselectedAircraft();
                runCalculation(origin, destination, null);
              }}
              className="text-gold-400 hover:underline font-semibold"
            >
              Show All Fleet Options
            </button>
          </div>
        )}

        {/* Airport Search Widget */}
        <form onSubmit={handleCalculate} className="mt-6 bg-navy-900/90 border border-gold-500/40 rounded-2xl p-5 shadow-2xl backdrop-blur-md space-y-4">
          {/* Trip Type Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg bg-navy-950 p-1 border border-navy-800 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setTripType('one-way')}
                className={`px-3.5 py-1.5 rounded-md transition ${
                  tripType === 'one-way' ? 'gold-gradient-bg text-navy-950 font-bold' : 'text-slate-300 hover:text-white'
                }`}
              >
                One-Way Charter
              </button>
              <button
                type="button"
                onClick={() => setTripType('round-trip')}
                className={`px-3.5 py-1.5 rounded-md transition ${
                  tripType === 'round-trip' ? 'gold-gradient-bg text-navy-950 font-bold' : 'text-slate-300 hover:text-white'
                }`}
              >
                Round-Trip
              </button>
            </div>

            {/* Concierge Add-ons */}
            <div className="flex flex-wrap items-center gap-1.5">
              {CONCIERGE_ADDONS.map((addon) => {
                const active = selectedAddons.includes(addon);
                return (
                  <button
                    key={addon}
                    type="button"
                    onClick={() => toggleAddon(addon)}
                    className={`px-2.5 py-1 rounded-full text-[11px] border transition ${
                      active
                        ? 'bg-gold-500/20 border-gold-400 text-gold-300 font-semibold'
                        : 'bg-navy-950/60 border-navy-800 text-slate-400 hover:text-slate-200'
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
            
            {/* Origin Airport */}
            <div className="md:col-span-3">
              <AirportSearchInput
                label="Origin (Departure)"
                placeholder="Airport, IATA or City..."
                value={origin}
                onSelect={setOrigin}
                isOrigin={true}
              />
            </div>

            {/* Swap Button */}
            <div className="md:col-span-1 flex justify-center pb-1">
              <button
                type="button"
                onClick={handleSwapAirports}
                title="Swap Origin & Destination"
                className="p-2.5 rounded-lg bg-navy-950 border border-navy-700 hover:border-gold-500 text-gold-400 transition active:scale-95"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
            </div>

            {/* Destination Airport */}
            <div className="md:col-span-3">
              <AirportSearchInput
                label="Destination (Arrival)"
                placeholder="Airport, IATA or City..."
                value={destination}
                onSelect={setDestination}
                isOrigin={false}
              />
            </div>

            {/* Dates */}
            <div className={tripType === 'round-trip' ? 'md:col-span-2' : 'md:col-span-2'}>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-gold-400" />
                {tripType === 'round-trip' ? 'Departure' : 'Departure Date'}
              </label>
              <input
                type="text"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                placeholder="YYYY-MM-DD HH:mm"
                className="w-full bg-navy-950/80 border border-navy-700 focus:border-gold-500 rounded-lg py-2.5 px-3 text-sm text-slate-100 focus:outline-none"
              />
            </div>

            {tripType === 'round-trip' && (
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                  Return Date
                </label>
                <input
                  type="text"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  placeholder="YYYY-MM-DD HH:mm"
                  className="w-full bg-navy-950/80 border border-navy-700 focus:border-gold-500 rounded-lg py-2.5 px-3 text-sm text-slate-100 focus:outline-none"
                />
              </div>
            )}

            {/* Passengers & Calculate Button */}
            <div className={`${tripType === 'round-trip' ? 'md:col-span-12 lg:col-span-12' : 'md:col-span-3'} flex gap-2`}>
              <div className="w-24">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-gold-400" />
                  Pax
                </label>
                <input
                  type="number"
                  min="1"
                  max="19"
                  value={passengers}
                  onChange={(e) => setPassengers(parseInt(e.target.value, 10) || 1)}
                  className="w-full bg-navy-950/80 border border-navy-700 focus:border-gold-500 rounded-lg py-2.5 px-2 text-sm text-center text-slate-100 focus:outline-none"
                />
              </div>

              <div className="flex-1">
                <label className="block text-xs text-transparent mb-1.5 select-none">Action</label>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-lg gold-gradient-bg text-navy-950 font-bold text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2 shadow-lg shadow-gold-500/20 disabled:opacity-50"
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

          {/* Quick Route Presets */}
          <div className="pt-3 border-t border-navy-800 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-gold-400 font-semibold text-[11px] uppercase tracking-wider">Quick VIP Routes:</span>
            <button
              type="button"
              onClick={async () => {
                const o = await api.searchAirports("BOM");
                const d = await api.searchAirports("UDR");
                if (o[0]) setOrigin(o[0]);
                if (d[0]) setDestination(d[0]);
              }}
              className="px-2.5 py-1 rounded-md bg-navy-800 hover:bg-navy-700 text-emerald-300 transition"
            >
              Mumbai (BOM) ➔ Udaipur (UDR)
            </button>
            <button
              type="button"
              onClick={async () => {
                const o = await api.searchAirports("DEL");
                const d = await api.searchAirports("GOI");
                if (o[0]) setOrigin(o[0]);
                if (d[0]) setDestination(d[0]);
              }}
              className="px-2.5 py-1 rounded-md bg-navy-800 hover:bg-navy-700 text-emerald-300 transition"
            >
              Delhi (DEL) ➔ Goa (GOI)
            </button>
            <button
              type="button"
              onClick={async () => {
                const o = await api.searchAirports("TEB");
                const d = await api.searchAirports("OPF");
                if (o[0]) setOrigin(o[0]);
                if (d[0]) setDestination(d[0]);
              }}
              className="px-2.5 py-1 rounded-md bg-navy-800 hover:bg-navy-700 text-slate-300 transition"
            >
              New York (TEB) ➔ Miami (OPF)
            </button>
            <button
              type="button"
              onClick={async () => {
                const o = await api.searchAirports("LTN");
                const d = await api.searchAirports("NCE");
                if (o[0]) setOrigin(o[0]);
                if (d[0]) setDestination(d[0]);
              }}
              className="px-2.5 py-1 rounded-md bg-navy-800 hover:bg-navy-700 text-slate-300 transition"
            >
              London (LTN) ➔ Nice (NCE)
            </button>
            <button
              type="button"
              onClick={async () => {
                const o = await api.searchAirports("TEB");
                const d = await api.searchAirports("LTN");
                if (o[0]) setOrigin(o[0]);
                if (d[0]) setDestination(d[0]);
              }}
              className="px-2.5 py-1 rounded-md bg-navy-800 hover:bg-navy-700 text-amber-300 transition"
            >
              NY (TEB) ➔ London (LTN) <span className="text-[10px] text-amber-400 font-bold">[Fuel-Stop]</span>
            </button>
          </div>
        </form>

      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-4 rounded-xl text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-400 font-bold text-xs hover:underline">Dismiss</button>
        </div>
      )}

      {/* Booking Success Banner */}
      {bookingSuccess && (
        <div className="glass-panel-glow border-emerald-500/50 p-6 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/40">
              <CheckCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-luxury font-bold text-white text-lg">Charter Mission Request Created!</h3>
              <p className="text-slate-300 text-xs">
                Request #REQ-{bookingSuccess.request_id} for {bookingSuccess.aircraft.model} has been submitted and quoted at {formatMoney(bookingSuccess.total_price, currency)}.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateToClient()}
            className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-navy-950 font-bold text-xs uppercase tracking-wider transition flex items-center gap-2"
          >
            Open Client Portal <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Flight Path Map & Mission Overview */}
      {origin && destination && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-luxury font-bold text-xl text-slate-100 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-gold-400 inline-block"></span>
              Flight Mission Path &amp; Great-Circle Routing
            </h2>
            {quoteResults && (
              <span className="text-xs text-gold-400 font-mono">
                Direct Great-Circle: {quoteResults.direct_distance_nm.toLocaleString()} Nautical Miles
              </span>
            )}
          </div>

          <FlightRouteMap
            origin={origin}
            destination={destination}
            fuelStops={selectedOption?.fuel_stops || []}
            distanceNm={selectedOption?.route_distance_nm || quoteResults?.direct_distance_nm || 0}
            flightTimeHours={selectedOption?.flight_time_hours || 0}
          />
        </div>
      )}

      {/* Calculated Aircraft Quotes */}
      {quoteResults && (
        <div className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-navy-800 pb-4">
            <div>
              <h2 className="font-luxury font-bold text-2xl text-slate-100">
                Available Aircraft &amp; Instant Quotes
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Showing {filteredOptions.length} {tripType === 'round-trip' ? 'round-trip' : 'one-way'} options
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Compare Trigger */}
              {compareIds.length >= 2 && (
                <button
                  type="button"
                  onClick={() => setShowCompareModal(true)}
                  className="px-3.5 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-300 text-xs font-bold flex items-center gap-1.5 hover:bg-sky-500/30 transition"
                >
                  <Scale className="w-3.5 h-3.5" /> Compare ({compareIds.length})
                </button>
              )}

              {/* Max Rate Slider */}
              <div className="flex items-center gap-2 bg-navy-950 border border-navy-800 rounded-lg px-3 py-1.5 text-xs">
                <span className="text-slate-400">Max/hr:</span>
                <input
                  type="range"
                  min="3000"
                  max="15000"
                  step="500"
                  value={maxHourlyRate}
                  onChange={(e) => setMaxHourlyRate(parseInt(e.target.value, 10))}
                  className="w-24 accent-gold-500 cursor-pointer"
                />
                <span className="text-gold-400 font-mono font-bold">
                  {maxHourlyRate >= 15000 ? 'Any' : formatMoney(maxHourlyRate, currency)}
                </span>
              </div>

              {/* Sort Dropdown */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-navy-950 border border-navy-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-gold-500"
              >
                <option value="price">Sort: Lowest Price</option>
                <option value="time">Sort: Fastest Flight</option>
                <option value="seats">Sort: Largest Cabin</option>
              </select>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {['All', 'Light Jet', 'Midsize Jet', 'Super Midsize', 'Heavy Jet', 'Ultra Long Range', 'Turboprop'].map(cat => (
              <button
                key={cat}
                onClick={() => setPreferredCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  preferredCategory === cat
                    ? 'bg-gold-500 text-navy-950 font-bold'
                    : 'bg-navy-800 text-slate-300 hover:bg-navy-750'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredOptions.map((opt) => {
              const isSelected = selectedOption?.aircraft.aircraft_id === opt.aircraft.aircraft_id;
              const isCompared = compareIds.includes(opt.aircraft.aircraft_id);
              const hasFuelStop = opt.fuel_stops_required;

              return (
                <div
                  key={opt.aircraft.aircraft_id}
                  onClick={() => setSelectedOption(opt)}
                  className={`group rounded-2xl overflow-hidden border transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'glass-panel-glow border-gold-500 scale-[1.01]'
                      : 'bg-navy-950/80 border-navy-800 hover:border-gold-500/50'
                  }`}
                >
                  <div>
                    {/* Aircraft Image */}
                    <div className="relative h-44 overflow-hidden bg-navy-900">
                      <img
                        src={opt.aircraft.image_url || "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=800&q=80"}
                        alt={opt.aircraft.model}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-black/30" />
                      
                      <div className="absolute top-3 left-3 bg-navy-950/80 backdrop-blur-md px-2.5 py-1 rounded-md border border-gold-500/30 text-[11px] font-bold text-gold-400 uppercase tracking-wider">
                        {opt.aircraft.category}
                      </div>

                      <div className="absolute top-3 right-3 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => toggleCompare(e, opt.aircraft.aircraft_id)}
                          className={`px-2 py-1 rounded-md text-[10px] font-bold border backdrop-blur-md transition ${
                            isCompared
                              ? 'bg-sky-500 text-navy-950 border-sky-300'
                              : 'bg-navy-950/80 text-slate-200 border-white/20 hover:border-sky-400'
                          }`}
                        >
                          {isCompared ? '✓ Compare' : '+ Compare'}
                        </button>
                      </div>

                      {hasFuelStop && (
                        <div className="absolute bottom-3 left-3 bg-amber-500/90 text-navy-950 font-bold text-[10px] px-2.5 py-1 rounded-md flex items-center gap-1 shadow-lg">
                          <Fuel className="w-3 h-3" />
                          {opt.fuel_stops.length > 1
                            ? `${opt.fuel_stops.length} Stops: ${opt.fuel_stops.map(s => s.iata_code || s.icao_code).join(' → ')}`
                            : `Tech Stop: ${opt.fuel_stops[0]?.iata_code || opt.fuel_stops[0]?.icao_code}`}
                        </div>
                      )}
                    </div>

                    {/* Aircraft Body Details */}
                    <div className="p-5 space-y-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-luxury font-bold text-lg text-white group-hover:text-gold-300 transition">
                            {opt.aircraft.model}
                          </h3>
                          <span className="text-[10px] font-mono text-slate-400">{opt.aircraft.tail_number}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                          {opt.aircraft.amenities}
                        </p>
                      </div>

                      {/* Flight Specs Grid */}
                      <div className="grid grid-cols-3 gap-2 bg-navy-900/60 p-3 rounded-xl border border-navy-800 text-center text-xs">
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase">Seats</span>
                          <span className="font-bold text-slate-200">{opt.aircraft.seats} Guests</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase">Flight Time</span>
                          <span className="font-bold text-gold-400">
                            {Math.floor(opt.flight_time_hours)}h {Math.round((opt.flight_time_hours % 1) * 60)}m
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase">Cruise</span>
                          <span className="font-bold text-slate-200">{opt.aircraft.speed_knots} kt</span>
                        </div>
                      </div>

                      {/* CO2 Sustainability Pill */}
                      {opt.co2_metrics && (
                        <div className="flex items-center justify-between text-[11px] bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-1.5 text-emerald-300">
                          <span className="flex items-center gap-1.5">
                            <Leaf className="w-3.5 h-3.5 text-emerald-400" />
                            Est. {opt.co2_metrics.co2_tonnes}t CO₂ ({opt.co2_metrics.fuel_gallons} gal)
                          </span>
                          <span className="font-mono text-emerald-400">
                            Offset: {formatMoney(opt.co2_metrics.offset_cost_usd, currency)}
                          </span>
                        </div>
                      )}

                      {/* Pricing Breakdown */}
                      <div className="border-t border-navy-800 pt-3 space-y-1.5 text-xs">
                        <div className="flex justify-between text-slate-400">
                          <span>Flight Ops ({opt.flight_time_hours.toFixed(2)}h @ {formatMoney(opt.aircraft.hourly_rate, currency)}/h):</span>
                          <span>{formatMoney(opt.pricing.flight_cost, currency)}</span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>Landing, FBO &amp; Crew Allowances:</span>
                          <span>{formatMoney(opt.pricing.landing_handling_fee + opt.pricing.crew_allowance, currency)}</span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>Brokerage Management (12%):</span>
                          <span className="text-gold-400">{formatMoney(opt.pricing.commission_amount, currency)}</span>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Card Footer with Total & Action Button */}
                  <div className="p-5 pt-0">
                    <div className="border-t border-navy-800 pt-3 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                          {tripType === 'round-trip' ? 'Round-Trip Total' : 'Total Guaranteed Quote'}
                        </span>
                        <span className="font-luxury font-bold text-xl gold-gradient-text">
                          {formatMoney(opt.pricing.total_price, currency)}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={submittingRequest}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleBookMission(opt);
                        }}
                        className="px-4 py-2 rounded-lg gold-gradient-bg text-navy-950 font-bold text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all shadow-md"
                      >
                        Book Mission
                      </button>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Side-by-Side Aircraft Comparison Modal */}
      {showCompareModal && comparedOptions.length >= 2 && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-navy-950 border border-gold-500/40 rounded-2xl max-w-4xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-navy-800 pb-3">
              <h3 className="font-luxury font-bold text-xl text-white flex items-center gap-2">
                <Scale className="w-5 h-5 text-sky-400" /> Side-by-Side Jet Comparison
              </h3>
              <button onClick={() => setShowCompareModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-navy-800 text-slate-400 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="p-3">Specification</th>
                    {comparedOptions.map((o) => (
                      <th key={o.aircraft.aircraft_id} className="p-3 text-white font-luxury text-sm">
                        {o.aircraft.model}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-850">
                  <tr>
                    <td className="p-3 text-slate-400">Category</td>
                    {comparedOptions.map((o) => (
                      <td key={o.aircraft.aircraft_id} className="p-3 text-gold-400 font-semibold">{o.aircraft.category}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-400">Passenger Capacity</td>
                    {comparedOptions.map((o) => (
                      <td key={o.aircraft.aircraft_id} className="p-3 text-white font-bold">{o.aircraft.seats} Guests</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-400">Max Range / Cruise</td>
                    {comparedOptions.map((o) => (
                      <td key={o.aircraft.aircraft_id} className="p-3 text-slate-200">
                        {o.aircraft.range_nm.toLocaleString()} NM • {o.aircraft.speed_knots} kts
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-400">Est. Flight Time</td>
                    {comparedOptions.map((o) => (
                      <td key={o.aircraft.aircraft_id} className="p-3 text-white font-semibold">
                        {Math.floor(o.flight_time_hours)}h {Math.round((o.flight_time_hours % 1) * 60)}m
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-400">Fuel Stops Required</td>
                    {comparedOptions.map((o) => (
                      <td key={o.aircraft.aircraft_id} className="p-3">
                        {o.fuel_stops_required
                          ? <span className="text-amber-400 font-semibold">{o.fuel_stops.map(s => s.iata_code || s.icao_code).join(' → ')}</span>
                          : <span className="text-emerald-400 font-semibold">Non-Stop</span>}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-400">Est. CO₂ Emissions</td>
                    {comparedOptions.map((o) => (
                      <td key={o.aircraft.aircraft_id} className="p-3 text-emerald-300">
                        {o.co2_metrics?.co2_tonnes} tonnes
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 text-slate-400">Total Quote Price</td>
                    {comparedOptions.map((o) => (
                      <td key={o.aircraft.aircraft_id} className="p-3 font-luxury font-bold text-base gold-gradient-text">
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
                          className="px-3.5 py-2 rounded-lg gold-gradient-bg text-navy-950 font-bold text-[11px] uppercase tracking-wider"
                        >
                          Book This Jet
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
