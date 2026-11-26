import React, { useState, useEffect } from 'react';
import {
  Tag,
  Calendar,
  Users,
  Search,
  CheckCircle,
  Percent,
  Clock,
  MapPin,
  Plane
} from 'lucide-react';
import { api, formatMoney } from '../api';

export default function EmptyLegsView({ currency = "USD" }) {
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchCity, setSearchCity] = useState('');
  const [minSeats, setMinSeats] = useState(0);
  const [maxPrice, setMaxPrice] = useState(30000);
  const [bookedDeal, setBookedDeal] = useState(null);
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

  const handleBook = async (deal) => {
    setBookingLoading(true);
    try {
      await api.bookEmptyLeg(deal.empty_leg_id);
      setBookedDeal(deal);
      loadDeals();
    } catch (err) {
      alert("Error booking deal: " + err.message);
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      
      {/* Banner */}
      <div className="rounded-3xl p-8 sm:p-10 border border-emerald-500/30 bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-3">
            <Percent className="w-3.5 h-3.5" /> Up to 75% Off Regular Charter Rates
          </div>
          <h1 className="text-3xl sm:text-4xl font-luxury font-bold text-white tracking-wide">
            Empty-Leg Flights <span className="text-emerald-400">Marketplace</span>
          </h1>
          <p className="mt-3 text-slate-300 text-sm leading-relaxed">
            Repositioning flights occur when an aircraft flies without passengers to prepare for its next charter mission. 
            Book the entire private aircraft at a fraction of regular charter costs.
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-navy-950 border border-gold-500/20 rounded-2xl p-5 shadow-xl flex flex-col md:flex-row gap-4 items-end">
        <div className="flex-1 w-full">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5 flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-gold-400" />
            Filter by City or Airport Code
          </label>
          <input
            type="text"
            value={searchCity}
            onChange={(e) => setSearchCity(e.target.value)}
            placeholder="e.g. Miami, New York, TEB, Geneva..."
            className="w-full bg-navy-900 border border-navy-700 focus:border-gold-500 rounded-lg py-2.5 px-3.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
          />
        </div>

        <div className="w-full md:w-48">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-gold-400" />
            Min Available Seats
          </label>
          <select
            value={minSeats}
            onChange={(e) => setMinSeats(parseInt(e.target.value))}
            className="w-full bg-navy-900 border border-navy-700 focus:border-gold-500 rounded-lg py-2.5 px-3.5 text-sm text-slate-100 focus:outline-none"
          >
            <option value="0">Any Capacity</option>
            <option value="6">6+ Seats</option>
            <option value="8">8+ Seats</option>
            <option value="12">12+ Seats</option>
          </select>
        </div>

        <div className="w-full md:w-56">
          <div className="flex justify-between text-xs text-slate-300 mb-1">
            <span>Max Price:</span>
            <span className="font-bold text-gold-400">
              {maxPrice >= 30000 ? 'Any Budget' : `$${maxPrice.toLocaleString()}`}
            </span>
          </div>
          <input
            type="range"
            min="3000"
            max="30000"
            step="1000"
            value={maxPrice}
            onChange={(e) => setMaxPrice(parseInt(e.target.value))}
            className="w-full accent-gold-500 cursor-pointer"
          />
        </div>
      </div>

      {/* Success Booking Notice */}
      {bookedDeal && (
        <div className="glass-panel-glow border-emerald-500/60 p-6 rounded-2xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/40">
              <CheckCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-luxury font-bold text-white text-lg">Empty Leg Confirmed & Locked!</h3>
              <p className="text-slate-300 text-xs">
                Deal #{bookedDeal.empty_leg_id} ({bookedDeal.origin_city} ➔ {bookedDeal.dest_city}) reserved on {bookedDeal.aircraft_model} for {formatMoney(bookedDeal.discount_price, currency)}.
              </p>
            </div>
          </div>
          <button
            onClick={() => setBookedDeal(null)}
            className="text-xs text-slate-400 hover:text-white"
          >
            Close Notice
          </button>
        </div>
      )}

      {/* Deals Grid */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 animate-pulse font-luxury text-lg">
          Scanning global empty leg deals...
        </div>
      ) : deals.length === 0 ? (
        <div className="bg-navy-950 border border-navy-800 rounded-2xl p-12 text-center">
          <Tag className="w-10 h-10 text-slate-500 mx-auto mb-3" />
          <h3 className="font-luxury font-bold text-lg text-white">No Empty Legs Found</h3>
          <p className="text-xs text-slate-400 mt-1">Try broadening your city or budget filters.</p>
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
                className="group bg-navy-950/80 border border-navy-800 hover:border-emerald-500/50 rounded-2xl overflow-hidden shadow-xl transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Photo & Savings Badge */}
                  <div className="relative h-44 overflow-hidden bg-navy-900">
                    <img
                      src={deal.aircraft_image_url || "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=800&q=80"}
                      alt={deal.aircraft_model}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-black/40" />

                    <div className="absolute top-3 left-3 bg-emerald-500 text-navy-950 font-bold text-xs px-2.5 py-1 rounded-md shadow-lg flex items-center gap-1">
                      <Percent className="w-3.5 h-3.5" /> SAVE {savingsPercent}%
                    </div>

                    <div className="absolute top-3 right-3 bg-navy-950/90 px-2.5 py-1 rounded-md border border-white/20 text-xs font-mono text-slate-200">
                      {deal.tail_number}
                    </div>

                    <div className="absolute bottom-3 left-3 text-xs text-slate-300 font-semibold">
                      {deal.aircraft_model} • {deal.aircraft_category}
                    </div>
                  </div>

                  {/* Route & Timing */}
                  <div className="p-5 space-y-4">
                    {/* Origin & Destination */}
                    <div className="flex items-center justify-between bg-navy-900/60 p-3 rounded-xl border border-navy-800">
                      <div className="text-left">
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Origin</span>
                        <span className="font-bold text-base text-white">{deal.origin_city}</span>
                        <span className="text-xs text-gold-400 font-mono block">({deal.origin_iata})</span>
                      </div>

                      <Plane className="w-5 h-5 text-gold-400 rotate-90" />

                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Destination</span>
                        <span className="font-bold text-base text-white">{deal.dest_city}</span>
                        <span className="text-xs text-emerald-400 font-mono block">({deal.dest_iata})</span>
                      </div>
                    </div>

                    {/* Window & Capacity */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center gap-2 text-slate-300">
                        <Calendar className="w-4 h-4 text-gold-400" />
                        <div>
                          <span className="text-[10px] text-slate-500 block uppercase">Departure Window</span>
                          <span className="font-semibold">{deal.departure_window}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-slate-300">
                        <Users className="w-4 h-4 text-gold-400" />
                        <div>
                          <span className="text-[10px] text-slate-500 block uppercase">Entire Cabin</span>
                          <span className="font-semibold">{deal.available_seats} Available Seats</span>
                        </div>
                      </div>
                    </div>

                    {deal.notes && (
                      <p className="text-xs text-slate-400 italic bg-navy-900/40 p-2.5 rounded-lg border border-navy-850">
                        "{deal.notes}"
                      </p>
                    )}

                  </div>
                </div>

                {/* Price and Book Action */}
                <div className="p-5 pt-0">
                  <div className="border-t border-navy-800 pt-3 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-500 line-through block">
                        Reg: {formatMoney(deal.regular_price, currency)}
                      </span>
                      <span className="font-luxury font-bold text-2xl text-emerald-400">
                        {formatMoney(deal.discount_price, currency)}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={bookingLoading}
                      onClick={() => handleBook(deal)}
                      className="px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-navy-950 font-bold text-xs uppercase tracking-wider transition-all shadow-lg active:scale-95"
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

    </div>
  );
}
