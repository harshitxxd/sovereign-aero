import React, { useState, useEffect } from 'react';
import {
  Download,
  CheckCircle,
  Clock,
  Plane,
  ArrowRight,
  Calendar,
  Users,
  XCircle
} from 'lucide-react';
import FlightRouteMap from '../components/FlightRouteMap';
import { api, formatMoney } from '../api';

const STATUS_CONFIG = {
  pending: { label: 'Pending Broker Review', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
  quoted: { label: 'Quoted & Ready', color: 'text-blue-400 bg-blue-500/10 border-blue-500/30' },
  confirmed: { label: 'Booking Confirmed', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
  completed: { label: 'Flight Completed', color: 'text-purple-400 bg-purple-500/10 border-purple-500/30' },
  cancelled: { label: 'Cancelled', color: 'text-red-400 bg-red-500/10 border-red-500/30' },
};

export default function ClientDashboard({ onNavigateToSearch, currency = "USD" }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async (keepSelectedId = null) => {
    setLoading(true);
    try {
      const data = await api.getCharterRequests();
      setRequests(data);
      const targetId = keepSelectedId || (data.length > 0 ? data[0].request_id : null);
      if (targetId) {
        const details = await api.getCharterRequest(targetId);
        setSelectedRequest(details);
      } else {
        setSelectedRequest(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectRequest = async (reqId) => {
    try {
      const details = await api.getCharterRequest(reqId);
      setSelectedRequest(details);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAcceptQuote = async (quoteId) => {
    setActionLoading(true);
    try {
      await api.acceptQuote(quoteId);
      await loadRequests(selectedRequest.request_id);
    } catch (err) {
      alert("Error accepting quote: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectQuote = async (quoteId) => {
    setActionLoading(true);
    try {
      await api.rejectQuote(quoteId);
      await loadRequests(selectedRequest.request_id);
    } catch (err) {
      alert("Error rejecting quote: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelRequest = async (requestId) => {
    setActionLoading(true);
    try {
      await api.cancelCharterRequest(requestId);
      await loadRequests(requestId);
    } catch (err) {
      alert("Error cancelling request: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const filteredRequests = requests.filter((r) =>
    statusFilter === 'all' ? true : r.status === statusFilter
  );

  // Parse fuel stops from first active quote for map overlay
  const activeQuote = selectedRequest?.quotes?.[0] || null;
  let parsedFuelStops = [];
  if (activeQuote?.fuel_stops) {
    try {
      parsedFuelStops = JSON.parse(activeQuote.fuel_stops);
    } catch {
      parsedFuelStops = [];
    }
  }

  return (
    <div className="space-y-8 pb-16">
      
      {/* Header */}
      <div className="border-b border-navy-800 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-gold-400 font-mono text-xs uppercase tracking-widest font-semibold block mb-1">
            Private Client Portal
          </span>
          <h1 className="text-3xl font-luxury font-bold text-white tracking-wide">
            Charter Requests &amp; Approved Quotes
          </h1>
          <p className="text-slate-300 text-sm mt-1">
            Review live quotes prepared by your dedicated Sovereign broker, inspect route maps, confirm bookings, and download PDF dossiers.
          </p>
        </div>

        <button
          onClick={onNavigateToSearch}
          className="px-4 py-2.5 rounded-lg gold-gradient-bg text-navy-950 font-bold text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all flex items-center gap-2 shadow-lg shadow-gold-500/20"
        >
          <Plane className="w-4 h-4" /> New Flight Request
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 animate-pulse font-luxury text-lg">
          Loading client charter dossier...
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-navy-950 border border-navy-800 rounded-2xl p-12 text-center">
          <Plane className="w-12 h-12 text-slate-500 mx-auto mb-3 -rotate-45" />
          <h3 className="font-luxury font-bold text-lg text-white">No Charter Requests Active</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
            You currently have no flight requests. Use the search tool to calculate instant quotes and book a mission.
          </p>
          <button
            onClick={onNavigateToSearch}
            className="mt-5 px-5 py-2.5 rounded-lg gold-gradient-bg text-navy-950 font-bold text-xs uppercase tracking-wider hover:brightness-110 transition"
          >
            Search &amp; Book Flight
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Requests List Column */}
          <div className="lg:col-span-1 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {['all', 'pending', 'quoted', 'confirmed', 'completed', 'cancelled'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition ${
                    statusFilter === st
                      ? 'gold-gradient-bg text-navy-950'
                      : 'bg-navy-900 text-slate-400 hover:text-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
              Mission Requests ({filteredRequests.length})
            </h3>

            <div className="space-y-3">
              {filteredRequests.map((req) => {
                const isSelected = selectedRequest?.request_id === req.request_id;
                const statusInfo = STATUS_CONFIG[req.status] || STATUS_CONFIG.pending;

                return (
                  <div
                    key={req.request_id}
                    onClick={() => handleSelectRequest(req.request_id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-navy-850 border-gold-500 shadow-lg shadow-gold-500/10'
                        : 'bg-navy-950/80 border-navy-800 hover:border-gold-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-mono text-gold-400 font-bold">
                        #REQ-{req.request_id.toString().padStart(4, '0')}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusInfo.color}`}>
                        {statusInfo.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sm font-bold text-white mb-2">
                      <span>{req.origin_city} ({req.origin_iata})</span>
                      <ArrowRight className="w-3.5 h-3.5 text-gold-400" />
                      <span>{req.dest_city} ({req.dest_iata})</span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-400 border-t border-navy-800 pt-2">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        {req.departure_at.split(' ')[0]}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-500" />
                        {req.passenger_count} Pax
                      </span>
                      <span className="text-gold-400 font-semibold">
                        {req.quotes_count} {req.quotes_count === 1 ? 'Quote' : 'Quotes'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Request Details & Quotes Received Column */}
          <div className="lg:col-span-2">
            {selectedRequest ? (
              <div className="bg-navy-950 border border-gold-500/30 rounded-2xl p-6 shadow-2xl space-y-6">
                
                {/* Mission Header */}
                <div className="border-b border-navy-800 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-bold text-gold-400 bg-gold-500/10 px-2.5 py-1 rounded-md border border-gold-500/20">
                        MISSION #REQ-{selectedRequest.request_id}
                      </span>
                      <span className={`text-xs font-bold px-3 py-1 rounded-full border ${STATUS_CONFIG[selectedRequest.status]?.color}`}>
                        {STATUS_CONFIG[selectedRequest.status]?.label}
                      </span>
                      {(selectedRequest.status === 'pending' || selectedRequest.status === 'quoted') && (
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleCancelRequest(selectedRequest.request_id)}
                          className="text-[11px] text-red-400 hover:text-red-300 border border-red-500/30 bg-red-500/10 px-2.5 py-1 rounded-full flex items-center gap-1 transition"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Cancel Request
                        </button>
                      )}
                    </div>
                    <h2 className="text-2xl font-luxury font-bold text-white mt-2">
                      {selectedRequest.origin_city} ➔ {selectedRequest.dest_city}
                    </h2>
                  </div>

                  {/* Booking Workflow Pipeline Steps */}
                  <div className="flex items-center gap-1 bg-navy-900 p-2 rounded-xl border border-navy-800 text-[10px] uppercase font-bold tracking-wider">
                    {['pending', 'quoted', 'confirmed', 'completed'].map((st, i) => {
                      const stages = ['pending', 'quoted', 'confirmed', 'completed'];
                      const currentIdx = stages.indexOf(selectedRequest.status);
                      const stepIdx = stages.indexOf(st);
                      const isPastOrCurrent = currentIdx >= 0 && stepIdx <= currentIdx;

                      return (
                        <div key={st} className="flex items-center gap-1">
                          <span className={`px-2 py-0.5 rounded-md ${
                            isPastOrCurrent ? 'bg-gold-500 text-navy-950' : 'text-slate-500'
                          }`}>
                            {st}
                          </span>
                          {i < 3 && <span className="text-slate-600">›</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-navy-900/60 p-4 rounded-xl border border-navy-800 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Departure</span>
                    <span className="font-bold text-white">{selectedRequest.departure_at}</span>
                    {selectedRequest.return_at && (
                      <span className="text-[10px] text-emerald-400 block mt-0.5">Return: {selectedRequest.return_at}</span>
                    )}
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Origin Airport</span>
                    <span className="font-bold text-white">{selectedRequest.origin_iata} - {selectedRequest.origin_name}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Destination Airport</span>
                    <span className="font-bold text-white">{selectedRequest.dest_iata} - {selectedRequest.dest_name}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Passengers</span>
                    <span className="font-bold text-white">{selectedRequest.passenger_count} Guests</span>
                  </div>
                </div>

                {/* Live Mission Route Map */}
                <FlightRouteMap
                  origin={{
                    latitude: selectedRequest.origin_lat,
                    longitude: selectedRequest.origin_lon,
                    name: selectedRequest.origin_name,
                    city: selectedRequest.origin_city,
                    iata_code: selectedRequest.origin_iata,
                    icao_code: selectedRequest.origin_icao,
                  }}
                  destination={{
                    latitude: selectedRequest.dest_lat,
                    longitude: selectedRequest.dest_lon,
                    name: selectedRequest.dest_name,
                    city: selectedRequest.dest_city,
                    iata_code: selectedRequest.dest_iata,
                    icao_code: selectedRequest.dest_icao,
                  }}
                  fuelStops={parsedFuelStops}
                  distanceNm={activeQuote?.distance_nm || 0}
                  flightTimeHours={activeQuote?.flight_time_hours || 0}
                />

                {selectedRequest.notes && (
                  <div className="text-xs text-slate-300 bg-navy-900/40 p-3 rounded-lg border border-navy-850">
                    <span className="text-gold-400 font-semibold block mb-0.5">Client Mission Notes:</span>
                    {selectedRequest.notes}
                  </div>
                )}

                {/* Quotes Received Section */}
                <div className="space-y-4 pt-2">
                  <h3 className="font-luxury font-bold text-lg text-white flex items-center justify-between">
                    <span>Brokerage Quotes for this Mission</span>
                    <span className="text-xs font-mono text-slate-400 font-normal">
                      {selectedRequest.quotes?.length || 0} Quotes Available
                    </span>
                  </h3>

                  {(!selectedRequest.quotes || selectedRequest.quotes.length === 0) ? (
                    <div className="bg-navy-900/40 border border-navy-800 rounded-xl p-8 text-center text-xs text-slate-400">
                      <Clock className="w-8 h-8 text-gold-400 mx-auto mb-2 animate-pulse" />
                      Our broker is currently reviewing operator availability and pricing for this itinerary.
                      You will receive notification once official quotes are ready.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {selectedRequest.quotes.map((q) => {
                        const isAccepted = q.status === 'accepted';
                        const isRejected = q.status === 'rejected';

                        return (
                          <div
                            key={q.quote_id}
                            className={`p-5 rounded-2xl border transition-all ${
                              isAccepted
                                ? 'bg-navy-900 border-emerald-500 shadow-xl shadow-emerald-500/10'
                                : isRejected
                                ? 'bg-navy-950/60 border-red-500/30 opacity-70'
                                : 'bg-navy-900/80 border-navy-800 hover:border-gold-500/40'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-navy-800 pb-3">
                              <div>
                                <span className="text-[11px] font-mono text-gold-400 font-bold block">
                                  QUOTE #QUO-{q.quote_id}
                                </span>
                                <h4 className="font-luxury font-bold text-lg text-white">
                                  {q.aircraft_model} ({q.aircraft_category})
                                </h4>
                                <span className="text-xs text-slate-400 font-mono">Tail: {q.tail_number}</span>
                              </div>

                              <div className="text-right">
                                <span className="text-[10px] uppercase text-slate-400 tracking-wider block">All-Inclusive Total</span>
                                <span className="font-luxury font-bold text-2xl gold-gradient-text">
                                  {formatMoney(q.total_price, currency)}
                                </span>
                              </div>
                            </div>

                            {/* Quote Metrics */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-b border-navy-800 text-xs">
                              <div>
                                <span className="text-[10px] text-slate-400 uppercase">Haversine Distance</span>
                                <span className="font-bold text-slate-200 block">{q.distance_nm.toLocaleString()} NM</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-400 uppercase">Flight Time</span>
                                <span className="font-bold text-gold-400 block">{q.flight_time_hours} Hours</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-400 uppercase">Base Charter</span>
                                <span className="font-bold text-slate-200 block">{formatMoney(q.base_price, currency)}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-400 uppercase">Broker Commission</span>
                                <span className="font-bold text-slate-200 block">{formatMoney(q.commission_amount, currency)}</span>
                              </div>
                            </div>

                            {/* Actions: Accept, Reject & Download PDF */}
                            <div className="pt-3 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => api.downloadQuotePdf(q.quote_id)}
                                  className="px-3.5 py-1.5 rounded-lg bg-navy-800 hover:bg-navy-750 text-slate-200 border border-gold-500/30 text-xs font-semibold flex items-center gap-1.5 transition"
                                >
                                  <Download className="w-3.5 h-3.5 text-gold-400" />
                                  Download PDF Quote
                                </button>
                              </div>

                              <div className="flex items-center gap-2">
                                {isAccepted ? (
                                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/30">
                                    <CheckCircle className="w-4 h-4" /> Quote Accepted &amp; Confirmed
                                  </span>
                                ) : isRejected ? (
                                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-400 bg-red-500/10 px-3 py-1.5 rounded-lg border border-red-500/30">
                                    <XCircle className="w-4 h-4" /> Quote Declined
                                  </span>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      disabled={actionLoading}
                                      onClick={() => handleRejectQuote(q.quote_id)}
                                      className="px-3 py-2 rounded-lg bg-navy-800 hover:bg-red-500/20 text-slate-300 hover:text-red-300 border border-navy-700 text-xs font-semibold transition"
                                    >
                                      Decline
                                    </button>
                                    <button
                                      type="button"
                                      disabled={actionLoading}
                                      onClick={() => handleAcceptQuote(q.quote_id)}
                                      className="px-4 py-2 rounded-lg gold-gradient-bg text-navy-950 font-bold text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all shadow-md"
                                    >
                                      Accept Quote &amp; Confirm Booking
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>

                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>
            ) : null}
          </div>

        </div>
      )}

    </div>
  );
}
