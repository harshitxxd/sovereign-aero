import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  TrendingUp,
  DollarSign,
  FileText,
  Download,
  CheckCircle,
  Plane,
  UserCheck
} from 'lucide-react';
import { api, formatMoney } from '../api';

export default function BrokerDashboard({ currency = "USD" }) {
  const [stats, setStats] = useState(null);
  const [requests, setRequests] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [aircraftList, setAircraftList] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');

  // Prepare Quote Modal State
  const [selectedReq, setSelectedReq] = useState(null);
  const [chosenAircraftId, setChosenAircraftId] = useState('');
  const [commissionRate, setCommissionRate] = useState(0.12);
  const [previewCalc, setPreviewCalc] = useState(null);
  const [submittingQuote, setSubmittingQuote] = useState(false);
  const [actionSuccess, setActionSuccess] = useState(null);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    loadAll();
  }, []);

  // Live quote preview whenever modal request, aircraft, or commission changes
  useEffect(() => {
    const fetchPreview = async () => {
      if (!selectedReq || !chosenAircraftId) {
        setPreviewCalc(null);
        return;
      }
      try {
        const res = await api.calculateQuote({
          origin_airport_id: selectedReq.origin_airport_id,
          destination_airport_id: selectedReq.destination_airport_id,
          aircraft_id: parseInt(chosenAircraftId, 10),
          passenger_count: selectedReq.passenger_count,
          commission_rate: parseFloat(commissionRate),
          round_trip: Boolean(selectedReq.return_at),
        });
        setPreviewCalc(res.options?.[0] || null);
      } catch {
        setPreviewCalc(null);
      }
    };
    fetchPreview();
  }, [selectedReq, chosenAircraftId, commissionRate]);

  const loadAll = async () => {
    try {
      const [statsData, reqsData, quotesData, planesData] = await Promise.all([
        api.getStats(),
        api.getCharterRequests(),
        api.getQuotes(),
        api.getAircraft()
      ]);
      setStats(statsData);
      setRequests(reqsData);
      setQuotes(quotesData);
      setAircraftList(planesData);
      if (planesData.length > 0 && !chosenAircraftId) {
        setChosenAircraftId(planesData[0].aircraft_id);
      }

      // Fetch users list if authenticated as broker
      try {
        const usersData = await api.getUsers();
        setUsersList(usersData);
      } catch {
        setUsersList([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleStatusChange = async (requestId, newStatus) => {
    setActionError(null);
    try {
      await api.updateRequestStatus(requestId, newStatus);
      setActionSuccess(`Request #${requestId} status shifted to ${newStatus.toUpperCase()}`);
      loadAll();
    } catch (err) {
      setActionError("Failed to update status: " + err.message);
    }
  };

  const handleUserStatusChange = async (userId, newStatus) => {
    setActionError(null);
    try {
      await api.updateUserStatus(userId, newStatus);
      setActionSuccess(`Account #${userId} verification status updated to ${newStatus.toUpperCase()}.`);
      loadAll();
    } catch (err) {
      setActionError("Failed to update user status: " + err.message);
    }
  };

  const handleCreateBrokerQuote = async (e) => {
    e.preventDefault();
    if (!selectedReq || !chosenAircraftId) return;

    setSubmittingQuote(true);
    setActionError(null);
    try {
      await api.createQuote({
        request_id: selectedReq.request_id,
        aircraft_id: parseInt(chosenAircraftId, 10),
        commission_rate: parseFloat(commissionRate),
        status: "approved",
        round_trip: Boolean(selectedReq.return_at),
      });
      setSelectedReq(null);
      setActionSuccess("Quote successfully prepared, margin locked, and approved for client review!");
      loadAll();
    } catch (err) {
      setActionError("Failed to prepare quote: " + err.message);
    } finally {
      setSubmittingQuote(false);
    }
  };

  const filteredRequests = requests.filter(r => {
    if (filterStatus === 'all') return true;
    return r.status === filterStatus;
  });

  return (
    <div className="space-y-8 pb-16">
      
      {/* Header */}
      <div className="border-b border-navy-800 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-gold-400 font-mono text-xs uppercase tracking-widest font-semibold block mb-1">
            Broker / Admin Operations Desk
          </span>
          <h1 className="text-3xl font-luxury font-bold text-white tracking-wide">
            Brokerage Command Terminal &amp; Quote Approvals
          </h1>
          <p className="text-slate-300 text-sm mt-1">
            Review inbound client missions, adjust commission margins with live pricing previews, verify operators, and authorize quotes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gold-500/10 border border-gold-500/30 text-gold-400">
            <ShieldCheck className="w-4 h-4" /> Sovereign Air Brokerage Lic. #8892-AOC
          </span>
        </div>
      </div>

      {actionSuccess && (
        <div className="glass-panel-glow border-emerald-500/60 p-4 rounded-xl text-emerald-300 text-xs flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            {actionSuccess}
          </span>
          <button onClick={() => setActionSuccess(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {actionError && (
        <div className="bg-red-500/10 border border-red-500/40 p-4 rounded-xl text-red-300 text-xs flex items-center justify-between">
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)} className="text-red-400 hover:text-white">✕</button>
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-navy-950 border border-navy-800 p-5 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs uppercase tracking-wider font-semibold">Total Missions</span>
            <Plane className="w-4 h-4 text-gold-400" />
          </div>
          <div className="text-3xl font-luxury font-bold text-white">{stats?.total_requests || 0}</div>
          <div className="text-[11px] text-amber-400 mt-1">{stats?.pending_requests || 0} Pending Review</div>
        </div>

        <div className="bg-navy-950 border border-navy-800 p-5 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs uppercase tracking-wider font-semibold">Confirmed Bookings</span>
            <CheckCircle className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-luxury font-bold text-emerald-400">{stats?.confirmed_bookings || 0}</div>
          <div className="text-[11px] text-slate-400 mt-1">Confirmed charters</div>
        </div>

        <div className="bg-navy-950 border border-navy-800 p-5 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs uppercase tracking-wider font-semibold">Gross Charter Value</span>
            <DollarSign className="w-4 h-4 text-gold-400" />
          </div>
          <div className="text-3xl font-luxury font-bold text-white">
            {formatMoney(stats?.total_revenue || 0, currency)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Approved flight bookings</div>
        </div>

        <div className="bg-navy-950 border border-navy-800 p-5 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs uppercase tracking-wider font-semibold">Brokerage Margin</span>
            <TrendingUp className="w-4 h-4 text-gold-400" />
          </div>
          <div className="text-3xl font-luxury font-bold gold-gradient-text">
            {formatMoney(stats?.total_commission || 0, currency)}
          </div>
          <div className="text-[11px] text-gold-400 mt-1">Net broker profit</div>
        </div>
      </div>

      {/* Charter Requests Table with Status Filters */}
      <div className="bg-navy-950 border border-navy-800 rounded-2xl overflow-hidden shadow-xl space-y-4 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-navy-850 pb-4">
          <div>
            <h2 className="font-luxury font-bold text-lg text-white">
              Client Charter Requests &amp; Pipeline Management
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Review mission itineraries, configure commission margins, and advance statuses: Pending ➔ Quoted ➔ Confirmed ➔ Completed
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {['all', 'pending', 'quoted', 'confirmed', 'completed'].map(st => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider transition ${
                  filterStatus === st
                    ? 'gold-gradient-bg text-navy-950 font-bold'
                    : 'bg-navy-900 text-slate-300 hover:bg-navy-800'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-navy-900/60 text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="p-3.5">Mission ID</th>
                <th className="p-3.5">Client &amp; Company</th>
                <th className="p-3.5">Route</th>
                <th className="p-3.5">Departure</th>
                <th className="p-3.5">Pax</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Broker Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-850">
              {filteredRequests.map((req) => (
                <tr key={req.request_id} className="hover:bg-navy-900/40 transition">
                  <td className="p-3.5 font-mono font-bold text-gold-400">
                    #REQ-{req.request_id.toString().padStart(4, '0')}
                  </td>
                  <td className="p-3.5">
                    <div className="font-bold text-white">{req.client_name}</div>
                    <div className="text-[11px] text-slate-400">{req.client_company || req.client_email}</div>
                  </td>
                  <td className="p-3.5">
                    <div className="font-bold text-slate-200">
                      {req.origin_city} ({req.origin_iata}) ➔ {req.dest_city} ({req.dest_iata})
                    </div>
                  </td>
                  <td className="p-3.5 text-slate-300 font-mono">
                    {req.departure_at}
                  </td>
                  <td className="p-3.5 text-slate-200 font-semibold">
                    {req.passenger_count} Guests
                  </td>
                  <td className="p-3.5">
                    <select
                      value={req.status}
                      onChange={(e) => handleStatusChange(req.request_id, e.target.value)}
                      className="bg-navy-900 border border-navy-700 rounded-lg px-2.5 py-1 text-[11px] font-bold text-slate-200 focus:outline-none focus:border-gold-500"
                    >
                      <option value="pending">Pending</option>
                      <option value="quoted">Quoted</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      onClick={() => setSelectedReq(req)}
                      className="px-3 py-1.5 rounded-lg gold-gradient-bg text-navy-950 font-bold text-[11px] uppercase tracking-wider hover:brightness-110 active:scale-95 transition"
                    >
                      Prepare Quote
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Authorized Quotes Dossier Table */}
      <div className="bg-navy-950 border border-navy-800 rounded-2xl overflow-hidden shadow-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-navy-850 pb-3">
          <h2 className="font-luxury font-bold text-lg text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-gold-400" /> Authorized Quotes Dossier
          </h2>
          <span className="text-xs text-slate-400 font-mono">{quotes.length} Quotes Logged</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-navy-900/60 text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="p-3.5">Quote Ref</th>
                <th className="p-3.5">Client</th>
                <th className="p-3.5">Assigned Aircraft</th>
                <th className="p-3.5">Distance / Time</th>
                <th className="p-3.5">Base Price</th>
                <th className="p-3.5">Broker Margin</th>
                <th className="p-3.5">Total Quote</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-850">
              {quotes.map((q) => (
                <tr key={q.quote_id} className="hover:bg-navy-900/40 transition">
                  <td className="p-3.5 font-mono font-bold text-gold-400">
                    #QUO-{q.quote_id.toString().padStart(4, '0')}
                  </td>
                  <td className="p-3.5 text-white font-semibold">{q.client_name}</td>
                  <td className="p-3.5">
                    <div className="font-bold text-slate-200">{q.aircraft_model}</div>
                    <div className="text-[11px] text-slate-400 font-mono">{q.tail_number} ({q.aircraft_category})</div>
                  </td>
                  <td className="p-3.5 text-slate-300">
                    <div>{q.distance_nm.toLocaleString()} NM</div>
                    <div className="text-[11px] text-slate-500">{q.flight_time_hours} hrs</div>
                  </td>
                  <td className="p-3.5 text-slate-300">{formatMoney(q.base_price, currency)}</td>
                  <td className="p-3.5 font-bold text-gold-400">{formatMoney(q.commission_amount, currency)}</td>
                  <td className="p-3.5 font-luxury font-bold text-white text-sm">
                    {formatMoney(q.total_price, currency)}
                  </td>
                  <td className="p-3.5">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase ${
                      q.status === 'accepted'
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : q.status === 'rejected'
                        ? 'bg-red-500/15 text-red-400 border-red-500/30'
                        : 'bg-sky-500/15 text-sky-400 border-sky-500/30'
                    }`}>
                      {q.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      onClick={() => api.downloadQuotePdf(q.quote_id)}
                      className="p-1.5 rounded-md bg-navy-850 hover:bg-navy-750 text-gold-400 border border-gold-500/30 transition"
                      title="Download PDF"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Operator & User Verification Panel */}
      {usersList.length > 0 && (
        <div className="bg-navy-950 border border-navy-800 rounded-2xl overflow-hidden shadow-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-navy-850 pb-3">
            <h2 className="font-luxury font-bold text-lg text-white flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-400" /> Operator &amp; Account Verification
            </h2>
            <span className="text-xs text-slate-400 font-mono">{usersList.length} Accounts</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-navy-900/60 text-slate-400 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5">Name</th>
                  <th className="p-3.5">Organization</th>
                  <th className="p-3.5">Email</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5">Verification Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-850">
                {usersList.map((u) => (
                  <tr key={u.user_id} className="hover:bg-navy-900/40 transition">
                    <td className="p-3.5 font-bold text-white">{u.full_name}</td>
                    <td className="p-3.5 text-slate-300">{u.company_name || '—'}</td>
                    <td className="p-3.5 text-slate-400 font-mono">{u.email}</td>
                    <td className="p-3.5 uppercase font-bold text-gold-400">{u.role}</td>
                    <td className="p-3.5">
                      <select
                        value={u.status || 'active'}
                        onChange={(e) => handleUserStatusChange(u.user_id, e.target.value)}
                        className="bg-navy-900 border border-navy-700 rounded-lg px-2.5 py-1 text-[11px] font-bold text-slate-200 focus:border-gold-500 focus:outline-none"
                      >
                        <option value="verified">Verified Carrier</option>
                        <option value="active">Active</option>
                        <option value="pending">Pending Verification</option>
                        <option value="suspended">Suspended</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Prepare & Approve Quote with Live Cost Preview */}
      {selectedReq && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-navy-950 border border-gold-500/40 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-navy-800 pb-3">
              <div>
                <span className="text-[10px] font-mono text-gold-400 font-bold">
                  MISSION #REQ-{selectedReq.request_id}
                </span>
                <h3 className="font-luxury font-bold text-lg text-white">
                  Prepare Charter Quotation
                </h3>
              </div>
              <button onClick={() => setSelectedReq(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="bg-navy-900/60 p-3 rounded-xl border border-navy-800 text-xs text-slate-300 space-y-1">
              <div><b>Route:</b> {selectedReq.origin_city} ({selectedReq.origin_iata}) ➔ {selectedReq.dest_city} ({selectedReq.dest_iata})</div>
              <div><b>Client:</b> {selectedReq.client_name} ({selectedReq.client_company || selectedReq.client_email})</div>
              <div><b>Departure:</b> {selectedReq.departure_at} • {selectedReq.passenger_count} Guests</div>
            </div>

            <form onSubmit={handleCreateBrokerQuote} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 uppercase tracking-wider mb-1 font-semibold">
                  Select Aircraft for Mission
                </label>
                <select
                  value={chosenAircraftId}
                  onChange={(e) => setChosenAircraftId(e.target.value)}
                  className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white font-semibold focus:border-gold-500"
                >
                  {aircraftList.map((ac) => (
                    <option key={ac.aircraft_id} value={ac.aircraft_id}>
                      {ac.model} ({ac.tail_number}) - {ac.category} • {ac.seats} Seats • {formatMoney(ac.hourly_rate, currency)}/hr
                    </option>
                  ))}
                </select>
              </div>

              {/* Commission Slider */}
              <div className="bg-navy-900/80 p-4 rounded-xl border border-gold-500/20 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-300 font-semibold uppercase tracking-wider text-[11px]">
                    Broker Commission Margin
                  </span>
                  <span className="font-bold text-gold-400 text-sm font-mono">
                    {(commissionRate * 100).toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.25"
                  step="0.01"
                  value={commissionRate}
                  onChange={(e) => setCommissionRate(parseFloat(e.target.value))}
                  className="w-full accent-gold-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>5% (Wholesale)</span>
                  <span>12% (Standard Sovereign)</span>
                  <span>25% (High Concierge)</span>
                </div>
              </div>

              {/* Live Cost Preview */}
              {previewCalc && (
                <div className="bg-navy-900 border border-gold-500/30 rounded-xl p-4 space-y-1.5 text-xs">
                  <div className="text-[10px] uppercase tracking-wider text-gold-400 font-bold mb-1">
                    Live Quotation Preview ({previewCalc.route_distance_nm} NM • {previewCalc.flight_time_hours} hrs)
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Base Charter Operations:</span>
                    <span>{formatMoney(previewCalc.pricing.base_price, currency)}</span>
                  </div>
                  <div className="flex justify-between text-gold-400">
                    <span>Brokerage Commission ({(commissionRate * 100).toFixed(0)}%):</span>
                    <span>+{formatMoney(previewCalc.pricing.commission_amount, currency)}</span>
                  </div>
                  <div className="flex justify-between border-t border-navy-800 pt-1.5 font-luxury font-bold text-sm text-white">
                    <span>Total Client Quote:</span>
                    <span className="gold-gradient-text">{formatMoney(previewCalc.pricing.total_price, currency)}</span>
                  </div>
                </div>
              )}

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedReq(null)}
                  className="px-4 py-2 rounded-lg bg-navy-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingQuote}
                  className="px-5 py-2.5 rounded-lg gold-gradient-bg text-navy-950 font-bold uppercase tracking-wider hover:brightness-110 active:scale-95 transition flex items-center gap-2 shadow-lg"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {submittingQuote ? 'Authorizing...' : 'Authorize & Issue Quote'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
