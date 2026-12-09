import React, { useState, useEffect, useRef, useId } from 'react';
import { Search, PlaneTakeoff, PlaneLanding, X } from 'lucide-react';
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
  const inputId = useId();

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
      <label htmlFor={inputId} className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1.5">
        {isOrigin ? (
          <PlaneTakeoff className="w-3.5 h-3.5 text-blue-600" />
        ) : (
          <PlaneLanding className="w-3.5 h-3.5 text-emerald-600" />
        )}
        {label}
      </label>

      <div className="relative flex items-center">
        <input
          id={inputId}
          name={inputId}
          type="text"
          value={query}
          disabled={disabled}
          onChange={(e) => handleSearch(e.target.value)}
          onFocus={() => {
            if (!query) handleSearch(" ");
            else setIsOpen(true);
          }}
          placeholder={placeholder}
          className="w-full bg-white border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 rounded-xl py-2.5 pl-3.5 pr-8 text-sm text-slate-900 placeholder-slate-400 focus:outline-none transition-all shadow-sm"
        />
        {query ? (
          <button
            type="button"
            onClick={clearSelection}
            className="absolute right-2.5 text-slate-400 hover:text-slate-700 transition"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <Search className="absolute right-2.5 w-4 h-4 text-slate-400 pointer-events-none" />
        )}
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl max-h-64 overflow-y-auto z-50 divide-y divide-slate-100">
          {loading && (
            <div className="p-3 text-xs text-slate-500 text-center animate-pulse">
              Searching global aviation hubs...
            </div>
          )}
          {!loading && results.length === 0 && (
            <div className="p-3 text-xs text-slate-500 text-center">
              No airports found matching "{query}"
            </div>
          )}
          {!loading && results.map((airport) => (
            <button
              key={airport.airport_id}
              type="button"
              onClick={() => handleSelect(airport)}
              className="w-full text-left p-3 hover:bg-blue-50/60 transition flex items-center justify-between group"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-blue-700 font-mono text-xs font-bold group-hover:border-blue-400 group-hover:bg-white transition">
                  {airport.iata_code || airport.icao_code.slice(1)}
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition">
                    {airport.city}, {airport.country}
                  </div>
                  <div className="text-xs text-slate-500 truncate max-w-[220px]">
                    {airport.name} ({airport.icao_code})
                  </div>
                </div>
              </div>
              {airport.is_major_fbo === 1 && (
                <span className="text-[10px] font-bold text-gold-700 bg-gold-50 px-2 py-0.5 rounded-full border border-gold-300/60">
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
