import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Compass,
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
    api.getPublicStats().then(setStats).catch(() => {});
  }, []);

  return (
    <div className="space-y-10 pb-16">
      {/* Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden bg-white border border-slate-200 daylight-grid shadow-[0_20px_50px_-20px_rgba(15,23,42,0.1)] p-8 sm:p-12">
        <div className="absolute -top-20 -right-20 w-96 h-96 bg-blue-500/[0.06] rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-4xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider">
            <Award className="w-3.5 h-3.5" /> About Sovereign Aero
          </div>

          <h1 className="text-4xl sm:text-5xl font-luxury font-bold text-slate-900 leading-tight">
            Precision Private Aviation <span className="gold-accent-text">Built for Transparency</span>
          </h1>

          <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-3xl">
            Traditional private jet charter booking relies on slow, opaque back-and-forth phone calls and emails
            between travelers, brokers, and aircraft operators. <strong className="text-slate-900">Sovereign Aero</strong> replaces
            that friction with a unified digital brokerage platform featuring instant Haversine great-circle pricing,
            live route visualization, transparent broker margins, and an empty-leg marketplace.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('search')}
              className="px-5 py-2.5 rounded-xl cobalt-btn font-bold text-xs uppercase tracking-wider flex items-center gap-2"
            >
              Launch Charter Search <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('fleet')}
              className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-xs uppercase tracking-wider transition shadow-sm"
            >
              Explore Aircraft Fleet
            </button>
          </div>
        </div>
      </section>

      {/* Live Platform Metrics */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        <div className="terminal-card rounded-2xl p-5">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-1">Active Fleet</div>
          <div className="text-3xl font-luxury font-bold text-slate-900">
            {stats?.total_aircraft ?? 8} Jets
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Turboprop to Ultra Long Range</div>
        </div>

        <div className="terminal-card rounded-2xl p-5">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-1">Global Hubs</div>
          <div className="text-3xl font-luxury font-bold text-blue-700">51+ Airports</div>
          <div className="text-[11px] text-slate-500 mt-1">Including 16 major Indian FBOs</div>
        </div>

        <div className="terminal-card rounded-2xl p-5">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-1">Empty-Leg Deals</div>
          <div className="text-3xl font-luxury font-bold text-emerald-700">
            {stats?.active_empty_legs ?? 5} Live
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Up to 75% off standard charter</div>
        </div>

        <div className="terminal-card rounded-2xl p-5">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-1">Compliance Standard</div>
          <div className="text-3xl font-luxury font-bold text-gold-600">Operator Review</div>
          <div className="text-[11px] text-slate-500 mt-1">Carrier credentials verified before activation</div>
        </div>
      </section>

      {/* How the Pricing & Routing Engine Works */}
      <section className="space-y-5">
        <div>
          <span className="text-blue-700 font-mono text-xs uppercase tracking-widest font-bold block mb-1">
            Engineering &amp; Aviation Logic
          </span>
          <h2 className="text-3xl font-luxury font-bold text-slate-900">
            How Sovereign Aero Calculates Every Mission
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="terminal-card rounded-2xl p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="font-luxury font-bold text-xl text-slate-900">Haversine Great-Circle</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Computes exact spherical distance between departure and arrival coordinates in Nautical Miles
              (<span className="font-mono text-blue-700 font-semibold">R = 3,440.065 NM</span>), eliminating flat-map distortion.
            </p>
          </div>

          <div className="terminal-card rounded-2xl p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="font-luxury font-bold text-xl text-slate-900">Realistic Flight Time</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Divides mission distance by each aircraft&apos;s true cruise speed (knots) and adds a
              <span className="font-semibold text-slate-900"> 30-minute operational buffer</span> for taxi, climb, ATC vectors, and descent.
            </p>
          </div>

          <div className="terminal-card rounded-2xl p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
              <Fuel className="w-5 h-5" />
            </div>
            <h3 className="font-luxury font-bold text-xl text-slate-900">Auto Fuel-Stop Routing</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              When a route exceeds 90% of an aircraft&apos;s certified range, Dijkstra selects the optimal
              refueling hubs (e.g., Shannon, Gander, Keflavik) to minimize detour distance.
            </p>
          </div>

          <div className="terminal-card rounded-2xl p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="font-luxury font-bold text-xl text-slate-900">PDF Quote Dossiers</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Generates executive ReportLab PDF quotations itemizing flight hours, FBO landing &amp; crew allowances,
              brokerage margin, and verification sign-off.
            </p>
          </div>
        </div>
      </section>

      {/* Three-Role Ecosystem */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="terminal-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center border border-blue-200">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-luxury font-bold text-xl text-slate-900">Charter Clients</h3>
              <span className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">Travelers &amp; Family Offices</span>
            </div>
          </div>
          <ul className="text-xs text-slate-600 space-y-2 pt-2">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              Search airports by IATA/ICAO codes, city, or airport name.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              Compare aircraft side-by-side with live map routes and itemized quotes.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              Accept quotes, track mission status, and download official PDFs.
            </li>
          </ul>
        </div>

        <div className="terminal-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gold-50 text-gold-700 flex items-center justify-center border border-gold-300/60">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-luxury font-bold text-xl text-slate-900">Aircraft Operators</h3>
              <span className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">Part 135 Fleet Carriers</span>
            </div>
          </div>
          <ul className="text-xs text-slate-600 space-y-2 pt-2">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              Register tail numbers, cabin capacity, range, and cruise speeds.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              Publish base hourly rates directly into the instant pricing engine.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              Monetize repositioning flights on the Empty-Leg Deals marketplace.
            </li>
          </ul>
        </div>

        <div className="terminal-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-200">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-luxury font-bold text-xl text-slate-900">Brokers &amp; Admins</h3>
              <span className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">Approval &amp; Margin Control</span>
            </div>
          </div>
          <ul className="text-xs text-slate-600 space-y-2 pt-2">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              Verify operator aircraft and configure transparent brokerage commissions (5%–25%).
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              Approve official quotes and monitor gross revenue and net margin KPIs.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              Manage end-to-end transitions: Pending → Quoted → Confirmed → Completed.
            </li>
          </ul>
        </div>
      </section>

      {/* India & Global Charter Market Benchmarks */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <span className="text-blue-700 font-mono text-xs uppercase tracking-widest font-bold block mb-1">
              Market Intelligence &amp; Indicative Benchmarks
            </span>
            <h2 className="text-3xl font-luxury font-bold text-slate-900">
              India &amp; Global Aviation Context
            </h2>
          </div>
          <span className="text-[11px] text-slate-500">
            Indicative public figures (Dec 2026) • Not live tariffs
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">India Business Jet Fleet</div>
            <div className="text-2xl font-luxury font-bold text-slate-900 mt-1">188 Aircraft</div>
            <p className="text-slate-600 mt-1">Registered business jets in India (end of 2025).</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">India Non-Scheduled Pax</div>
            <div className="text-2xl font-luxury font-bold text-blue-700 mt-1">157,208</div>
            <p className="text-slate-600 mt-1">Domestic fixed-wing non-scheduled passengers (2024–25).</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Global Charter Market (2026)</div>
            <div className="text-2xl font-luxury font-bold text-emerald-700 mt-1">$17.67B – $27.88B</div>
            <p className="text-slate-600 mt-1">Range reflects differing research scopes (on-demand vs. broader charter).</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-200">
              <tr>
                <th className="p-3">Aircraft Category</th>
                <th className="p-3">Indicative India Hourly Band (INR)</th>
                <th className="p-3">Billing &amp; Tax Rules</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr><td className="p-3 font-semibold text-slate-900">Turboprop</td><td className="p-3 font-mono text-slate-700">₹1,80,000 – ₹2,50,000 / hr</td><td className="p-3 text-slate-500">Min. 2h/day billing</td></tr>
              <tr><td className="p-3 font-semibold text-slate-900">Light Jet</td><td className="p-3 font-mono text-slate-700">₹2,50,000 – ₹4,00,000 / hr</td><td className="p-3 text-slate-500">8% demo brokerage margin</td></tr>
              <tr><td className="p-3 font-semibold text-slate-900">Midsize Jet</td><td className="p-3 font-mono text-slate-700">₹4,00,000 – ₹6,50,000 / hr</td><td className="p-3 text-slate-500">18% est. domestic India GST</td></tr>
              <tr><td className="p-3 font-semibold text-slate-900">Super-Midsize Jet</td><td className="p-3 font-mono text-slate-700">₹5,50,000 – ₹8,00,000 / hr</td><td className="p-3 text-slate-500">Confirm against official GST rules</td></tr>
              <tr><td className="p-3 font-semibold text-slate-900">Ultra-Long-Range Jet</td><td className="p-3 font-mono text-slate-700">₹10,00,000 – ₹15,00,000+ / hr</td><td className="p-3 text-slate-500">Open-ended for ultra-long missions</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Architecture Strip */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-sm">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
            <Globe className="w-4 h-4" /> Platform Stack &amp; Architecture
          </div>
          <h3 className="font-luxury font-bold text-2xl text-slate-900">
            100% Self-Hosted, Keyless Aviation Stack
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Built with <span className="text-slate-900 font-semibold">React + Vite + Tailwind CSS</span>, interactive{' '}
            <span className="text-slate-900 font-semibold">Leaflet.js</span> mapping,{' '}
            <span className="text-slate-900 font-semibold">Python FastAPI</span>,{' '}
            <span className="text-slate-900 font-semibold">SQLite</span>, JWT role-based authentication, and{' '}
            <span className="text-slate-900 font-semibold">ReportLab</span> PDF generation.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('empty-legs')}
          className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap shadow-md"
        >
          <Sparkles className="w-4 h-4" /> Browse Empty-Leg Deals
        </button>
      </section>
    </div>
  );
}
