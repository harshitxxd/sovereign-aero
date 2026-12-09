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
  pending: { label: 'Pending Broker Review', color: 'text-amber-700 bg-amber-50 border-amber-200' },
  quoted: { label: 'Quoted & Ready', color: 'text-blue-700 bg-blue-50 border-blue-200' },
  confirmed: { label: 'Booking Confirmed', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  completed: { label: 'Flight Completed', color: 'text-purple-700 bg-purple-50 border-purple-200' },
  cancelled: { label: 'Cancelled', color: 'text-red-700 bg-red-50 border-red-200' },
};

export default function ClientDashboard({ onNavigateToSearch, currency = "USD" }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);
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
    setActionError(null);
    setActionSuccess(null);
    try {
      await api.acceptQuote(quoteId);
      setActionSuccess(`Quote #QUO-${quoteId} accepted and booking confirmed.`);
      await loadRequests(selectedRequest.request_id);
    } catch (err) {
      setActionError("Error accepting quote: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectQuote = async (quoteId) => {
    setActionLoading(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await api.rejectQuote(quoteId);
      setActionSuccess(`Quote #QUO-${quoteId} declined.`);
      await loadRequests(selectedRequest.request_id);
    } catch (err) {
      setActionError("Error rejecting quote: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelRequest = async (requestId) => {
    setActionLoading(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await api.cancelCharterRequest(requestId);
      setActionSuccess(`Charter request #REQ-${requestId} cancelled.`);
      await loadRequests(requestId);
    } catch (err) {
      setActionError("Error cancelling request: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const filteredRequests = requests.filter((r) =>
    statusFilter === 'all' ? true : r.status === statusFilter
  );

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
      <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-blue-700 font-mono text-xs uppercase tracking-widest font-bold block mb-1">
            Private Client Portal
          </span>
          <h1 className="text-4xl font-luxury font-bold text-slate-900">
            Charter Requests &amp; Approved Quotes
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            Review live quotes prepared by your dedicated Sovereign broker, inspect route maps, confirm bookings, and download PDF dossiers.
          </p>
        </div>

        <button
          onClick={onNavigateToSearch}
          className="px-4 py-2.5 rounded-xl cobalt-btn font-bold text-xs uppercase tracking-wider flex items-center gap-2"
        >
          <Plane className="w-4 h-4" /> New Flight Request
        </button>
      </div>

      {actionSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl text-emerald-800 text-xs flex items-center justify-between shadow-sm">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            {actionSuccess}
          </span>
          <button onClick={() => setActionSuccess(null)} className="text-slate-500 hover:text-slate-900 font-bold">✕</button>
        </div>
      )}

      {actionError && (
        <div className="bg-red-50 border border-red-200 p-4 rounded-2xl text-red-700 text-xs flex items-center justify-between">
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)} className="text-red-700 hover:text-red-900 font-bold">✕</button>
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center text-slate-500 animate-pulse font-luxury text-xl">
          Loading client charter dossier...
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
          <Plane className="w-12 h-12 text-slate-400 mx-auto mb-3 -rotate-45" />
          <h3 className="font-luxury font-bold text-2xl text-slate-900">No Charter Requests Active</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            You currently have no flight requests. Use the search tool to calculate instant quotes and book a mission.
          </p>
          <button
            onClick={onNavigateToSearch}
            className="mt-5 px-5 py-2.5 rounded-xl cobalt-btn font-bold text-xs uppercase tracking-wider"
          >
            Search &amp; Book Flight
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Requests List */}
          <div className="lg:col-span-1 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {['all', 'pending', 'quoted', 'confirmed', 'completed', 'cancelled'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition ${
                    statusFilter === st
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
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
                    className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-white border-blue-600 ring-2 ring-blue-600/15 shadow-md'
                        : 'bg-white border-slate-200 hover:border-blue-300 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-mono text-blue-700 font-bold">
                        #REQ-{req.request_id.toString().padStart(4, '0')}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusInfo.color}`}>
                        {statusInfo.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-2">
                      <span>{req.origin_city} ({req.origin_iata})</span>
                      <ArrowRight className="w-3.5 h-3.5 text-blue-600" />
                      <span>{req.dest_city} ({req.dest_iata})</span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-2">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {req.departure_at.split(' ')[0]}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {req.passenger_count} Pax
                      </span>
                      <span className="text-blue-700 font-semibold">
                        {req.quotes_count} {req.quotes_count === 1 ? 'Quote' : 'Quotes'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Request Details */}
          <div className="lg:col-span-2">
            {selectedRequest ? (
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
                <div className="border-b border-slate-200 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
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
                          className="text-[11px] text-red-700 hover:bg-red-100 border border-red-200 bg-red-50 px-2.5 py-1 rounded-full flex items-center gap-1 transition font-semibold"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Cancel Request
                        </button>
                      )}
                    </div>
                    <h2 className="text-3xl font-luxury font-bold text-slate-900 mt-2">
                      {selectedRequest.origin_city} → {selectedRequest.dest_city}
                    </h2>
                  </div>

                  <div className="flex items-center gap-1 bg-slate-100 p-2 rounded-xl border border-slate-200 text-[10px] uppercase font-bold tracking-wider">
                    {['pending', 'quoted', 'confirmed', 'completed'].map((st, i) => {
                      const stages = ['pending', 'quoted', 'confirmed', 'completed'];
                      const currentIdx = stages.indexOf(selectedRequest.status);
                      const stepIdx = stages.indexOf(st);
                      const isPastOrCurrent = currentIdx >= 0 && stepIdx <= currentIdx;

                      return (
                        <div key={st} className="flex items-center gap-1">
                          <span className={`px-2 py-0.5 rounded-md ${
                            isPastOrCurrent ? 'bg-blue-600 text-white' : 'text-slate-400'
                          }`}>
                            {st}
                          </span>
                          {i < 3 && <span className="text-slate-400">›</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider block">Departure</span>
                    <span className="font-bold text-slate-900">{selectedRequest.departure_at}</span>
                    {selectedRequest.return_at && (
                      <span className="text-[10px] text-emerald-700 font-semibold block mt-0.5">Return: {selectedRequest.return_at}</span>
                    )}
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider block">Origin Airport</span>
                    <span className="font-bold text-slate-900">{selectedRequest.origin_iata} - {selectedRequest.origin_name}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider block">Destination Airport</span>
                    <span className="font-bold text-slate-900">{selectedRequest.dest_iata} - {selectedRequest.dest_name}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider block">Passengers</span>
                    <span className="font-bold text-slate-900">{selectedRequest.passenger_count} Guests</span>
                  </div>
                </div>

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
                  <div className="text-xs text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    <span className="text-blue-700 font-bold block mb-0.5">Client Mission Notes:</span>
                    {selectedRequest.notes}
                  </div>
                )}

                <div className="space-y-4 pt-2">
                  <h3 className="font-luxury font-bold text-2xl text-slate-900 flex items-center justify-between">
                    <span>Brokerage Quotes for this Mission</span>
                    <span className="text-xs font-mono text-slate-500 font-normal">
                      {selectedRequest.quotes?.length || 0} Quotes Available
                    </span>
                  </h3>

                  {(!selectedRequest.quotes || selectedRequest.quotes.length === 0) ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
                      <Clock className="w-8 h-8 text-blue-600 mx-auto mb-2 animate-pulse" />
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
                                ? 'bg-emerald-50/40 border-emerald-400 shadow-sm'
                                : isRejected
                                ? 'bg-slate-50 border-red-200 opacity-70'
                                : 'bg-white border-slate-200 hover:border-blue-300 shadow-sm'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                              <div>
                                <span className="text-[11px] font-mono text-blue-700 font-bold block">
                                  QUOTE #QUO-{q.quote_id}
                                </span>
                                <h4 className="font-luxury font-bold text-xl text-slate-900">
                                  {q.aircraft_model} ({q.aircraft_category})
                                </h4>
                                <span className="text-xs text-slate-500 font-mono">Tail: {q.tail_number}</span>
                              </div>

                              <div className="text-right">
                                <span className="text-[10px] uppercase text-slate-500 font-semibold tracking-wider block">All-Inclusive Total</span>
                                <span className="font-luxury font-bold text-2xl text-slate-900">
                                  {formatMoney(q.total_price, currency)}
                                </span>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-b border-slate-100 text-xs">
                              <div>
                                <span className="text-[10px] text-slate-500 uppercase font-semibold">Haversine Distance</span>
                                <span className="font-bold text-slate-900 font-mono block">{q.distance_nm.toLocaleString()} NM</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 uppercase font-semibold">Flight Time</span>
                                <span className="font-bold text-blue-700 font-mono block">{q.flight_time_hours} Hours</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 uppercase font-semibold">Base Charter</span>
                                <span className="font-bold text-slate-900 block">{formatMoney(q.base_price, currency)}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 uppercase font-semibold">Broker Commission</span>
                                <span className="font-bold text-gold-600 block">{formatMoney(q.commission_amount, currency)}</span>
                              </div>
                            </div>

                            <div className="pt-3.5 flex flex-wrap items-center justify-between gap-3">
                              <button
                                type="button"
                                onClick={() => api.downloadQuotePdf(q.quote_id)}
                                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
                              >
                                <Download className="w-3.5 h-3.5 text-blue-600" />
                                Download PDF Quote
                              </button>

                              <div className="flex items-center gap-2">
                                {isAccepted ? (
                                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                                    <CheckCircle className="w-4 h-4" /> Quote Accepted &amp; Confirmed
                                  </span>
                                ) : isRejected ? (
                                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700 bg-red-50 px-3 py-1.5 rounded-xl border border-red-200">
                                    <XCircle className="w-4 h-4" /> Quote Declined
                                  </span>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      disabled={actionLoading}
                                      onClick={() => handleRejectQuote(q.quote_id)}
                                      className="px-3 py-2 rounded-xl bg-white hover:bg-red-50 text-slate-700 hover:text-red-700 border border-slate-300 text-xs font-semibold transition"
                                    >
                                      Decline
                                    </button>
                                    <button
                                      type="button"
                                      disabled={actionLoading}
                                      onClick={() => handleAcceptQuote(q.quote_id)}
                                      className="px-4 py-2 rounded-xl cobalt-btn font-bold text-xs uppercase tracking-wider"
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
