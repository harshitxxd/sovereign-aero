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
import { getCurrentUserFromStorage, getAuthToken, setCurrentUserInStorage, api } from './api';
import { Plane } from 'lucide-react';

const DEMO_CREDENTIALS = {
  client: { email: "client@apexjets.com", pass: "client123", fallbackTab: "client" },
  operator: { email: "operator@skylinefleet.com", pass: "operator123", fallbackTab: "operator" },
  broker: { email: "broker@sovereigncharter.com", pass: "broker123", fallbackTab: "broker" },
};

export default function App() {
  const [activeTab, setActiveTab] = useState('search');
  const [currency, setCurrency] = useState('USD');
  const [preselectedAircraft, setPreselectedAircraft] = useState(null);
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = getCurrentUserFromStorage();
    if (saved) return saved;
    return {
      user_id: 1,
      full_name: "Alexandre Mercer",
      email: "client@apexjets.com",
      role: "client",
      company_name: "Apex Global Family Office"
    };
  });
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // Ensure a real JWT token is acquired on initial load for the demo identity
  useEffect(() => {
    if (!getAuthToken() && currentUser?.role && DEMO_CREDENTIALS[currentUser.role]) {
      const creds = DEMO_CREDENTIALS[currentUser.role];
      api.login(creds.email, creds.pass).then((data) => {
        setCurrentUser(data.user);
      }).catch(() => {});
    }
  }, []);

  useEffect(() => {
    setCurrentUserInStorage(currentUser);
  }, [currentUser]);

  const handleSwitchRole = async (role) => {
    const creds = DEMO_CREDENTIALS[role];
    if (!creds) return;
    try {
      const data = await api.login(creds.email, creds.pass);
      setCurrentUser(data.user);
    } catch {
      if (role === 'client') {
        setCurrentUser({ user_id: 1, full_name: "Alexandre Mercer", email: creds.email, role: "client", company_name: "Apex Global Family Office" });
      } else if (role === 'operator') {
        setCurrentUser({ user_id: 2, full_name: "Elena Rostova", email: creds.email, role: "operator", company_name: "Skyline Executive Aviation Ltd" });
      } else if (role === 'broker') {
        setCurrentUser({ user_id: 3, full_name: "Marcus Sterling", email: creds.email, role: "broker", company_name: "Sovereign International Air Brokerage" });
      }
    }
    setActiveTab(creds.fallbackTab);
  };

  const handleLogout = () => {
    api.logout();
    setCurrentUser(null);
  };

  const handleSelectJetForQuote = (jet) => {
    setPreselectedAircraft(jet);
    setActiveTab('search');
  };

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col font-sans selection:bg-gold-500 selection:text-navy-950">
      
      {/* Navigation Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        onSwitchRole={handleSwitchRole}
        onLogout={handleLogout}
        onOpenAuth={() => setIsAuthOpen(true)}
        currency={currency}
        setCurrency={setCurrency}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {activeTab === 'search' && (
          <HomeSearchView
            onNavigateToClient={() => setActiveTab('client')}
            preselectedAircraft={preselectedAircraft}
            onClearPreselectedAircraft={() => setPreselectedAircraft(null)}
            currency={currency}
          />
        )}

        {activeTab === 'fleet' && (
          <FleetView
            onSelectJetForQuote={handleSelectJetForQuote}
            currency={currency}
          />
        )}

        {activeTab === 'empty-legs' && (
          <EmptyLegsView currency={currency} />
        )}

        {activeTab === 'client' && (
          <ClientDashboard
            onNavigateToSearch={() => setActiveTab('search')}
            currency={currency}
          />
        )}

        {activeTab === 'operator' && (
          <OperatorDashboard currency={currency} />
        )}

        {activeTab === 'broker' && (
          <BrokerDashboard currency={currency} />
        )}

        {activeTab === 'about' && (
          <AboutView onNavigate={(tab) => setActiveTab(tab)} />
        )}
      </main>

      {/* Luxury Footer */}
      <footer className="border-t border-navy-800 bg-navy-950/80 mt-20 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gold-500/20 text-gold-400 flex items-center justify-center border border-gold-500/30">
              <Plane className="w-4 h-4 -rotate-45" />
            </div>
            <div>
              <div className="font-luxury font-bold text-slate-200 text-sm">SOVEREIGN AERO BROKERAGE</div>
              <div className="text-[10px] text-slate-500">Haversine Great-Circle Pricing • Part 135 Fleet Dispatch</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[11px] font-semibold text-slate-400">
            <button onClick={() => setActiveTab('search')} className="hover:text-gold-400 transition">Charter Search</button>
            <button onClick={() => setActiveTab('fleet')} className="hover:text-gold-400 transition">Fleet Directory</button>
            <button onClick={() => setActiveTab('empty-legs')} className="hover:text-gold-400 transition">Empty Legs</button>
            <button onClick={() => setActiveTab('client')} className="hover:text-gold-400 transition">Client Dossier</button>
            <button onClick={() => setActiveTab('broker')} className="hover:text-gold-400 transition">Broker Terminal</button>
            <button onClick={() => setActiveTab('about')} className="hover:text-gold-400 transition">About</button>
          </div>

          <div className="text-right text-[11px] text-slate-500">
            <div>© 2026 Sovereign Aero International Inc. All rights reserved.</div>
            <div className="text-[10px] text-gold-500/70">Certified Aviation Brokerage • FAA &amp; EASA Compliant</div>
          </div>
        </div>
      </footer>

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
          if (user.role === 'operator') setActiveTab('operator');
          else if (user.role === 'broker') setActiveTab('broker');
          else setActiveTab('client');
        }}
      />

    </div>
  );
}
