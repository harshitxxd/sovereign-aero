import React, { useState } from 'react';
import {
  Compass,
  Plane,
  Tag,
  User,
  ShieldCheck,
  Briefcase,
  LogOut,
  ChevronDown,
  Info,
  Menu,
  X
} from 'lucide-react';
import { CURRENCY_CONFIG } from '../api';

const NAV_ITEMS = [
  { id: 'search', label: 'Charter Search', icon: Compass },
  { id: 'fleet', label: 'Fleet Catalog', icon: Plane },
  { id: 'empty-legs', label: 'Empty Legs', icon: Tag, badge: 'DEALS' },
  { id: 'client', label: 'Client Portal', icon: User },
  { id: 'operator', label: 'Operator Fleet', icon: Briefcase },
  { id: 'broker', label: 'Broker Admin', icon: ShieldCheck },
  { id: 'about', label: 'About', icon: Info },
];

export default function Navbar({
  activeTab,
  setActiveTab,
  currentUser,
  onSwitchRole,
  onLogout,
  onOpenAuth,
  currency,
  setCurrency
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-navy-950/90 backdrop-blur-md border-b border-gold-500/20 shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-2">
        
        {/* Brand / Logo */}
        <div
          onClick={() => setActiveTab('search')}
          className="flex items-center gap-3 cursor-pointer group flex-shrink-0"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-400 via-gold-500 to-gold-700 flex items-center justify-center shadow-lg shadow-gold-500/20 group-hover:scale-105 transition-transform">
            <Plane className="w-6 h-6 text-navy-950 -rotate-45" />
          </div>
          <div>
            <div className="font-luxury font-bold text-base sm:text-lg tracking-[0.18em] gold-gradient-text">
              SOVEREIGN AERO
            </div>
            <div className="text-[10px] tracking-widest text-slate-400 font-sans uppercase hidden sm:block">
              Digital Private Jet Brokerage
            </div>
          </div>
        </div>

        {/* Primary Navigation Tabs (Desktop) */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-2 rounded-lg text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-gold-500/15 text-gold-400 border border-gold-500/40 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-navy-800'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${item.id === 'empty-legs' ? 'text-emerald-400' : item.id === 'broker' || item.id === 'about' ? 'text-gold-400' : ''}`} />
                {item.label}
                {item.badge && (
                  <span className="bg-emerald-500/20 text-emerald-400 text-[9px] px-1.5 rounded-full font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Currency + Role Switcher + Mobile Menu */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Currency Selector */}
          <select
            aria-label="Display Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="bg-navy-900 border border-gold-500/30 rounded-full px-2.5 py-1.5 text-[11px] font-bold text-gold-400 focus:outline-none focus:border-gold-500 cursor-pointer"
          >
            {Object.entries(CURRENCY_CONFIG).map(([code, cfg]) => (
              <option key={code} value={code} className="bg-navy-950 text-slate-100">
                {cfg.label}
              </option>
            ))}
          </select>

          <div className="relative group">
            <div className="flex items-center gap-2 bg-navy-900 border border-gold-500/30 rounded-full px-2.5 sm:px-3 py-1.5 text-xs cursor-pointer hover:border-gold-500 transition">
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
                Quick Role Switcher (Live JWT)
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

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg bg-navy-900 border border-navy-700 text-slate-200 hover:border-gold-500 transition"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-navy-950 border-t border-navy-800 px-4 py-3 grid grid-cols-2 gap-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileOpen(false);
                }}
                className={`px-3 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition ${
                  isActive
                    ? 'bg-gold-500/20 text-gold-400 border border-gold-500/40'
                    : 'bg-navy-900 text-slate-300 hover:bg-navy-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}
