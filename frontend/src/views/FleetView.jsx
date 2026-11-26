import React, { useState, useEffect } from 'react';
import {
  Plane,
  Users,
  Gauge,
  Navigation,
  Luggage,
  Sparkles,
  ArrowRight,
  Filter
} from 'lucide-react';
import { api, formatMoney } from '../api';

export default function FleetView({ onSelectJetForQuote, currency = "USD" }) {
  const [aircraftList, setAircraftList] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [category, setCategory] = useState('All');
  const [minSeats, setMinSeats] = useState(0);
  const [maxHourlyRate, setMaxHourlyRate] = useState(15000);
  const [minRange, setMinRange] = useState(0);

  useEffect(() => {
    loadFleet();
  }, [category, minSeats, maxHourlyRate, minRange]);

  const loadFleet = async () => {
    setLoading(true);
    try {
      const data = await api.getAircraft({
        category: category !== 'All' ? category : undefined,
        seats: minSeats > 0 ? minSeats : undefined,
        max_hourly_rate: maxHourlyRate < 15000 ? maxHourlyRate : undefined,
        min_range: minRange > 0 ? minRange : undefined
      });
      setAircraftList(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      
      {/* Header */}
      <div className="border-b border-navy-800 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-gold-400 font-mono text-xs uppercase tracking-widest font-semibold block mb-1">
            Global Fleet Operations
          </span>
          <h1 className="text-3xl font-luxury font-bold text-white tracking-wide">
            Executive Aircraft Catalog
          </h1>
          <p className="text-slate-300 text-sm mt-1 max-w-2xl">
            Explore our curated global charter fleet spanning high-performance Turboprops, Midsize executive jets, 
            and intercontinental Ultra-Long-Range flagships.
          </p>
        </div>

        <div className="text-right">
          <div className="text-xs text-slate-400 uppercase tracking-wider">Active Fleet Size</div>
          <div className="text-2xl font-luxury font-bold gold-gradient-text">{aircraftList.length} Aircraft</div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-navy-950 border border-gold-500/20 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-400">
          <Filter className="w-4 h-4" /> Filter Aircraft Catalog
        </div>

        {/* Categories Bar */}
        <div className="flex flex-wrap gap-2">
          {['All', 'Light Jet', 'Midsize Jet', 'Super Midsize', 'Heavy Jet', 'Ultra Long Range', 'Turboprop'].map(cat => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                category === cat
                  ? 'gold-gradient-bg text-navy-950 font-bold'
                  : 'bg-navy-900 text-slate-300 hover:bg-navy-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Sliders Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2 border-t border-navy-850">
          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Minimum Passenger Seats:</span>
              <span className="font-bold text-gold-400">{minSeats === 0 ? 'Any' : `${minSeats}+ Guests`}</span>
            </div>
            <input
              type="range"
              min="0"
              max="16"
              value={minSeats}
              onChange={(e) => setMinSeats(parseInt(e.target.value))}
              className="w-full accent-gold-500 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Max Hourly Rate (USD):</span>
              <span className="font-bold text-gold-400">
                {maxHourlyRate >= 15000 ? 'Any Rate' : `$${maxHourlyRate.toLocaleString()} / hr`}
              </span>
            </div>
            <input
              type="range"
              min="2000"
              max="15000"
              step="500"
              value={maxHourlyRate}
              onChange={(e) => setMaxHourlyRate(parseInt(e.target.value))}
              className="w-full accent-gold-500 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Minimum Range (NM):</span>
              <span className="font-bold text-gold-400">{minRange === 0 ? 'Any' : `${minRange.toLocaleString()} NM`}</span>
            </div>
            <input
              type="range"
              min="0"
              max="8000"
              step="500"
              value={minRange}
              onChange={(e) => setMinRange(parseInt(e.target.value))}
              className="w-full accent-gold-500 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Grid of Aircraft */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 animate-pulse font-luxury text-lg">
          Loading executive fleet catalog...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {aircraftList.map((jet) => (
            <div
              key={jet.aircraft_id}
              className="group bg-navy-950/80 border border-navy-800 hover:border-gold-500/50 rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                {/* Photo & Badge */}
                <div className="relative h-52 overflow-hidden bg-navy-900">
                  <img
                    src={jet.image_url || "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=800&q=80"}
                    alt={jet.model}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-black/40" />

                  <div className="absolute top-3 left-3 bg-navy-950/90 backdrop-blur-md px-3 py-1 rounded-md border border-gold-500/30 text-xs font-bold text-gold-400 uppercase tracking-wider">
                    {jet.category}
                  </div>

                  <div className="absolute top-3 right-3 bg-navy-950/90 backdrop-blur-md px-2.5 py-1 rounded-md border border-white/20 text-xs font-mono text-slate-200">
                    {jet.tail_number}
                  </div>

                  {jet.home_city && (
                    <div className="absolute bottom-3 left-3 text-[11px] text-slate-300 bg-black/60 px-2.5 py-1 rounded-md backdrop-blur-sm">
                      Base: <span className="font-semibold text-white">{jet.home_city} ({jet.home_iata})</span>
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="p-6 space-y-5">
                  <div>
                    <h3 className="font-luxury font-bold text-xl text-white group-hover:text-gold-300 transition">
                      {jet.model}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Operated by: <span className="text-slate-300 font-semibold">{jet.operator_company || jet.operator_name || 'Skyline Aviation'}</span>
                    </p>
                  </div>

                  {/* Specs Matrix */}
                  <div className="grid grid-cols-2 gap-3 bg-navy-900/60 p-3.5 rounded-xl border border-navy-800 text-xs">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-gold-400" />
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase">Passenger Capacity</div>
                        <div className="font-bold text-slate-200">{jet.seats} Passengers</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Navigation className="w-4 h-4 text-gold-400" />
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase">Max Certified Range</div>
                        <div className="font-bold text-slate-200">{jet.range_nm.toLocaleString()} NM</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Gauge className="w-4 h-4 text-gold-400" />
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase">Cruise Speed</div>
                        <div className="font-bold text-slate-200">{jet.speed_knots} Knots</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Luggage className="w-4 h-4 text-gold-400" />
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase">Baggage Volume</div>
                        <div className="font-bold text-slate-200">{jet.baggage_capacity_cuft} cu ft</div>
                      </div>
                    </div>
                  </div>

                  {/* Amenities */}
                  <div className="text-xs text-slate-300 flex items-start gap-2 bg-navy-900/30 p-2.5 rounded-lg border border-navy-850">
                    <Sparkles className="w-4 h-4 text-gold-400 flex-shrink-0 mt-0.5" />
                    <span className="line-clamp-2 leading-relaxed">{jet.amenities}</span>
                  </div>

                </div>
              </div>

              {/* Price & Charter Button */}
              <div className="p-6 pt-0">
                <div className="border-t border-navy-800 pt-4 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 tracking-wider block">Base Hourly Rate</span>
                    <span className="font-luxury font-bold text-xl gold-gradient-text">
                      {formatMoney(jet.hourly_rate, currency)} <span className="text-xs font-sans text-slate-400 font-normal">/ hr</span>
                    </span>
                  </div>

                  <button
                    onClick={() => onSelectJetForQuote(jet)}
                    className="px-4 py-2 rounded-lg gold-gradient-bg text-navy-950 font-bold text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all flex items-center gap-1.5 shadow-md shadow-gold-500/10"
                  >
                    Quote This Jet <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  );
}
