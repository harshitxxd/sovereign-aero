import React from 'react';
import {
  Compass,
  Plane,
  Tag,
  User,
  ShieldCheck,
  Briefcase,
  LogOut,
  ChevronDown,
  Info
} from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, currentUser, onSwitchRole, onLogout, onOpenAuth }) {
  return (
    <header className="sticky top-0 z-50 bg-navy-950/90 backdrop-blur-md border-b border-gold-500/20 shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        
        {/* Brand / Logo */}
        <div
          onClick={() => setActiveTab('search')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-400 via-gold-500 to-gold-700 flex items-center justify-center shadow-lg shadow-gold-500/20 group-hover:scale-105 transition-transform">
            <Plane className="w-6 h-6 text-navy-950 -rotate-45" />
          </div>
          <div>
            <div className="font-luxury font-bold text-lg tracking-[0.2em] gold-gradient-text">
              SOVEREIGN AERO
            </div>
            <div className="text-[10px] tracking-widest text-slate-400 font-sans uppercase">
              Digital Private Jet Brokerage
            </div>
          </div>
        </div>

        {/* Primary Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1">
          <button
            onClick={() => setActiveTab('search')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition-all ${
              activeTab === 'search'
                ? 'bg-gold-500/15 text-gold-400 border border-gold-500/40 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-navy-800'
            }`}
          >
            <Compass className="w-4 h-4" />
            Charter Search
          </button>

          <button
            onClick={() => setActiveTab('fleet')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition-all ${
              activeTab === 'fleet'
                ? 'bg-gold-500/15 text-gold-400 border border-gold-500/40 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-navy-800'
            }`}
          >
            <Plane className="w-4 h-4" />
            Fleet Catalog
          </button>

          <button
            onClick={() => setActiveTab('empty-legs')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition-all ${
              activeTab === 'empty-legs'
                ? 'bg-gold-500/15 text-gold-400 border border-gold-500/40 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-navy-800'
            }`}
          >
            <Tag className="w-4 h-4 text-emerald-400" />
            Empty Legs
            <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-1.5 py-0.2 rounded-full font-bold">
              DEALS
            </span>
          </button>

          <button
            onClick={() => setActiveTab('client')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition-all ${
              activeTab === 'client'
                ? 'bg-gold-500/15 text-gold-400 border border-gold-500/40 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-navy-800'
            }`}
          >
            <User className="w-4 h-4" />
            Client Portal
          </button>

          <button
            onClick={() => setActiveTab('operator')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition-all ${
              activeTab === 'operator'
                ? 'bg-gold-500/15 text-gold-400 border border-gold-500/40 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-navy-800'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            Operator Fleet
          </button>

          <button
            onClick={() => setActiveTab('broker')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition-all ${
              activeTab === 'broker'
                ? 'bg-gold-500/15 text-gold-400 border border-gold-500/40 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-navy-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-gold-400" />
            Broker Admin
          </button>

          <button
            onClick={() => setActiveTab('about')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition-all ${
              activeTab === 'about'
                ? 'bg-gold-500/15 text-gold-400 border border-gold-500/40 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-navy-800'
            }`}
          >
            <Info className="w-4 h-4 text-gold-400" />
            About
          </button>
        </nav>

        {/* User Identity & Fast Role Switcher */}
        <div className="flex items-center gap-3">
          <div className="relative group">
            <div className="flex items-center gap-2.5 bg-navy-900 border border-gold-500/30 rounded-full px-3 py-1.5 text-xs cursor-pointer hover:border-gold-500 transition">
              <div className="w-6 h-6 rounded-full bg-gold-500/20 text-gold-400 font-bold flex items-center justify-center text-[11px] border border-gold-500/40">
                {currentUser ? currentUser.full_name[0] : 'G'}
              </div>
              <div className="text-left hidden sm:block">
                <div className="font-semibold text-slate-100 text-[11px] leading-tight">
                  {currentUser ? currentUser.full_name : 'Guest User'}
                </div>
                <div className="text-[9px] uppercase tracking-wider text-gold-400 font-mono">
                  {currentUser ? `${currentUser.role.toUpperCase()}` : 'Select Role'}
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </div>

            {/* Quick Role Switcher Dropdown */}
            <div className="absolute right-0 mt-2 w-64 bg-navy-950 border border-gold-500/30 rounded-xl shadow-2xl p-2 hidden group-hover:block z-50">
              <div className="text-[10px] uppercase font-bold text-slate-400 px-3 py-1.5 border-b border-navy-800">
                Quick Role Switcher (Viva Demo)
              </div>
              <button
                type="button"
                onClick={() => onSwitchRole('client')}
                className="w-full text-left px-3 py-2 text-xs hover:bg-navy-850 rounded-lg transition flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-slate-200">Alexandre Mercer</div>
                  <div className="text-[10px] text-slate-400">Role: Client (Charter Buyer)</div>
                </div>
                {currentUser?.role === 'client' && <span className="text-gold-400 font-bold text-xs">✓</span>}
              </button>

              <button
                type="button"
                onClick={() => onSwitchRole('operator')}
                className="w-full text-left px-3 py-2 text-xs hover:bg-navy-850 rounded-lg transition flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-slate-200">Elena Rostova</div>
                  <div className="text-[10px] text-slate-400">Role: Operator (Fleet Owner)</div>
                </div>
                {currentUser?.role === 'operator' && <span className="text-gold-400 font-bold text-xs">✓</span>}
              </button>

              <button
                type="button"
                onClick={() => onSwitchRole('broker')}
                className="w-full text-left px-3 py-2 text-xs hover:bg-navy-850 rounded-lg transition flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-slate-200">Marcus Sterling</div>
                  <div className="text-[10px] text-slate-400">Role: Broker / Admin (Margin & Approval)</div>
                </div>
                {currentUser?.role === 'broker' && <span className="text-gold-400 font-bold text-xs">✓</span>}
              </button>

              <div className="border-t border-navy-800 mt-1 pt-1 flex justify-between items-center px-2 py-1">
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="text-[11px] text-gold-400 hover:underline"
                >
                  Custom Login / Register
                </button>
                {currentUser && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1"
                  >
                    <LogOut className="w-3 h-3" /> Logout
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

      </div>
    </header>
  );
}
