import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Users,
  Search,
  Fuel,
  Clock,
  Shield,
  ArrowRight,
  CheckCircle,
  FileText,
  SlidersHorizontal
} from 'lucide-react';
import AirportSearchInput from '../components/AirportSearchInput';
import FlightRouteMap from '../components/FlightRouteMap';
import { api } from '../api';

export default function HomeSearchView({ onNavigateToClient, onSelectAircraftQuote }) {
  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [departureDate, setDepartureDate] = useState('2026-12-15 10:00');
  const [passengers, setPassengers] = useState(4);
  const [preferredCategory, setPreferredCategory] = useState('All');
  
  // Results & Calculation
  const [quoteResults, setQuoteResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Selected Option for Booking
  const [selectedOption, setSelectedOption] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [submittingRequest, setSubmittingRequest] = useState(false);

  // Filter state for results
  const [maxHourlyRate, setMaxHourlyRate] = useState(15000);

  // Initial popular route demo: Teterboro (KTEB) to Miami-Opa Locka (KOPF)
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

  const handleCalculate = async (e) => {
    if (e) e.preventDefault();
    if (!origin || !destination) {
      setError("Please select both origin and destination airports.");
      return;
    }
    if (origin.airport_id === destination.airport_id) {
      setError("Origin and destination cannot be identical.");
      return;
    }

    setError(null);
    setLoading(true);
    setBookingSuccess(null);
    try {
      const data = await api.calculateQuote({
        origin_airport_id: origin.airport_id,
        destination_airport_id: destination.airport_id,
        passenger_count: passengers,
        commission_rate: 0.12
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

  const handleBookMission = async (option) => {
    setSubmittingRequest(true);
    try {
      // 1. Create Charter Request
      const reqRes = await api.createCharterRequest({
        origin_airport_id: origin.airport_id,
        destination_airport_id: destination.airport_id,
        departure_at: departureDate,
        passenger_count: passengers,
        preferred_category: option.aircraft.category,
        notes: `Instant Quote selection: ${option.aircraft.model} (${option.aircraft.tail_number}). Calculated Total: $${option.pricing.total_price.toLocaleString()}`
      });

      // 2. Automatically generate the quote for this request so client can immediately view and accept
      await api.createQuote({
        request_id: reqRes.request_id,
        aircraft_id: option.aircraft.aircraft_id,
        commission_rate: 0.12,
        status: "approved"
      });

      setBookingSuccess({
        request_id: reqRes.request_id,
        aircraft: option.aircraft,
        total_price: option.pricing.total_price
      });
    } catch (err) {
      setError(err.message || "Failed to submit booking mission");
    } finally {
      setSubmittingRequest(false);
    }
  };

  const filteredOptions = (quoteResults?.options || []).filter(opt => {
    if (preferredCategory !== 'All' && opt.aircraft.category !== preferredCategory) return false;
    if (opt.aircraft.hourly_rate > maxHourlyRate) return false;
    return true;
  });

  return (
    <div className="space-y-10 pb-16">
      
      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden border border-gold-500/30 shadow-2xl bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 p-8 sm:p-12">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gold-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/30 text-gold-400 text-xs font-semibold uppercase tracking-wider mb-4">
            <Shield className="w-3.5 h-3.5" /> Direct Operator Fleet & Instant Haversine Pricing
          </div>
          <h1 className="text-3xl sm:text-5xl font-luxury font-bold text-white tracking-wide leading-tight">
            Seamless Private Jet Charter <span className="gold-gradient-text">On Demand</span>
          </h1>
          <p className="mt-4 text-slate-300 text-sm sm:text-base leading-relaxed">
            Connect directly with verified Part 135 air operators. Compute real-time great-circle distance, 
            flight-time estimations, transparent broker commissions, and automated technical fuel-stop routing.
          </p>
        </div>

        {/* Airport Search Widget */}
        <form onSubmit={handleCalculate} className="mt-8 bg-navy-900/90 border border-gold-500/40 rounded-2xl p-5 shadow-2xl backdrop-blur-md">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            
            {/* Origin Airport */}
            <div className="md:col-span-1">
              <AirportSearchInput
                label="Origin (Departure)"
                placeholder="Airport or City..."
                value={origin}
                onSelect={setOrigin}
                isOrigin={true}
              />
            </div>

            {/* Destination Airport */}
            <div className="md:col-span-1">
              <AirportSearchInput
                label="Destination (Arrival)"
                placeholder="Airport or City..."
                value={destination}
                onSelect={setDestination}
                isOrigin={false}
              />
            </div>

            {/* Departure Date */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-gold-400" />
                Departure Date & Time
              </label>
              <input
                type="text"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                placeholder="YYYY-MM-DD HH:mm"
                className="w-full bg-navy-950/80 border border-navy-700 focus:border-gold-500 rounded-lg py-2.5 px-3.5 text-sm text-slate-100 focus:outline-none"
              />
            </div>

            {/* Passengers & Calculate Button */}
            <div className="flex gap-2">
              <div className="w-1/3">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-gold-400" />
                  Pax
                </label>
                <input
                  type="number"
                  min="1"
                  max="19"
                  value={passengers}
                  onChange={(e) => setPassengers(parseInt(e.target.value) || 1)}
                  className="w-full bg-navy-950/80 border border-navy-700 focus:border-gold-500 rounded-lg py-2.5 px-3 text-sm text-center text-slate-100 focus:outline-none"
                />
              </div>

              <div className="w-2/3">
                <label className="block text-xs text-transparent mb-1.5">Action</label>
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
          <div className="mt-4 pt-3 border-t border-navy-800 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-gold-400 font-semibold text-[11px] uppercase tracking-wider">Quick VIP Routes:</span>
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
                const o = await api.searchAirports("VNY");
                const d = await api.searchAirports("ASE");
                if (o[0]) setOrigin(o[0]);
                if (d[0]) setDestination(d[0]);
              }}
              className="px-2.5 py-1 rounded-md bg-navy-800 hover:bg-navy-700 text-slate-300 transition"
            >
              Los Angeles (VNY) ➔ Aspen (ASE)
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
              className="px-2.5 py-1 rounded-md bg-navy-800 hover:bg-navy-700 text-slate-300 transition text-amber-300"
            >
              NY (TEB) ➔ London (LTN) <span className="text-[10px] text-amber-400 font-bold">[Long-Haul]</span>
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
                Request #REQ-{bookingSuccess.request_id} for {bookingSuccess.aircraft.model} has been submitted and quoted at ${bookingSuccess.total_price.toLocaleString()}.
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
              Flight Mission Path & Great-Circle Routing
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-navy-800 pb-4">
            <div>
              <h2 className="font-luxury font-bold text-2xl text-slate-100">
                Available Aircraft & Instant Quotes
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Showing {filteredOptions.length} aircraft options sorted by total charter price
              </p>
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
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredOptions.map((opt) => {
              const isSelected = selectedOption?.aircraft.aircraft_id === opt.aircraft.aircraft_id;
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

                      <div className="absolute top-3 right-3 bg-navy-950/80 backdrop-blur-md px-2.5 py-1 rounded-md border border-white/20 text-[11px] font-mono text-slate-200">
                        {opt.aircraft.tail_number}
                      </div>

                      {hasFuelStop && (
                        <div className="absolute bottom-3 left-3 bg-amber-500/90 text-navy-950 font-bold text-[10px] px-2.5 py-1 rounded-md flex items-center gap-1 shadow-lg">
                          <Fuel className="w-3 h-3" /> Tech Fuel Stop: {opt.fuel_stops[0]?.iata_code || opt.fuel_stops[0]?.icao_code}
                        </div>
                      )}
                    </div>

                    {/* Aircraft Body Details */}
                    <div className="p-5 space-y-4">
                      <div>
                        <h3 className="font-luxury font-bold text-lg text-white group-hover:text-gold-300 transition">
                          {opt.aircraft.model}
                        </h3>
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

                      {/* Pricing Breakdown */}
                      <div className="border-t border-navy-800 pt-3 space-y-1.5 text-xs">
                        <div className="flex justify-between text-slate-400">
                          <span>Base Flight Cost ({opt.flight_time_hours.toFixed(2)}h @ ${opt.aircraft.hourly_rate.toLocaleString()}/h):</span>
                          <span>${opt.pricing.flight_cost.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>Landing, FBO & Crew Allowances:</span>
                          <span>${(opt.pricing.landing_handling_fee + opt.pricing.crew_allowance).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>Brokerage Management (12%):</span>
                          <span className="text-gold-400">${opt.pricing.commission_amount.toLocaleString()}</span>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Card Footer with Total & Action Button */}
                  <div className="p-5 pt-0">
                    <div className="border-t border-navy-800 pt-3 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Total Guaranteed Quote</span>
                        <span className="font-luxury font-bold text-xl gold-gradient-text">
                          ${opt.pricing.total_price.toLocaleString()}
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

    </div>
  );
}
