import React, { useState } from 'react';
import { User, Shield, Briefcase, Lock, Mail, X } from 'lucide-react';
import { api } from '../api';

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('client');
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isRegister) {
        const data = await api.register({
          full_name: fullName,
          email,
          password,
          role,
          company_name: companyName,
        });
        onAuthSuccess(data.user);
      } else {
        const data = await api.login(email, password);
        onAuthSuccess(data.user);
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (demoEmail, demoPass) => {
    setError(null);
    setLoading(true);
    try {
      const data = await api.login(demoEmail, demoPass);
      onAuthSuccess(data.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-navy-950 border border-gold-500/40 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative space-y-6">
        
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-white transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-gold-500/20 text-gold-400 flex items-center justify-center mx-auto mb-3 border border-gold-500/40">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="font-luxury font-bold text-2xl text-white">
            {isRegister ? "Create Sovereign Account" : "Access Terminal"}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {isRegister ? "Register your private aviation profile" : "Sign in to manage flights, fleets & approved quotes"}
          </p>
        </div>

        {/* Quick Viva Demo Fillers */}
        <div className="bg-navy-900/80 p-3.5 rounded-xl border border-navy-800 space-y-2">
          <div className="text-[10px] uppercase font-bold text-gold-400 tracking-wider">
            Quick Demo Sign-In (Select Role)
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => handleQuickLogin('client@apexjets.com', 'client123')}
              className="p-2 rounded-lg bg-navy-800 hover:bg-navy-750 text-slate-200 border border-navy-700 hover:border-gold-500 transition text-center"
            >
              <User className="w-3.5 h-3.5 mx-auto mb-1 text-gold-400" />
              <b>Client</b>
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin('operator@skylinefleet.com', 'operator123')}
              className="p-2 rounded-lg bg-navy-800 hover:bg-navy-750 text-slate-200 border border-navy-700 hover:border-gold-500 transition text-center"
            >
              <Briefcase className="w-3.5 h-3.5 mx-auto mb-1 text-gold-400" />
              <b>Operator</b>
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin('broker@sovereigncharter.com', 'broker123')}
              className="p-2 rounded-lg bg-navy-800 hover:bg-navy-750 text-slate-200 border border-navy-700 hover:border-gold-500 transition text-center"
            >
              <Shield className="w-3.5 h-3.5 mx-auto mb-1 text-gold-400" />
              <b>Broker</b>
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-3 rounded-lg text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {isRegister && (
            <>
              <div>
                <label className="block text-slate-400 uppercase tracking-wider mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Lord Sterling"
                  className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 uppercase tracking-wider mb-1">Role Type</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-gold-500"
                >
                  <option value="client">Client (Charter Traveler / Family Office)</option>
                  <option value="operator">Operator (Aircraft Fleet Owner / Carrier)</option>
                  <option value="broker">Broker / Admin (Charter Brokerage)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 uppercase tracking-wider mb-1">Company / Organization</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Apex Holdings"
                  className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-gold-500"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-slate-400 uppercase tracking-wider mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@domain.com"
              className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-gold-500"
            />
          </div>

          <div>
            <label className="block text-slate-400 uppercase tracking-wider mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-navy-900 border border-navy-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-gold-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg gold-gradient-bg text-navy-950 font-bold text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-gold-500/20 disabled:opacity-50"
          >
            {loading ? "Verifying..." : (isRegister ? "Complete Registration" : "Authenticate & Sign In")}
          </button>
        </form>

        <div className="text-center pt-2">
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setError(null);
            }}
            className="text-xs text-gold-400 hover:underline"
          >
            {isRegister ? "Already have an account? Sign in" : "Need an account? Register here"}
          </button>
        </div>

      </div>
    </div>
  );
}
