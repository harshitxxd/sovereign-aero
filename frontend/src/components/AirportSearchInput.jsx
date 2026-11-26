import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, PlaneTakeoff, PlaneLanding, X } from 'lucide-react';
import { api } from '../api';

export default function AirportSearchInput({
  label = "Airport",
  placeholder = "Search IATA, ICAO, city...",
  value,
  onSelect,
  isOrigin = true,
  disabled = false
}) {
  const [query, setQuery] = useState(value ? `${value.city} (${value.iata_code || value.icao_code})` : "");
  const [results, setResults] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (value) {
      setQuery(`${value.city} (${value.iata_code || value.icao_code})`);
    } else {
      setQuery("");
    }
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = async (text) => {
    setQuery(text);
    if (!text || text.trim().length === 0) {
      setResults([]);
      setIsOpen(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api.searchAirports(text);
      setResults(data);
      setIsOpen(true);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (airport) => {
    setQuery(`${airport.city} (${airport.iata_code || airport.icao_code})`);
    setIsOpen(false);
    onSelect(airport);
  };

  const clearSelection = (e) => {
    e.stopPropagation();
    setQuery("");
    onSelect(null);
    setResults([]);
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5 flex items-center gap-1.5">
        {isOrigin ? (
          <PlaneTakeoff className="w-3.5 h-3.5 text-gold-400" />
        ) : (
          <PlaneLanding className="w-3.5 h-3.5 text-emerald-400" />
        )}
        {label}
      </label>

      <div className="relative flex items-center">
        <input
          type="text"
          value={query}
          disabled={disabled}
          onChange={(e) => handleSearch(e.target.value)}
          onFocus={() => {
            if (!query) handleSearch(" ");
            else setIsOpen(true);
          }}
          placeholder={placeholder}
          className="w-full bg-navy-950/80 border border-navy-700 focus:border-gold-500 rounded-lg py-2.5 pl-3.5 pr-8 text-sm text-slate-100 placeholder-slate-500 focus:outline-none transition-all shadow-inner"
        />
        {query ? (
          <button
            type="button"
            onClick={clearSelection}
            className="absolute right-2.5 text-slate-400 hover:text-slate-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <Search className="absolute right-2.5 w-4 h-4 text-slate-500 pointer-events-none" />
        )}
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1.5 bg-navy-950 border border-gold-500/30 rounded-xl shadow-2xl max-h-64 overflow-y-auto z-50 divide-y divide-navy-800">
          {loading && (
            <div className="p-3 text-xs text-slate-400 text-center animate-pulse">
              Searching global aviation hubs...
            </div>
          )}
          {!loading && results.length === 0 && (
            <div className="p-3 text-xs text-slate-400 text-center">
              No airports found matching "{query}"
            </div>
          )}
          {!loading && results.map((airport) => (
            <button
              key={airport.airport_id}
              type="button"
              onClick={() => handleSelect(airport)}
              className="w-full text-left p-3 hover:bg-navy-850 transition flex items-center justify-between group"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-md bg-navy-900 border border-gold-500/20 flex items-center justify-center text-gold-400 font-mono text-xs font-bold group-hover:border-gold-500 transition">
                  {airport.iata_code || airport.icao_code.slice(1)}
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-200 group-hover:text-gold-300 transition">
                    {airport.city}, {airport.country}
                  </div>
                  <div className="text-xs text-slate-400 truncate max-w-[220px]">
                    {airport.name} ({airport.icao_code})
                  </div>
                </div>
              </div>
              {airport.is_major_fbo === 1 && (
                <span className="text-[10px] font-semibold text-gold-500 bg-gold-500/10 px-2 py-0.5 rounded-full border border-gold-500/20">
                  FBO HUB
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
