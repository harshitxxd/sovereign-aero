import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  Plane,
  Plus,
  DollarSign,
  Tag,
  CheckCircle,
  ToggleLeft,
  ToggleRight,
  Shield,
  Layers,
  Calendar
} from 'lucide-react';
import AirportSearchInput from '../components/AirportSearchInput';
import { api } from '../api';

export default function OperatorDashboard() {
  const [fleet, setFleet] = useState([]);
  const [emptyLegs, setEmptyLegs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal / Form States
  const [showAddAircraft, setShowAddAircraft] = useState(false);
  const [showPostEmptyLeg, setShowPostEmptyLeg] = useState(false);
  const [actionSuccess, setActionSuccess] = useState(null);

  // New Aircraft Form
  const [newAircraft, setNewAircraft] = useState({
    tail_number: 'N789EX',
    model: 'Hawker 900XP',
    category: 'Midsize Jet',
    seats: 8,
    range_nm: 2900,
    speed_knots: 448,
    hourly_rate: 5400,
    amenities: 'Stand-up cabin, High-Speed Wi-Fi, Full Private Lavatory, Collins Pro Line 21',
    image_url: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=800&q=80'
  });

  // Empty Leg Form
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
    try {
      await api.createAircraft({
        ...newAircraft,
        seats: parseInt(newAircraft.seats),
        range_nm: parseInt(newAircraft.range_nm),
        speed_knots: parseInt(newAircraft.speed_knots),
        hourly_rate: parseFloat(newAircraft.hourly_rate),
      });
      setShowAddAircraft(false);
      setActionSuccess("New aircraft successfully added to operator fleet!");
      loadData();
    } catch (err) {
      alert("Failed to add aircraft: " + err.message);
    }
  };

  const handlePostEmptyLeg = async (e) => {
    e.preventDefault();
    if (!elOrigin || !elDest) {
      alert("Please select both origin and destination airports for the empty-leg route.");
      return;
    }
    try {
      await api.createEmptyLeg({
        aircraft_id: parseInt(elAircraftId),
        origin_airport_id: elOrigin.airport_id,
        destination_airport_id: elDest.airport_id,
        departure_window: elWindow,
        available_seats: parseInt(elSeats),
        regular_price: parseFloat(elRegPrice),
        discount_price: parseFloat(elDiscPrice),
        notes: elNotes
      });
      setShowPostEmptyLeg(false);
      setActionSuccess("Empty-leg deal published live to marketplace!");
      loadData();
    } catch (err) {
      alert("Failed to publish empty leg: " + err.message);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      
      {/* Header */}
      <div className="border-b border-navy-800 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-gold-400 font-mono text-xs uppercase tracking-widest font-semibold block mb-1">
            Part 135 Operator Terminal
          </span>
          <h1 className="text-3xl font-luxury font-bold text-white tracking-wide">
            Fleet Operations & Empty-Leg Yield Management
          </h1>
          <p className="text-slate-300 text-sm mt-1">
            Manage your tail numbers, update base hourly rates, and monetize repositioning flight legs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAddAircraft(true)}
            className="px-4 py-2.5 rounded-lg bg-navy-800 hover:bg-navy-750 text-slate-100 border border-gold-500/30 font-bold text-xs uppercase tracking-wider transition flex items-center gap-2"
          >
            <Plus className="w-4 h-4 text-gold-400" /> Add Aircraft
          </button>

          <button
            onClick={() => setShowPostEmptyLeg(true)}
            className="px-4 py-2.5 rounded-lg gold-gradient-bg text-navy-950 font-bold text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all flex items-center gap-2 shadow-lg shadow-gold-500/20"
          >
            <Tag className="w-4 h-4" /> Post Empty Leg Deal
          </button>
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

      {/* Fleet Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-navy-950 border border-navy-800 p-5 rounded-2xl">
          <span className="text-xs uppercase text-slate-400 block tracking-wider">Fleet Aircraft Count</span>
          <span className="text-3xl font-luxury font-bold text-white mt-1 block">{fleet.length}</span>
          <span className="text-[11px] text-emerald-400 mt-1 block">Active Part 135 Air Carrier Fleet</span>
        </div>

        <div className="bg-navy-950 border border-navy-800 p-5 rounded-2xl">
          <span className="text-xs uppercase text-slate-400 block tracking-wider">Active Empty-Leg Deals</span>
          <span className="text-3xl font-luxury font-bold text-gold-400 mt-1 block">{emptyLegs.length}</span>
          <span className="text-[11px] text-slate-400 mt-1 block">Listed on consumer marketplace</span>
        </div>

        <div className="bg-navy-950 border border-navy-800 p-5 rounded-2xl">
          <span className="text-xs uppercase text-slate-400 block tracking-wider">Avg Base Hourly Rate</span>
          <span className="text-3xl font-luxury font-bold text-slate-200 mt-1 block">
            ${fleet.length ? Math.round(fleet.reduce((acc, a) => acc + a.hourly_rate, 0) / fleet.length).toLocaleString() : '0'} / hr
          </span>
          <span className="text-[11px] text-slate-400 mt-1 block">Direct operator revenue yield</span>
        </div>
      </div>

      {/* Fleet Aircraft Table */}
      <div className="bg-navy-950 border border-navy-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-navy-800 flex items-center justify-between">
          <h2 className="font-luxury font-bold text-lg text-white flex items-center gap-2">
            <Plane className="w-5 h-5 text-gold-400" /> Managed Aircraft Fleet
          </h2>
          <span className="text-xs text-slate-400 font-mono">{fleet.length} Tails Active</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-navy-900/60 text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="p-4">Tail Number</th>
                <th className="p-4">Model & Category</th>
                <th className="p-4">Capacity</th>
                <th className="p-4">Range & Speed</th>
                <th className="p-4">Base Hourly Rate</th>
                <th className="p-4">Home Base</th>
                <th className="p-4">Operational Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-850">
              {fleet.map((ac) => (
                <tr key={ac.aircraft_id} className="hover:bg-navy-900/40 transition">
                  <td className="p-4 font-mono font-bold text-gold-400">{ac.tail_number}</td>
                  <td className="p-4">
                    <div className="font-bold text-white">{ac.model}</div>
                    <div className="text-[11px] text-slate-400">{ac.category}</div>
                  </td>
                  <td className="p-4 text-slate-200 font-semibold">{ac.seats} Guests</td>
                  <td className="p-4 text-slate-300">
                    <div>{ac.range_nm.toLocaleString()} NM</div>
                    <div className="text-[11px] text-slate-500">{ac.speed_knots} kts cruise</div>
                  </td>
                  <td className="p-4 font-bold text-white font-mono text-sm">
                    ${ac.hourly_rate.toLocaleString()} <span className="text-slate-500 text-[10px]">/hr</span>
                  </td>
                  <td className="p-4 text-slate-300">
                    {ac.home_city || 'New York'} ({ac.home_iata || 'TEB'})
                  </td>
                  <td className="p-4">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      AVAILABLE
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Add Aircraft */}
      {showAddAircraft && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-navy-950 border border-gold-500/40 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-navy-800 pb-3">
              <h3 className="font-luxury font-bold text-lg text-white">Add New Fleet Aircraft</h3>
              <button onClick={() => setShowAddAircraft(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddAircraft} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 uppercase tracking-wider mb-1">Tail / Reg Number</label>
                  <input
                    type="text"
                    required
                    value={newAircraft.tail_number}
                    onChange={(e) => setNewAircraft({ ...newAircraft, tail_number: e.target.value })}
                    className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 uppercase tracking-wider mb-1">Model Name</label>
                  <input
                    type="text"
                    required
                    value={newAircraft.model}
                    onChange={(e) => setNewAircraft({ ...newAircraft, model: e.target.value })}
                    className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 uppercase tracking-wider mb-1">Category</label>
                  <select
                    value={newAircraft.category}
                    onChange={(e) => setNewAircraft({ ...newAircraft, category: e.target.value })}
                    className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white"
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
                  <label className="block text-slate-400 uppercase tracking-wider mb-1">Passenger Seats</label>
                  <input
                    type="number"
                    required
                    value={newAircraft.seats}
                    onChange={(e) => setNewAircraft({ ...newAircraft, seats: e.target.value })}
                    className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 uppercase tracking-wider mb-1">Range (NM)</label>
                  <input
                    type="number"
                    required
                    value={newAircraft.range_nm}
                    onChange={(e) => setNewAircraft({ ...newAircraft, range_nm: e.target.value })}
                    className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 uppercase tracking-wider mb-1">Speed (Knots)</label>
                  <input
                    type="number"
                    required
                    value={newAircraft.speed_knots}
                    onChange={(e) => setNewAircraft({ ...newAircraft, speed_knots: e.target.value })}
                    className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 uppercase tracking-wider mb-1">Hourly Rate ($)</label>
                  <input
                    type="number"
                    required
                    value={newAircraft.hourly_rate}
                    onChange={(e) => setNewAircraft({ ...newAircraft, hourly_rate: e.target.value })}
                    className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 uppercase tracking-wider mb-1">Amenities Description</label>
                <textarea
                  rows="2"
                  value={newAircraft.amenities}
                  onChange={(e) => setNewAircraft({ ...newAircraft, amenities: e.target.value })}
                  className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddAircraft(false)}
                  className="px-4 py-2 rounded-lg bg-navy-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg gold-gradient-bg text-navy-950 font-bold uppercase tracking-wider"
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
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-navy-950 border border-emerald-500/40 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-navy-800 pb-3">
              <h3 className="font-luxury font-bold text-lg text-white flex items-center gap-2">
                <Tag className="w-5 h-5 text-emerald-400" /> Post Empty-Leg Deal
              </h3>
              <button onClick={() => setShowPostEmptyLeg(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handlePostEmptyLeg} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 uppercase tracking-wider mb-1">Assigned Aircraft</label>
                <select
                  value={elAircraftId}
                  onChange={(e) => setElAircraftId(e.target.value)}
                  className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white font-semibold"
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
                  <label className="block text-slate-400 uppercase tracking-wider mb-1">Departure Window</label>
                  <input
                    type="text"
                    required
                    value={elWindow}
                    onChange={(e) => setElWindow(e.target.value)}
                    placeholder="e.g. 2026-12-24 to 2026-12-26"
                    className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 uppercase tracking-wider mb-1">Available Seats</label>
                  <input
                    type="number"
                    required
                    value={elSeats}
                    onChange={(e) => setElSeats(e.target.value)}
                    className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 uppercase tracking-wider mb-1">Regular Rate ($)</label>
                  <input
                    type="number"
                    required
                    value={elRegPrice}
                    onChange={(e) => setElRegPrice(e.target.value)}
                    className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-emerald-400 uppercase tracking-wider mb-1 font-bold">Deal Price ($)</label>
                  <input
                    type="number"
                    required
                    value={elDiscPrice}
                    onChange={(e) => setElDiscPrice(e.target.value)}
                    className="w-full bg-navy-900 border border-emerald-500 rounded-lg p-2.5 text-emerald-300 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 uppercase tracking-wider mb-1">Repositioning Notes</label>
                <textarea
                  rows="2"
                  value={elNotes}
                  onChange={(e) => setElNotes(e.target.value)}
                  className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowPostEmptyLeg(false)}
                  className="px-4 py-2 rounded-lg bg-navy-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-navy-950 font-bold uppercase tracking-wider"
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
