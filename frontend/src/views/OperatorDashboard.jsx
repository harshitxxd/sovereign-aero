import React, { useState, useEffect } from 'react';
import {
  Plane,
  Plus,
  Tag,
  CheckCircle,
  Trash2,
  Save
} from 'lucide-react';
import AirportSearchInput from '../components/AirportSearchInput';
import { api, formatMoney } from '../api';

export default function OperatorDashboard({ currency = "USD" }) {
  const [fleet, setFleet] = useState([]);
  const [emptyLegs, setEmptyLegs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rateEdits, setRateEdits] = useState({});

  const [showAddAircraft, setShowAddAircraft] = useState(false);
  const [showPostEmptyLeg, setShowPostEmptyLeg] = useState(false);
  const [actionSuccess, setActionSuccess] = useState(null);
  const [actionError, setActionError] = useState(null);

  const [newAircraft, setNewAircraft] = useState({
    tail_number: 'N789EX',
    model: 'Hawker 900XP',
    category: 'Midsize Jet',
    seats: 8,
    range_nm: 2900,
    speed_knots: 448,
    hourly_rate: 5400,
    amenities: 'Stand-up cabin, High-Speed Wi-Fi, Full Private Lavatory, Collins Pro Line 21',
    image_url: ''
  });

  const [elAircraftId, setElAircraftId] = useState('');
  const [elOrigin, setElOrigin] = useState(null);
  const [elDest, setElDest] = useState(null);
  const [elWindow, setElWindow] = useState('2026-12-24 to 2026-12-26');
  const [elSeats, setElSeats] = useState(8);
  const [elRegPrice, setElRegPrice] = useState(21000);
  const [elDiscPrice, setElDiscPrice] = useState(7900);
  const [elNotes, setElNotes] = useState('Repositioning to Miami FBO. VIP catering included.');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const fleetData = await api.getAircraft();
      setFleet(fleetData);
      const rates = {};
      fleetData.forEach((a) => {
        rates[a.aircraft_id] = a.hourly_rate;
      });
      setRateEdits(rates);
      if (fleetData.length > 0 && !elAircraftId) {
        setElAircraftId(fleetData[0].aircraft_id);
      }
      const deals = await api.getEmptyLegs();
      setEmptyLegs(deals);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAircraft = async (e) => {
    e.preventDefault();
    setActionError(null);
    try {
      await api.createAircraft({
        ...newAircraft,
        seats: parseInt(newAircraft.seats, 10),
        range_nm: parseInt(newAircraft.range_nm, 10),
        speed_knots: parseInt(newAircraft.speed_knots, 10),
        hourly_rate: parseFloat(newAircraft.hourly_rate),
      });
      setShowAddAircraft(false);
      setActionSuccess("New aircraft successfully added to operator fleet!");
      loadData();
    } catch (err) {
      setActionError("Failed to add aircraft: " + err.message);
    }
  };

  const handleUpdateAircraft = async (aircraftId, payload, msg) => {
    setActionError(null);
    try {
      await api.updateAircraft(aircraftId, payload);
      setActionSuccess(msg);
      loadData();
    } catch (err) {
      setActionError("Update failed: " + err.message);
    }
  };

  const handleDeleteAircraft = async (aircraftId, model) => {
    setActionError(null);
    try {
      await api.deleteAircraft(aircraftId);
      setActionSuccess(`Removed ${model} from fleet.`);
      loadData();
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handlePostEmptyLeg = async (e) => {
    e.preventDefault();
    setActionError(null);
    if (!elOrigin || !elDest) {
      setActionError("Please select both origin and destination airports for the empty-leg route.");
      return;
    }
    try {
      await api.createEmptyLeg({
        aircraft_id: parseInt(elAircraftId, 10),
        origin_airport_id: elOrigin.airport_id,
        destination_airport_id: elDest.airport_id,
        departure_window: elWindow,
        available_seats: parseInt(elSeats, 10),
        regular_price: parseFloat(elRegPrice),
        discount_price: parseFloat(elDiscPrice),
        notes: elNotes
      });
      setShowPostEmptyLeg(false);
      setActionSuccess("Empty-leg deal published live to marketplace!");
      loadData();
    } catch (err) {
      setActionError("Failed to publish empty leg: " + err.message);
    }
  };

  const handleDeleteEmptyLeg = async (dealId) => {
    setActionError(null);
    try {
      await api.deleteEmptyLeg(dealId);
      setActionSuccess(`Empty-leg deal #${dealId} removed from marketplace.`);
      loadData();
    } catch (err) {
      setActionError(err.message);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-blue-700 font-mono text-xs uppercase tracking-widest font-bold block mb-1">
            Part 135 Operator Terminal
          </span>
          <h1 className="text-4xl font-luxury font-bold text-slate-900">
            Fleet Operations &amp; Empty-Leg Yield Management
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            Manage tail availability, update live base hourly rates, register aircraft, and monetize repositioning flight legs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAddAircraft(true)}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4 text-blue-600" /> Add Aircraft
          </button>

          <button
            onClick={() => setShowPostEmptyLeg(true)}
            className="px-4 py-2.5 rounded-xl cobalt-btn font-bold text-xs uppercase tracking-wider flex items-center gap-2"
          >
            <Tag className="w-4 h-4" /> Post Empty Leg Deal
          </button>
        </div>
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

      {/* Overview KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="terminal-card p-5 rounded-2xl">
          <span className="text-xs uppercase text-slate-500 font-semibold block tracking-wider">Fleet Aircraft Count</span>
          <span className="text-3xl font-luxury font-bold text-slate-900 mt-1 block">{fleet.length}</span>
          <span className="text-[11px] text-emerald-700 font-medium mt-1 block">
            {fleet.filter((a) => a.availability_status === 'available').length} Available for Instant Charter
          </span>
        </div>

        <div className="terminal-card p-5 rounded-2xl">
          <span className="text-xs uppercase text-slate-500 font-semibold block tracking-wider">Active Empty-Leg Deals</span>
          <span className="text-3xl font-luxury font-bold text-blue-700 mt-1 block">{emptyLegs.length}</span>
          <span className="text-[11px] text-slate-500 mt-1 block">Listed on consumer marketplace</span>
        </div>

        <div className="terminal-card p-5 rounded-2xl">
          <span className="text-xs uppercase text-slate-500 font-semibold block tracking-wider">Avg Base Hourly Rate</span>
          <span className="text-3xl font-luxury font-bold text-slate-900 mt-1 block">
            {fleet.length ? formatMoney(Math.round(fleet.reduce((acc, a) => acc + a.hourly_rate, 0) / fleet.length), currency) : formatMoney(0, currency)} / hr
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block">Direct operator revenue yield</span>
        </div>
      </div>

      {/* Fleet Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-luxury font-bold text-xl text-slate-900 flex items-center gap-2">
            <Plane className="w-5 h-5 text-blue-600" /> Managed Aircraft Fleet
          </h2>
          <span className="text-xs text-slate-500 font-mono">{fleet.length} Tails Active</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-200">
              <tr>
                <th className="p-4">Tail</th>
                <th className="p-4">Model &amp; Category</th>
                <th className="p-4">Capacity</th>
                <th className="p-4">Range &amp; Speed</th>
                <th className="p-4">Base Hourly Rate (USD)</th>
                <th className="p-4">Operational Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fleet.map((ac) => (
                <tr key={ac.aircraft_id} className="hover:bg-slate-50/80 transition">
                  <td className="p-4 font-mono font-bold text-blue-700">{ac.tail_number}</td>
                  <td className="p-4">
                    <div className="font-bold text-slate-900">{ac.model}</div>
                    <div className="text-[11px] text-slate-500">{ac.category}</div>
                  </td>
                  <td className="p-4 text-slate-700 font-semibold">{ac.seats} Guests</td>
                  <td className="p-4 text-slate-700">
                    <div className="font-mono font-medium">{ac.range_nm.toLocaleString()} NM</div>
                    <div className="text-[11px] text-slate-500 font-mono">{ac.speed_knots} kts cruise</div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-500 font-semibold">$</span>
                      <input
                        type="number"
                        step="100"
                        value={rateEdits[ac.aircraft_id] ?? ac.hourly_rate}
                        onChange={(e) =>
                          setRateEdits({ ...rateEdits, [ac.aircraft_id]: e.target.value })
                        }
                        className="w-24 bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-900 font-mono focus:border-blue-600 focus:outline-none"
                      />
                      <button
                        type="button"
                        title="Save Hourly Rate"
                        onClick={() =>
                          handleUpdateAircraft(
                            ac.aircraft_id,
                            { hourly_rate: parseFloat(rateEdits[ac.aircraft_id]) },
                            `Updated ${ac.model} hourly rate to $${Number(rateEdits[ac.aircraft_id]).toLocaleString()}/hr.`
                          )
                        }
                        className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition"
                      >
                        <Save className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="p-4">
                    <select
                      value={ac.availability_status || 'available'}
                      onChange={(e) =>
                        handleUpdateAircraft(
                          ac.aircraft_id,
                          { availability_status: e.target.value },
                          `${ac.model} status set to ${e.target.value.toUpperCase()}.`
                        )
                      }
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase border focus:outline-none cursor-pointer ${
                        ac.availability_status === 'available'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : ac.availability_status === 'maintenance'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-blue-50 text-blue-700 border-blue-200'
                      }`}
                    >
                      <option value="available">Available</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="chartered">Chartered</option>
                    </select>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteAircraft(ac.aircraft_id, ac.model)}
                      className="p-1.5 rounded-lg bg-white hover:bg-red-50 text-slate-400 hover:text-red-600 border border-slate-200 transition"
                      title="Remove Aircraft"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Active Empty Legs Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-luxury font-bold text-xl text-slate-900 flex items-center gap-2">
            <Tag className="w-5 h-5 text-emerald-600" /> Published Empty-Leg Postings
          </h2>
          <span className="text-xs text-slate-500 font-mono">{emptyLegs.length} Live Deals</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-200">
              <tr>
                <th className="p-4">Deal</th>
                <th className="p-4">Route</th>
                <th className="p-4">Aircraft</th>
                <th className="p-4">Window</th>
                <th className="p-4">Deal Price</th>
                <th className="p-4 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {emptyLegs.map((deal) => (
                <tr key={deal.empty_leg_id} className="hover:bg-slate-50/80 transition">
                  <td className="p-4 font-mono font-bold text-emerald-700">#EL-{deal.empty_leg_id}</td>
                  <td className="p-4 font-semibold text-slate-900">
                    {deal.origin_city} ({deal.origin_iata}) → {deal.dest_city} ({deal.dest_iata})
                  </td>
                  <td className="p-4 text-slate-600">{deal.aircraft_model} ({deal.tail_number})</td>
                  <td className="p-4 text-slate-500">{deal.departure_window}</td>
                  <td className="p-4 font-bold text-emerald-700">{formatMoney(deal.discount_price, currency)}</td>
                  <td className="p-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteEmptyLeg(deal.empty_leg_id)}
                      className="p-1.5 rounded-lg bg-white hover:bg-red-50 text-slate-400 hover:text-red-600 border border-slate-200 transition"
                      title="Withdraw Deal"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Add Aircraft */}
      {showAddAircraft && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-luxury font-bold text-2xl text-slate-900">Add New Fleet Aircraft</h3>
              <button onClick={() => setShowAddAircraft(false)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <form onSubmit={handleAddAircraft} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Tail / Reg Number</label>
                  <input
                    type="text"
                    required
                    value={newAircraft.tail_number}
                    onChange={(e) => setNewAircraft({ ...newAircraft, tail_number: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Model Name</label>
                  <input
                    type="text"
                    required
                    value={newAircraft.model}
                    onChange={(e) => setNewAircraft({ ...newAircraft, model: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Category</label>
                  <select
                    value={newAircraft.category}
                    onChange={(e) => setNewAircraft({ ...newAircraft, category: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900"
                  >
                    <option value="Light Jet">Light Jet</option>
                    <option value="Midsize Jet">Midsize Jet</option>
                    <option value="Super Midsize">Super Midsize</option>
                    <option value="Heavy Jet">Heavy Jet</option>
                    <option value="Ultra Long Range">Ultra Long Range</option>
                    <option value="Turboprop">Turboprop</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Passenger Seats</label>
                  <input
                    type="number"
                    required
                    value={newAircraft.seats}
                    onChange={(e) => setNewAircraft({ ...newAircraft, seats: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Range (NM)</label>
                  <input
                    type="number"
                    required
                    value={newAircraft.range_nm}
                    onChange={(e) => setNewAircraft({ ...newAircraft, range_nm: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Speed (Knots)</label>
                  <input
                    type="number"
                    required
                    value={newAircraft.speed_knots}
                    onChange={(e) => setNewAircraft({ ...newAircraft, speed_knots: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Hourly Rate ($)</label>
                  <input
                    type="number"
                    required
                    value={newAircraft.hourly_rate}
                    onChange={(e) => setNewAircraft({ ...newAircraft, hourly_rate: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Amenities Description</label>
                <textarea
                  rows="2"
                  value={newAircraft.amenities}
                  onChange={(e) => setNewAircraft({ ...newAircraft, amenities: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddAircraft(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl cobalt-btn font-bold uppercase tracking-wider"
                >
                  Save Aircraft
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Post Empty Leg */}
      {showPostEmptyLeg && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-luxury font-bold text-2xl text-slate-900 flex items-center gap-2">
                <Tag className="w-5 h-5 text-emerald-600" /> Post Empty-Leg Deal
              </h3>
              <button onClick={() => setShowPostEmptyLeg(false)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <form onSubmit={handlePostEmptyLeg} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Assigned Aircraft</label>
                <select
                  value={elAircraftId}
                  onChange={(e) => setElAircraftId(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 font-semibold"
                >
                  {fleet.map(a => (
                    <option key={a.aircraft_id} value={a.aircraft_id}>
                      {a.model} ({a.tail_number}) - {a.category}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <AirportSearchInput
                  label="Origin Airport"
                  placeholder="Departure airport..."
                  value={elOrigin}
                  onSelect={setElOrigin}
                  isOrigin={true}
                />
                <AirportSearchInput
                  label="Destination Airport"
                  placeholder="Arrival airport..."
                  value={elDest}
                  onSelect={setElDest}
                  isOrigin={false}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Departure Window</label>
                  <input
                    type="text"
                    required
                    value={elWindow}
                    onChange={(e) => setElWindow(e.target.value)}
                    placeholder="e.g. 2026-12-24 to 2026-12-26"
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Available Seats</label>
                  <input
                    type="number"
                    required
                    value={elSeats}
                    onChange={(e) => setElSeats(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Regular Rate ($)</label>
                  <input
                    type="number"
                    required
                    value={elRegPrice}
                    onChange={(e) => setElRegPrice(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-emerald-700 uppercase tracking-wider mb-1 font-bold">Deal Price ($)</label>
                  <input
                    type="number"
                    required
                    value={elDiscPrice}
                    onChange={(e) => setElDiscPrice(e.target.value)}
                    className="w-full bg-emerald-50 border border-emerald-300 rounded-xl p-2.5 text-emerald-800 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Repositioning Notes</label>
                <textarea
                  rows="2"
                  value={elNotes}
                  onChange={(e) => setElNotes(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowPostEmptyLeg(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold uppercase tracking-wider"
                >
                  Publish Deal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
