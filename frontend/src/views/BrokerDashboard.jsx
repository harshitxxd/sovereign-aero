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

  const [selectedReq, setSelectedReq] = useState(null);
  const [chosenAircraftId, setChosenAircraftId] = useState('');
  const [commissionRate, setCommissionRate] = useState(0.08);
  const [previewCalc, setPreviewCalc] = useState(null);
  const [submittingQuote, setSubmittingQuote] = useState(false);
  const [actionSuccess, setActionSuccess] = useState(null);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    loadAll();
  }, []);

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
      <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-blue-700 font-mono text-xs uppercase tracking-widest font-bold block mb-1">
            Broker / Admin Operations Desk
          </span>
          <h1 className="text-4xl font-luxury font-bold text-slate-900">
            Brokerage Command Terminal &amp; Quote Approvals
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            Review inbound client missions, adjust commission margins with live pricing previews, verify operators, and authorize quotes.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-gold-50 border border-gold-300/60 text-gold-700">
          <ShieldCheck className="w-4 h-4" /> Sovereign Air Brokerage Lic. #8892-AOC
        </span>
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

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        <div className="terminal-card p-5 rounded-2xl">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs uppercase tracking-wider font-semibold">Total Missions</span>
            <Plane className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-3xl font-luxury font-bold text-slate-900">{stats?.total_requests || 0}</div>
          <div className="text-[11px] text-amber-700 font-medium mt-1">{stats?.pending_requests || 0} Pending Review</div>
        </div>

        <div className="terminal-card p-5 rounded-2xl">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs uppercase tracking-wider font-semibold">Confirmed Bookings</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-luxury font-bold text-emerald-700">{stats?.confirmed_bookings || 0}</div>
          <div className="text-[11px] text-slate-500 mt-1">Confirmed charters</div>
        </div>

        <div className="terminal-card p-5 rounded-2xl">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs uppercase tracking-wider font-semibold">Gross Charter Value</span>
            <DollarSign className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-3xl font-luxury font-bold text-slate-900">
            {formatMoney(stats?.total_revenue || 0, currency)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Approved flight bookings</div>
        </div>

        <div className="terminal-card p-5 rounded-2xl">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs uppercase tracking-wider font-semibold">Brokerage Margin</span>
            <TrendingUp className="w-4 h-4 text-gold-600" />
          </div>
          <div className="text-3xl font-luxury font-bold gold-accent-text">
            {formatMoney(stats?.total_commission || 0, currency)}
          </div>
          <div className="text-[11px] text-gold-700 font-medium mt-1">Net broker profit</div>
        </div>
      </div>

      {/* Charter Requests Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm space-y-4 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="font-luxury font-bold text-xl text-slate-900">
              Client Charter Requests &amp; Pipeline Management
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review mission itineraries, configure commission margins, and advance statuses: Pending → Quoted → Confirmed → Completed
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['all', 'pending', 'quoted', 'confirmed', 'completed'].map(st => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider transition ${
                  filterStatus === st
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-200">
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
            <tbody className="divide-y divide-slate-100">
              {filteredRequests.map((req) => (
                <tr key={req.request_id} className="hover:bg-slate-50/80 transition">
                  <td className="p-3.5 font-mono font-bold text-blue-700">
                    #REQ-{req.request_id.toString().padStart(4, '0')}
                  </td>
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900">{req.client_name}</div>
                    <div className="text-[11px] text-slate-500">{req.client_company || req.client_email}</div>
                  </td>
                  <td className="p-3.5 font-bold text-slate-800">
                    {req.origin_city} ({req.origin_iata}) → {req.dest_city} ({req.dest_iata})
                  </td>
                  <td className="p-3.5 text-slate-600 font-mono">
                    {req.departure_at}
                  </td>
                  <td className="p-3.5 text-slate-700 font-semibold">
                    {req.passenger_count} Guests
                  </td>
                  <td className="p-3.5">
                    <select
                      value={req.status}
                      onChange={(e) => handleStatusChange(req.request_id, e.target.value)}
                      className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-[11px] font-bold text-slate-800 focus:outline-none focus:border-blue-600"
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
                      className="px-3 py-1.5 rounded-xl cobalt-btn font-bold text-[11px] uppercase tracking-wider"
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

      {/* Authorized Quotes Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 className="font-luxury font-bold text-xl text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" /> Authorized Quotes Dossier
          </h2>
          <span className="text-xs text-slate-500 font-mono">{quotes.length} Quotes Logged</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-200">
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
            <tbody className="divide-y divide-slate-100">
              {quotes.map((q) => (
                <tr key={q.quote_id} className="hover:bg-slate-50/80 transition">
                  <td className="p-3.5 font-mono font-bold text-blue-700">
                    #QUO-{q.quote_id.toString().padStart(4, '0')}
                  </td>
                  <td className="p-3.5 text-slate-900 font-semibold">{q.client_name}</td>
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900">{q.aircraft_model}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{q.tail_number} ({q.aircraft_category})</div>
                  </td>
                  <td className="p-3.5 text-slate-600">
                    <div className="font-mono font-medium">{q.distance_nm.toLocaleString()} NM</div>
                    <div className="text-[11px] text-slate-500 font-mono">{q.flight_time_hours} hrs</div>
                  </td>
                  <td className="p-3.5 text-slate-700">{formatMoney(q.base_price, currency)}</td>
                  <td className="p-3.5 font-bold text-gold-700">{formatMoney(q.commission_amount, currency)}</td>
                  <td className="p-3.5 font-luxury font-bold text-slate-900 text-base">
                    {formatMoney(q.total_price, currency)}
                  </td>
                  <td className="p-3.5">
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase ${
                      q.status === 'accepted'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : q.status === 'rejected'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : 'bg-blue-50 text-blue-700 border-blue-200'
                    }`}>
                      {q.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      onClick={() => api.downloadQuotePdf(q.quote_id)}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-blue-700 border border-slate-200 transition"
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

      {/* Operator & User Verification */}
      {usersList.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="font-luxury font-bold text-xl text-slate-900 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-600" /> Operator &amp; Account Verification
            </h2>
            <span className="text-xs text-slate-500 font-mono">{usersList.length} Accounts</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Name</th>
                  <th className="p-3.5">Organization</th>
                  <th className="p-3.5">Email</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5">Verification Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersList.map((u) => (
                  <tr key={u.user_id} className="hover:bg-slate-50/80 transition">
                    <td className="p-3.5 font-bold text-slate-900">{u.full_name}</td>
                    <td className="p-3.5 text-slate-600">{u.company_name || '—'}</td>
                    <td className="p-3.5 text-slate-500 font-mono">{u.email}</td>
                    <td className="p-3.5 uppercase font-bold text-blue-700">{u.role}</td>
                    <td className="p-3.5">
                      <select
                        value={u.status || 'active'}
                        onChange={(e) => handleUserStatusChange(u.user_id, e.target.value)}
                        className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-[11px] font-bold text-slate-800 focus:border-blue-600 focus:outline-none"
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

      {/* Modal: Prepare Quote */}
      {selectedReq && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-mono text-blue-700 font-bold">
                  MISSION #REQ-{selectedReq.request_id}
                </span>
                <h3 className="font-luxury font-bold text-2xl text-slate-900">
                  Prepare Charter Quotation
                </h3>
              </div>
              <button onClick={() => setSelectedReq(null)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs text-slate-700 space-y-1">
              <div><b>Route:</b> {selectedReq.origin_city} ({selectedReq.origin_iata}) → {selectedReq.dest_city} ({selectedReq.dest_iata})</div>
              <div><b>Client:</b> {selectedReq.client_name} ({selectedReq.client_company || selectedReq.client_email})</div>
              <div><b>Departure:</b> {selectedReq.departure_at} • {selectedReq.passenger_count} Guests</div>
            </div>

            <form onSubmit={handleCreateBrokerQuote} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-600 uppercase tracking-wider mb-1 font-semibold">
                  Select Aircraft for Mission
                </label>
                <select
                  value={chosenAircraftId}
                  onChange={(e) => setChosenAircraftId(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 font-semibold focus:border-blue-600"
                >
                  {aircraftList.map((ac) => (
                    <option key={ac.aircraft_id} value={ac.aircraft_id}>
                      {ac.model} ({ac.tail_number}) - {ac.category} • {ac.seats} Seats • {formatMoney(ac.hourly_rate, currency)}/hr
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                    Broker Commission Margin
                  </span>
                  <span className="font-bold text-blue-700 text-sm font-mono">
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
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>5% (Wholesale)</span>
                  <span>8% (Standard Sovereign)</span>
                  <span>25% (High Concierge)</span>
                </div>
              </div>

              {previewCalc && (
                <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-4 space-y-1.5 text-xs">
                  <div className="text-[10px] uppercase tracking-wider text-blue-700 font-bold mb-1">
                    Live Quotation Preview ({previewCalc.route_distance_nm} NM • {previewCalc.flight_time_hours} hrs)
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Base Charter Operations:</span>
                    <span className="font-medium text-slate-900">{formatMoney(previewCalc.pricing.base_price, currency)}</span>
                  </div>
                  <div className="flex justify-between text-gold-700 font-medium">
                    <span>Brokerage Commission ({(commissionRate * 100).toFixed(0)}%):</span>
                    <span>+{formatMoney(previewCalc.pricing.commission_amount, currency)}</span>
                  </div>
                  <div className="flex justify-between border-t border-blue-200 pt-1.5 font-luxury font-bold text-base text-slate-900">
                    <span>Total Client Quote:</span>
                    <span>{formatMoney(previewCalc.pricing.total_price, currency)}</span>
                  </div>
                </div>
              )}

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedReq(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingQuote}
                  className="px-5 py-2.5 rounded-xl cobalt-btn font-bold uppercase tracking-wider flex items-center gap-2"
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
