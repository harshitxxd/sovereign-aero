import React, { useState, useEffect } from 'react';
import {
  Users,
  Gauge,
  Navigation,
  Luggage,
  Sparkles,
  ArrowRight,
  Filter,
  MapPin,
  ShieldCheck
} from 'lucide-react';
import { api, formatMoney } from '../api';
import AircraftImage from '../components/AircraftImage';
import Drawer from '../components/ui/Drawer';

export default function FleetView({ onSelectJetForQuote, currency = "USD" }) {
  const [aircraftList, setAircraftList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJet, setSelectedJet] = useState(null);
  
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
      <div className="border-b border-slate-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-blue-700 font-mono text-xs uppercase tracking-widest font-bold block mb-1">
            Global Fleet Operations
          </span>
          <h1 className="text-4xl font-luxury font-bold text-slate-900">
            Executive Aircraft Catalog
          </h1>
          <p className="text-slate-600 text-sm mt-1 max-w-2xl">
            Click any aircraft to inspect its full technical dossier, cabin amenities, and certified range, or quote it directly.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3 text-right shadow-sm">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Active Fleet Size</div>
          <div className="text-2xl font-luxury font-bold text-slate-900">{aircraftList.length} Aircraft</div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="terminal-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
          <Filter className="w-4 h-4" /> Filter Aircraft Catalog
        </div>

        <div className="flex flex-wrap gap-2">
          {['All', 'Light Jet', 'Midsize Jet', 'Super Midsize', 'Heavy Jet', 'Ultra Long Range', 'Turboprop'].map(cat => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                category === cat
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-3 border-t border-slate-200">
          <div>
            <div className="flex justify-between text-xs text-slate-600 mb-1">
              <span>Minimum Passenger Seats:</span>
              <span className="font-bold text-blue-700">{minSeats === 0 ? 'Any' : `${minSeats}+ Guests`}</span>
            </div>
            <input
              type="range"
              min="0"
              max="16"
              value={minSeats}
              onChange={(e) => setMinSeats(parseInt(e.target.value, 10))}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-600 mb-1">
              <span>Max Hourly Rate (USD):</span>
              <span className="font-bold text-blue-700">
                {maxHourlyRate >= 15000 ? 'Any Rate' : `$${maxHourlyRate.toLocaleString()} / hr`}
              </span>
            </div>
            <input
              type="range"
              min="2000"
              max="15000"
              step="500"
              value={maxHourlyRate}
              onChange={(e) => setMaxHourlyRate(parseInt(e.target.value, 10))}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-600 mb-1">
              <span>Minimum Range (NM):</span>
              <span className="font-bold text-blue-700">{minRange === 0 ? 'Any' : `${minRange.toLocaleString()} NM`}</span>
            </div>
            <input
              type="range"
              min="0"
              max="8000"
              step="500"
              value={minRange}
              onChange={(e) => setMinRange(parseInt(e.target.value, 10))}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {[1, 2, 3].map((i) => (
            <div key={i} className="terminal-card rounded-2xl overflow-hidden animate-pulse">
              <div className="h-52 bg-slate-200" />
              <div className="p-6 space-y-4">
                <div className="h-6 bg-slate-200 rounded w-2/3" />
                <div className="h-3 bg-slate-100 rounded w-1/2" />
                <div className="h-24 bg-slate-100 rounded-xl" />
                <div className="h-10 bg-slate-200 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {aircraftList.map((jet) => (
            <div
              key={jet.aircraft_id}
              onClick={() => setSelectedJet(jet)}
              className="group terminal-card rounded-2xl overflow-hidden flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="relative h-52 overflow-hidden bg-slate-100">
                  <AircraftImage
                    src={jet.image_url}
                    alt={jet.model}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/65 via-transparent to-black/20" />

                  <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md px-3 py-1 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-900 uppercase tracking-wider shadow-sm">
                    {jet.category}
                  </div>

                  <div className="absolute top-3 right-3 bg-slate-900/85 backdrop-blur-md px-2.5 py-1 rounded-lg text-xs font-mono text-white">
                    {jet.tail_number}
                  </div>

                  {jet.home_city && (
                    <div className="absolute bottom-3 left-3 text-[11px] text-white bg-slate-900/75 px-2.5 py-1 rounded-lg backdrop-blur-sm">
                      Base: <span className="font-semibold">{jet.home_city} ({jet.home_iata})</span>
                    </div>
                  )}
                </div>

                <div className="p-6 space-y-5">
                  <div>
                    <h3 className="font-luxury font-bold text-2xl text-slate-900 group-hover:text-blue-700 transition">
                      {jet.model}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Operated by:{' '}
                      <span className="text-slate-800 font-semibold">
                        {jet.operator_company || jet.operator_name || 'Skyline Aviation'}
                      </span>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 text-xs">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-blue-600" />
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase font-semibold">Capacity</div>
                        <div className="font-bold text-slate-900">{jet.seats} Passengers</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Navigation className="w-4 h-4 text-blue-600" />
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase font-semibold">Max Range</div>
                        <div className="font-bold text-slate-900 font-mono">{jet.range_nm.toLocaleString()} NM</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Gauge className="w-4 h-4 text-blue-600" />
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase font-semibold">Cruise Speed</div>
                        <div className="font-bold text-slate-900 font-mono">{jet.speed_knots} Knots</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Luggage className="w-4 h-4 text-blue-600" />
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase font-semibold">Baggage</div>
                        <div className="font-bold text-slate-900 font-mono">{jet.baggage_capacity_cuft} cu ft</div>
                      </div>
                    </div>
                  </div>

                  {/* Visual Telemetry Bars */}
                  <div className="space-y-2 text-[10px]">
                    <div>
                      <div className="flex justify-between text-slate-500 font-semibold uppercase mb-1">
                        <span>Range Capability</span>
                        <span className="font-mono text-slate-700">{Math.min(100, Math.round((jet.range_nm / 8000) * 100))}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{ width: `${Math.min(100, Math.round((jet.range_nm / 8000) * 100))}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-slate-500 font-semibold uppercase mb-1">
                        <span>Cruise Performance</span>
                        <span className="font-mono text-slate-700">{Math.min(100, Math.round((jet.speed_knots / 550) * 100))}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gold-500"
                          style={{ width: `${Math.min(100, Math.round((jet.speed_knots / 550) * 100))}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 flex items-start gap-2 bg-gold-50/70 p-2.5 rounded-xl border border-gold-300/40">
                    <Sparkles className="w-4 h-4 text-gold-600 flex-shrink-0 mt-0.5" />
                    <span className="line-clamp-2 leading-relaxed">{jet.amenities}</span>
                  </div>
                </div>
              </div>

              <div className="p-6 pt-0">
                <div className="border-t border-slate-100 pt-4 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase text-slate-500 font-semibold tracking-wider block">Base Hourly Rate</span>
                    <span className="font-luxury font-bold text-2xl text-slate-900">
                      {formatMoney(jet.hourly_rate, currency)}{' '}
                      <span className="text-xs font-sans text-slate-500 font-normal">/ hr</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectJetForQuote(jet);
                    }}
                    className="px-4 py-2.5 rounded-xl cobalt-btn font-bold text-xs uppercase tracking-wider flex items-center gap-1.5"
                  >
                    Quote This Jet <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Aircraft Dossier Slide-Over Drawer */}
      <Drawer
        isOpen={Boolean(selectedJet)}
        onClose={() => setSelectedJet(null)}
        subtitle={selectedJet ? `${selectedJet.category} • ${selectedJet.tail_number}` : ''}
        title={selectedJet?.model || ''}
        footer={
          selectedJet && (
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
                  Base Charter Rate
                </span>
                <span className="font-luxury font-bold text-2xl text-slate-900">
                  {formatMoney(selectedJet.hourly_rate, currency)} <span className="text-xs font-sans font-normal text-slate-500">/ hr</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const jet = selectedJet;
                  setSelectedJet(null);
                  onSelectJetForQuote(jet);
                }}
                className="px-5 py-2.5 rounded-xl cobalt-btn font-bold text-xs uppercase tracking-wider flex items-center gap-1.5"
              >
                Quote This Jet <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )
        }
      >
        {selectedJet && (
          <div className="space-y-5 text-xs">
            <div className="rounded-2xl overflow-hidden border border-slate-200 h-52 bg-slate-100">
              <AircraftImage
                src={selectedJet.image_url}
                alt={selectedJet.model}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-2xl p-4">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">Operator Verification</span>
                <span className="font-bold text-slate-900 text-sm">
                  {selectedJet.operator_company || selectedJet.operator_name || 'Skyline Aviation'}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5" /> Review Status
              </span>
            </div>

            {selectedJet.home_city && (
              <div className="flex items-center gap-2 text-slate-700 bg-blue-50/60 border border-blue-200 rounded-xl px-4 py-2.5">
                <MapPin className="w-4 h-4 text-blue-600" />
                <span>
                  Home FBO Base: <strong>{selectedJet.home_city} ({selectedJet.home_iata})</strong>
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 bg-white border border-slate-200 rounded-2xl p-4">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Passenger Capacity</span>
                <span className="font-bold text-slate-900 text-sm">{selectedJet.seats} Guests</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Certified Range</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{selectedJet.range_nm.toLocaleString()} NM</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">True Cruise Speed</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{selectedJet.speed_knots} Knots</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Baggage Volume</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{selectedJet.baggage_capacity_cuft} cu ft</span>
              </div>
            </div>

            <div className="bg-gold-50/70 border border-gold-300/50 rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-gold-700 mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Cabin &amp; Avionics
              </div>
              <p className="text-slate-700 leading-relaxed">{selectedJet.amenities}</p>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
