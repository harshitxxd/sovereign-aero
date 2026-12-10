import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import AuthModal from './components/AuthModal';
import HomeSearchView from './views/HomeSearchView';
import FleetView from './views/FleetView';
import EmptyLegsView from './views/EmptyLegsView';
import ClientDashboard from './views/ClientDashboard';
import OperatorDashboard from './views/OperatorDashboard';
import BrokerDashboard from './views/BrokerDashboard';
import AboutView from './views/AboutView';
import { api } from './api';
import { useHashRoute } from './hooks/useHashRoute';
import { Plane, Lock } from 'lucide-react';

function PortalAuthGuard({ roleLabel, onOpenAuth }) {
  return (
    <div className="max-w-lg mx-auto my-12 bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-sm space-y-4">
      <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center mx-auto">
        <Lock className="w-6 h-6" />
      </div>
      <h2 className="font-luxury font-bold text-3xl text-slate-900">
        {roleLabel} Access Required
      </h2>
      <p className="text-xs text-slate-600 leading-relaxed">
        Sign in with an authorized <strong className="text-slate-900">{roleLabel}</strong> account to view live missions,
        manage fleet pricing, or authorize brokerage quotes.
      </p>
      <button
        type="button"
        onClick={onOpenAuth}
        className="px-6 py-2.5 rounded-xl cobalt-btn font-bold text-xs uppercase tracking-wider"
      >
        Sign In / Register
      </button>
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useHashRoute('search');
  const [currency, setCurrency] = useState(() => localStorage.getItem('sovereign_currency') || 'USD');
  const [preselectedAircraft, setPreselectedAircraft] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState(null);

  const openAuthModal = (reason = null) => {
    setAuthNotice(reason);
    setIsAuthOpen(true);
  };

  useEffect(() => {
    localStorage.setItem('sovereign_currency', currency);
  }, [currency]);

  useEffect(() => {
    api.getMe()
      .then((user) => setCurrentUser(user))
      .catch(() => setCurrentUser(null))
      .finally(() => setAuthChecked(true));
  }, []);

  const handleLogout = async () => {
    await api.logout();
    setCurrentUser(null);
    if (activeTab === 'client' || activeTab === 'operator' || activeTab === 'broker') {
      setActiveTab('search');
    }
  };

  const handleSelectJetForQuote = (jet) => {
    setPreselectedAircraft(jet);
    setActiveTab('search');
  };

  const rolePortalTab = currentUser?.role === 'operator'
    ? 'operator'
    : currentUser?.role === 'broker'
      ? 'broker'
      : 'client';

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-slate-900 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        onLogout={handleLogout}
        onOpenAuth={() => openAuthModal(null)}
        currency={currency}
        setCurrency={setCurrency}
      />

      <main key={activeTab} className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 animate-fade-in">
        {activeTab === 'search' && (
          <HomeSearchView
            onNavigateToClient={() => setActiveTab('client')}
            preselectedAircraft={preselectedAircraft}
            onClearPreselectedAircraft={() => setPreselectedAircraft(null)}
            currency={currency}
            currentUser={currentUser}
            onOpenAuth={openAuthModal}
          />
        )}

        {activeTab === 'fleet' && (
          <FleetView
            onSelectJetForQuote={handleSelectJetForQuote}
            currency={currency}
          />
        )}

        {activeTab === 'empty-legs' && (
          <EmptyLegsView
            currency={currency}
            currentUser={currentUser}
            onOpenAuth={openAuthModal}
          />
        )}

        {activeTab === 'client' && (
          !authChecked ? null : currentUser ? (
            <ClientDashboard
              onNavigateToSearch={() => setActiveTab('search')}
              currency={currency}
            />
          ) : (
            <PortalAuthGuard roleLabel="Client Portal" onOpenAuth={() => openAuthModal('Sign in as a Client to access your charter dossier.')} />
          )
        )}

        {activeTab === 'operator' && (
          !authChecked ? null : currentUser && (currentUser.role === 'operator' || currentUser.role === 'broker') ? (
            <OperatorDashboard currency={currency} />
          ) : (
            <PortalAuthGuard roleLabel="Operator Fleet" onOpenAuth={() => openAuthModal('Sign in as an Operator to manage fleet availability and empty legs.')} />
          )
        )}

        {activeTab === 'broker' && (
          !authChecked ? null : currentUser && currentUser.role === 'broker' ? (
            <BrokerDashboard currency={currency} />
          ) : (
            <PortalAuthGuard roleLabel="Broker Admin" onOpenAuth={() => openAuthModal('Sign in as a Broker to authorize quotes and verify accounts.')} />
          )
        )}

        {activeTab === 'about' && (
          <AboutView onNavigate={(tab) => setActiveTab(tab)} />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-20 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-gold-300 flex items-center justify-center shadow-sm">
              <Plane className="w-4 h-4 -rotate-45" />
            </div>
            <div>
              <div className="font-luxury font-bold text-slate-900 text-base tracking-wide">SOVEREIGN AERO</div>
              <div className="text-[11px] text-slate-500">Haversine Great-Circle Pricing • Part 135 Fleet Dispatch</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-[11px] font-semibold text-slate-600">
            <button onClick={() => setActiveTab('search')} className="hover:text-blue-700 transition">Charter Search</button>
            <button onClick={() => setActiveTab('fleet')} className="hover:text-blue-700 transition">Fleet Directory</button>
            <button onClick={() => setActiveTab('empty-legs')} className="hover:text-blue-700 transition">Empty Legs</button>
            {currentUser && (
              <button onClick={() => setActiveTab(rolePortalTab)} className="hover:text-blue-700 transition">
                My Portal
              </button>
            )}
            <button onClick={() => setActiveTab('about')} className="hover:text-blue-700 transition">About</button>
          </div>

          <div className="text-center md:text-right text-[11px] text-slate-500">
            <div>© 2026 Sovereign Aero. Aviation brokerage platform.</div>
            <div className="text-[10px] font-semibold text-gold-600">Availability and operator credentials require verification before booking.</div>
          </div>
        </div>
      </footer>

      <AuthModal
        isOpen={isAuthOpen}
        contextNotice={authNotice}
        onClose={() => {
          setIsAuthOpen(false);
          setAuthNotice(null);
        }}
        onAuthSuccess={(user) => {
          setAuthNotice(null);
          setCurrentUser(user);
          if (user.role === 'operator') setActiveTab('operator');
          else if (user.role === 'broker') setActiveTab('broker');
          else setActiveTab('client');
        }}
      />
    </div>
  );
}
