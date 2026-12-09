import React, { useState, useEffect } from 'react';
import {
  Tag,
  Calendar,
  Users,
  Search,
  CheckCircle,
  Percent,
  Plane
} from 'lucide-react';
import { api, formatMoney } from '../api';
import AircraftImage from '../components/AircraftImage';
import Drawer from '../components/ui/Drawer';

export default function EmptyLegsView({ currency = "USD", currentUser = null, onOpenAuth }) {
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchCity, setSearchCity] = useState('');
  const [minSeats, setMinSeats] = useState(0);
  const [maxPrice, setMaxPrice] = useState(30000);
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [bookedDeal, setBookedDeal] = useState(null);
  const [bookingError, setBookingError] = useState(null);
  const [bookingLoading, setBookingLoading] = useState(false);

  useEffect(() => {
    loadDeals();
  }, [searchCity, minSeats, maxPrice]);

  const loadDeals = async () => {
    setLoading(true);
    try {
      const data = await api.getEmptyLegs({
        origin_city: searchCity || undefined,
        min_seats: minSeats > 0 ? minSeats : undefined,
        max_price: maxPrice < 30000 ? maxPrice : undefined
      });
      setDeals(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReservation = async (deal) => {
    if (!currentUser) {
      if (onOpenAuth) {
        onOpenAuth(`Sign in or create a Client account to reserve ${deal.origin_city} → ${deal.dest_city} (${deal.aircraft_model}).`);
      }
      return;
    }
    setBookingLoading(true);
    setBookingError(null);
    try {
      await api.bookEmptyLeg(deal.empty_leg_id);
      setSelectedDeal(null);
      setBookedDeal(deal);
      loadDeals();
    } catch (err) {
      setBookingError(err.message || "Failed to reserve empty-leg deal.");
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      <section className="rounded-3xl p-8 sm:p-10 bg-white border border-slate-200 daylight-grid shadow-[0_20px_50px_-20px_rgba(15,23,42,0.1)] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/[0.08] rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold uppercase tracking-wider mb-3">
            <Percent className="w-3.5 h-3.5" /> Up to 75% Off Regular Charter Rates
          </div>
          <h1 className="text-4xl font-luxury font-bold text-slate-900">
            Empty-Leg Flights <span className="text-emerald-600">Marketplace</span>
          </h1>
          <p className="mt-3 text-slate-600 text-sm leading-relaxed">
            Repositioning flights occur when an aircraft flies without passengers to prepare for its next charter mission. 
            Inspect any deal and lock the entire private aircraft at a fraction of regular charter costs.
          </p>
        </div>
      </section>

      {/* Filter Toolbar */}
      <div className="terminal-panel rounded-2xl p-5 flex flex-col md:flex-row gap-4 items-end">
        <div className="flex-1 w-full">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-blue-600" />
            Filter by City or Airport Code
          </label>
          <input
            type="text"
            value={searchCity}
            onChange={(e) => setSearchCity(e.target.value)}
            placeholder="e.g. Miami, New York, TEB, Geneva..."
            className="w-full bg-white border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
          />
        </div>

        <div className="w-full md:w-48">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-blue-600" />
            Min Available Seats
          </label>
          <select
            value={minSeats}
            onChange={(e) => setMinSeats(parseInt(e.target.value, 10))}
            className="w-full bg-white border border-slate-300 focus:border-blue-600 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:outline-none"
          >
            <option value="0">Any Capacity</option>
            <option value="6">6+ Seats</option>
            <option value="8">8+ Seats</option>
            <option value="12">12+ Seats</option>
          </select>
        </div>

        <div className="w-full md:w-56">
          <div className="flex justify-between text-xs text-slate-600 mb-1">
            <span>Max Price:</span>
            <span className="font-bold text-blue-700">
              {maxPrice >= 30000 ? 'Any Budget' : `$${maxPrice.toLocaleString()}`}
            </span>
          </div>
          <input
            type="range"
            min="3000"
            max="30000"
            step="1000"
            value={maxPrice}
            onChange={(e) => setMaxPrice(parseInt(e.target.value, 10))}
            className="w-full accent-blue-600 cursor-pointer"
          />
        </div>
      </div>

      {bookedDeal && (
        <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl flex items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center border border-emerald-200">
              <CheckCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-luxury font-bold text-slate-900 text-xl">Empty Leg Confirmed &amp; Locked!</h3>
              <p className="text-slate-600 text-xs">
                Deal #{bookedDeal.empty_leg_id} ({bookedDeal.origin_city} → {bookedDeal.dest_city}) reserved on {bookedDeal.aircraft_model} for{' '}
                <strong className="text-slate-900">{formatMoney(bookedDeal.discount_price, currency)}</strong>.
              </p>
            </div>
          </div>
          <button
            onClick={() => setBookedDeal(null)}
            className="text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            Close Notice
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="terminal-card rounded-2xl overflow-hidden animate-pulse">
              <div className="h-44 bg-slate-200" />
              <div className="p-5 space-y-4">
                <div className="h-14 bg-slate-100 rounded-xl" />
                <div className="h-10 bg-slate-100 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : deals.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
          <Tag className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="font-luxury font-bold text-2xl text-slate-900">No Empty Legs Found</h3>
          <p className="text-xs text-slate-500 mt-1">Try broadening your city or budget filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {deals.map((deal) => {
            const savingsPercent = Math.round(
              ((deal.regular_price - deal.discount_price) / deal.regular_price) * 100
            );

            return (
              <div
                key={deal.empty_leg_id}
                onClick={() => {
                  setBookingError(null);
                  setSelectedDeal(deal);
                }}
                className="group terminal-card rounded-2xl overflow-hidden flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="relative h-44 overflow-hidden bg-slate-100">
                    <AircraftImage
                      src={deal.aircraft_image_url}
                      alt={deal.aircraft_model}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-transparent to-black/20" />

                    <div className="absolute top-3 left-3 bg-emerald-600 text-white font-bold text-xs px-2.5 py-1 rounded-lg shadow-md flex items-center gap-1">
                      <Percent className="w-3.5 h-3.5" /> SAVE {savingsPercent}%
                    </div>

                    <div className="absolute top-3 right-3 bg-slate-900/85 px-2.5 py-1 rounded-lg text-xs font-mono text-white">
                      {deal.tail_number}
                    </div>

                    <div className="absolute bottom-3 left-3 text-xs text-white font-semibold">
                      {deal.aircraft_model} • {deal.aircraft_category}
                    </div>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                      <div className="text-left min-w-0 flex-1">
                        <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold block">Origin</span>
                        <span className="font-bold text-sm text-slate-900 block truncate">{deal.origin_city}</span>
                        <span className="text-xs text-blue-700 font-mono font-semibold block">({deal.origin_iata})</span>
                      </div>

                      <Plane className="w-4 h-4 text-blue-600 rotate-90 shrink-0" />

                      <div className="text-right min-w-0 flex-1">
                        <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold block">Destination</span>
                        <span className="font-bold text-sm text-slate-900 block truncate">{deal.dest_city}</span>
                        <span className="text-xs text-emerald-700 font-mono font-semibold block">({deal.dest_iata})</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="flex items-center gap-2 text-slate-700 min-w-0">
                        <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
                        <div className="min-w-0">
                          <span className="text-[10px] text-slate-500 block uppercase font-semibold">Departure Window</span>
                          <span className="font-semibold text-[11px] text-slate-900 whitespace-nowrap">{deal.departure_window}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-slate-700 min-w-0">
                        <Users className="w-4 h-4 text-blue-600 shrink-0" />
                        <div className="min-w-0">
                          <span className="text-[10px] text-slate-500 block uppercase font-semibold">Entire Cabin</span>
                          <span className="font-semibold text-[11px] text-slate-900 whitespace-nowrap">{deal.available_seats} Seats</span>
                        </div>
                      </div>
                    </div>

                    {deal.notes && (
                      <p className="text-xs text-slate-600 italic bg-slate-50 p-2.5 rounded-xl border border-slate-200/70">
                        "{deal.notes}"
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-5 pt-0">
                  <div className="border-t border-slate-100 pt-3.5 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-400 line-through block">
                        Reg: {formatMoney(deal.regular_price, currency)}
                      </span>
                      <span className="font-luxury font-bold text-2xl text-emerald-700">
                        {formatMoney(deal.discount_price, currency)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setBookingError(null);
                        setSelectedDeal(deal);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-md active:scale-95"
                    >
                      Reserve Deal
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Empty-Leg Reservation Confirmation Drawer */}
      <Drawer
        isOpen={Boolean(selectedDeal)}
        onClose={() => setSelectedDeal(null)}
        subtitle={selectedDeal ? `EMPTY-LEG DEAL #EL-${selectedDeal.empty_leg_id} • ${selectedDeal.tail_number}` : ''}
        title={selectedDeal ? `${selectedDeal.origin_city} → ${selectedDeal.dest_city}` : ''}
        footer={
          selectedDeal && (
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-[10px] text-slate-400 line-through block">
                  Regular: {formatMoney(selectedDeal.regular_price, currency)}
                </span>
                <span className="font-luxury font-bold text-2xl text-emerald-700">
                  {formatMoney(selectedDeal.discount_price, currency)}
                </span>
              </div>
              <button
                type="button"
                disabled={bookingLoading}
                onClick={() => handleConfirmReservation(selectedDeal)}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider transition shadow-md disabled:opacity-50"
              >
                {bookingLoading ? 'Confirming...' : currentUser ? 'Confirm Reservation' : 'Sign In to Reserve'}
              </button>
            </div>
          )
        }
      >
        {selectedDeal && (
          <div className="space-y-5 text-xs">
            {bookingError && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl">
                {bookingError}
              </div>
            )}

            <div className="rounded-2xl overflow-hidden border border-slate-200 h-48 bg-slate-100">
              <AircraftImage
                src={selectedDeal.aircraft_image_url}
                alt={selectedDeal.aircraft_model}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">Aircraft</span>
                <span className="font-bold text-slate-900">{selectedDeal.aircraft_model} ({selectedDeal.aircraft_category})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">Departure Window</span>
                <span className="font-bold text-slate-900">{selectedDeal.departure_window}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">Cabin Capacity</span>
                <span className="font-bold text-slate-900">{selectedDeal.available_seats} Seats (Full Aircraft)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">Savings</span>
                <span className="font-bold text-emerald-700">
                  {Math.round(((selectedDeal.regular_price - selectedDeal.discount_price) / selectedDeal.regular_price) * 100)}% Off Standard Charter
                </span>
              </div>
            </div>

            {selectedDeal.notes && (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 text-emerald-900">
                <div className="font-bold mb-1">Operator Notes</div>
                <p>{selectedDeal.notes}</p>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
