import React, { useState, useMemo } from 'react';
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

const PUBLIC_NAV_ITEMS = [
  { id: 'search', label: 'Charter Search', icon: Compass },
  { id: 'fleet', label: 'Fleet Catalog', icon: Plane },
  { id: 'empty-legs', label: 'Empty Legs', icon: Tag, badge: 'DEALS' },
  { id: 'about', label: 'About', icon: Info },
];

const ROLE_PORTAL_ITEM = {
  client: { id: 'client', label: 'Client Portal', icon: User },
  operator: { id: 'operator', label: 'Operator Fleet', icon: Briefcase },
  broker: { id: 'broker', label: 'Broker Admin', icon: ShieldCheck },
};

export default function Navbar({
  activeTab,
  setActiveTab,
  currentUser,
  onLogout,
  onOpenAuth,
  currency,
  setCurrency
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const navItems = useMemo(() => {
    const portalItem = currentUser ? ROLE_PORTAL_ITEM[currentUser.role] : null;
    if (!portalItem) return PUBLIC_NAV_ITEMS;
    return [
      PUBLIC_NAV_ITEMS[0],
      PUBLIC_NAV_ITEMS[1],
      PUBLIC_NAV_ITEMS[2],
      portalItem,
      PUBLIC_NAV_ITEMS[3],
    ];
  }, [currentUser]);

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-slate-200/90 shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 overflow-visible">
        
        {/* Brand */}
        <div
          onClick={() => setActiveTab('search')}
          className="flex items-center gap-3 cursor-pointer group flex-shrink-0"
        >
          <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center shadow-md group-hover:bg-blue-700 transition-colors">
            <Plane className="w-5 h-5 text-gold-300 -rotate-45" />
          </div>
          <div className="hidden sm:block">
            <div className="font-luxury font-bold text-lg lg:text-xl tracking-wide text-slate-900 whitespace-nowrap leading-none">
              SOVEREIGN AERO
            </div>
            <div className="text-[10px] tracking-[0.18em] text-slate-500 font-semibold uppercase mt-1 hidden sm:flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Aviation Daylight Terminal
            </div>
          </div>
        </div>

        {/* Role-Gated Pill Nav */}
        <nav className="hidden lg:flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/80">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-white text-blue-700 shadow-sm border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60 border border-transparent'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${
                  item.id === 'empty-legs'
                    ? 'text-emerald-600'
                    : isActive
                      ? 'text-blue-600'
                      : 'text-slate-400'
                }`} />
                {item.label}
                {item.badge && (
                  <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] px-1.5 rounded-full font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <label htmlFor="navbar-currency" className="sr-only">Display Currency</label>
          <select
            id="navbar-currency"
            name="currency"
            aria-label="Display Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-full px-3 py-1.5 text-[11px] font-bold text-slate-700 focus:outline-none focus:border-blue-600 cursor-pointer"
          >
            {Object.entries(CURRENCY_CONFIG).map(([code, cfg]) => (
              <option key={code} value={code}>
                {cfg.label}
              </option>
            ))}
          </select>

          {!currentUser ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 rounded-full cobalt-btn font-bold text-[11px] uppercase tracking-wider"
            >
              Sign In
            </button>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((open) => !open)}
                aria-expanded={accountOpen}
                aria-label="Open account menu"
                className="flex items-center gap-2 bg-white border border-slate-200 hover:border-blue-400 rounded-full px-2.5 sm:px-3 py-1.5 text-xs cursor-pointer transition shadow-sm"
              >
                <div className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 font-bold flex items-center justify-center text-[11px] border border-blue-200">
                  {currentUser.full_name[0]}
                </div>
                <div className="text-left hidden xl:block">
                  <div className="font-semibold text-slate-900 text-[11px] leading-tight">
                    {currentUser.full_name}
                  </div>
                  <div className="text-[9px] uppercase tracking-wider text-gold-600 font-mono font-semibold">
                    {currentUser.role.toUpperCase()}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {accountOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl p-3 z-50">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 px-3 py-1.5 border-b border-slate-100">
                    Account
                  </div>
                  <div className="px-3 py-3 space-y-3">
                    <div>
                      <div className="font-semibold text-slate-900">{currentUser.full_name}</div>
                      <div className="text-[11px] text-slate-500 break-all">{currentUser.email}</div>
                      <div className="mt-1 inline-block text-[10px] uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full font-mono font-semibold">
                        {currentUser.role}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab(
                          currentUser.role === 'operator'
                            ? 'operator'
                            : currentUser.role === 'broker'
                              ? 'broker'
                              : 'client'
                        );
                        setAccountOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition"
                    >
                      Open My Portal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onLogout();
                        setAccountOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2 transition"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle mobile menu"
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-slate-200 p-3 space-y-1 shadow-lg">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileOpen(false);
                }}
                className={`w-full px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
                {item.badge && (
                  <span className="ml-auto bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] px-2 py-0.5 rounded-full font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}
