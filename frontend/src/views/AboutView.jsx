import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Compass,
  Plane,
  Fuel,
  FileText,
  Users,
  Briefcase,
  ArrowRight,
  Globe,
  Clock,
  CheckCircle2,
  Sparkles,
  Award
} from 'lucide-react';
import { api } from '../api';

export default function AboutView({ onNavigate }) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.getStats().then(setStats).catch(() => {});
  }, []);

  return (
    <div className="space-y-10 pb-16">
      {/* Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden border border-gold-500/30 shadow-2xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-950 p-8 sm:p-12">
        <div className="absolute -top-20 -right-20 w-96 h-96 bg-gold-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-4xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-gold-500/10 border border-gold-500/30 text-gold-400 text-xs font-semibold uppercase tracking-wider">
            <Award className="w-3.5 h-3.5" /> About Sovereign Aero
          </div>

          <h1 className="text-3xl sm:text-5xl font-luxury font-bold text-white tracking-wide leading-tight">
            Precision Private Aviation <span className="gold-gradient-text">Built for Transparency</span>
          </h1>

          <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-3xl">
            Traditional private jet charter booking relies on slow, opaque back-and-forth phone calls and emails
            between travelers, brokers, and aircraft operators. <strong className="text-white">Sovereign Aero</strong> replaces
            that friction with a unified digital brokerage platform featuring instant Haversine great-circle pricing,
            live route visualization, transparent broker margins, and an empty-leg marketplace.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('search')}
              className="px-5 py-2.5 rounded-lg gold-gradient-bg text-navy-950 font-bold text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition flex items-center gap-2 shadow-lg shadow-gold-500/20"
            >
              Launch Charter Search <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('fleet')}
              className="px-5 py-2.5 rounded-lg bg-navy-850 hover:bg-navy-800 text-slate-200 border border-gold-500/30 font-semibold text-xs uppercase tracking-wider transition"
            >
              Explore Aircraft Fleet
            </button>
          </div>
        </div>
      </section>

      {/* Live Platform Metrics */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-navy-950 border border-navy-800 rounded-2xl p-5">
          <div className="text-xs uppercase tracking-wider text-slate-400 mb-1">Active Fleet</div>
          <div className="text-3xl font-luxury font-bold gold-gradient-text">
            {stats?.total_aircraft ?? 8} Jets
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Turboprop to Ultra Long Range</div>
        </div>

        <div className="bg-navy-950 border border-navy-800 rounded-2xl p-5">
          <div className="text-xs uppercase tracking-wider text-slate-400 mb-1">Global Hubs</div>
          <div className="text-3xl font-luxury font-bold text-white">51+ Airports</div>
          <div className="text-[11px] text-slate-400 mt-1">Including 16 major Indian FBOs</div>
        </div>

        <div className="bg-navy-950 border border-navy-800 rounded-2xl p-5">
          <div className="text-xs uppercase tracking-wider text-slate-400 mb-1">Empty-Leg Deals</div>
          <div className="text-3xl font-luxury font-bold text-emerald-400">
            {stats?.active_empty_legs ?? 5} Live
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Up to 75% off standard charter</div>
        </div>

        <div className="bg-navy-950 border border-navy-800 rounded-2xl p-5">
          <div className="text-xs uppercase tracking-wider text-slate-400 mb-1">Compliance Standard</div>
          <div className="text-3xl font-luxury font-bold text-sky-400">Part 135</div>
          <div className="text-[11px] text-slate-400 mt-1">FAA &amp; EASA AOC verified carriers</div>
        </div>
      </section>

      {/* How the Pricing & Routing Engine Works */}
      <section className="space-y-5">
        <div>
          <span className="text-gold-400 font-mono text-xs uppercase tracking-widest font-semibold block mb-1">
            Engineering &amp; Aviation Logic
          </span>
          <h2 className="text-2xl font-luxury font-bold text-white">
            How Sovereign Aero Calculates Every Mission
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-gold-500/15 border border-gold-500/30 text-gold-400 flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="font-luxury font-bold text-base text-white">Haversine Great-Circle</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Computes exact spherical distance between departure and arrival coordinates in Nautical Miles
              (<span className="font-mono text-gold-300">R = 3,440.065 NM</span>), eliminating flat-map distortion.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="font-luxury font-bold text-base text-white">Realistic Flight Time</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Divides mission distance by each aircraft&apos;s true cruise speed (knots) and adds a
              <span className="font-semibold text-white"> 30-minute operational buffer</span> for taxi, climb, ATC vectors, and descent.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <Fuel className="w-5 h-5" />
            </div>
            <h3 className="font-luxury font-bold text-base text-white">Auto Fuel-Stop Routing</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              When a route exceeds 90% of an aircraft&apos;s certified range, the engine selects the optimal
              refueling hub (e.g., Shannon, Gander, Keflavik) to minimize detour distance.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="font-luxury font-bold text-base text-white">PDF Quote Dossiers</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Generates executive ReportLab PDF quotations itemizing flight hours, FBO landing &amp; crew allowances,
              brokerage margin, and verification sign-off.
            </p>
          </div>
        </div>
      </section>

      {/* Three-Role Brokerage Ecosystem & Workflow */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-navy-950 border border-navy-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gold-500/15 text-gold-400 flex items-center justify-center border border-gold-500/30">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-luxury font-bold text-lg text-white">Charter Clients</h3>
              <span className="text-[11px] text-slate-400 uppercase tracking-wider">Travelers &amp; Family Offices</span>
            </div>
          </div>
          <ul className="text-xs text-slate-300 space-y-2 pt-2">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              Search airports by IATA/ICAO codes, city, or airport name.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              Compare aircraft side-by-side with live map routes and itemized quotes.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              Accept quotes, track mission status, and download official PDFs.
            </li>
          </ul>
        </div>

        <div className="bg-navy-950 border border-navy-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center border border-sky-500/30">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-luxury font-bold text-lg text-white">Aircraft Operators</h3>
              <span className="text-[11px] text-slate-400 uppercase tracking-wider">Part 135 Fleet Carriers</span>
            </div>
          </div>
          <ul className="text-xs text-slate-300 space-y-2 pt-2">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              Register tail numbers, cabin capacity, range, and cruise speeds.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              Publish base hourly rates directly into the instant pricing engine.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              Monetize repositioning flights on the Empty-Leg Deals marketplace.
            </li>
          </ul>
        </div>

        <div className="bg-navy-950 border border-navy-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-luxury font-bold text-lg text-white">Brokers &amp; Admins</h3>
              <span className="text-[11px] text-slate-400 uppercase tracking-wider">Approval &amp; Margin Control</span>
            </div>
          </div>
          <ul className="text-xs text-slate-300 space-y-2 pt-2">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              Verify operator aircraft and configure transparent brokerage commissions (5%–25%).
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              Approve official quotes and monitor gross revenue and net margin KPIs.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              Manage end-to-end transitions: Pending → Quoted → Confirmed → Completed.
            </li>
          </ul>
        </div>
      </section>

      {/* Architecture & Technology Strip */}
      <section className="bg-navy-950 border border-gold-500/25 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-400">
            <Globe className="w-4 h-4" /> Platform Stack &amp; Architecture
          </div>
          <h3 className="font-luxury font-bold text-xl text-white">
            100% Self-Hosted, Keyless Aviation Stack
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Built with <span className="text-white font-semibold">React + Vite + Tailwind CSS</span>, interactive{' '}
            <span className="text-white font-semibold">Leaflet.js</span> mapping,{' '}
            <span className="text-white font-semibold">Python FastAPI</span>,{' '}
            <span className="text-white font-semibold">SQLite</span>, JWT role-based authentication, and{' '}
            <span className="text-white font-semibold">ReportLab</span> PDF generation.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('empty-legs')}
          className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-navy-950 font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap shadow-lg"
        >
          <Sparkles className="w-4 h-4" /> Browse Empty-Leg Deals
        </button>
      </section>
    </div>
  );
}
