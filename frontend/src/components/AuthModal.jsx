import React, { useState, useEffect } from 'react';
import { Lock, X, KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { api } from '../api';
import PasswordInput from './ui/PasswordInput';
import PasswordChecklist, { getPasswordChecks } from './ui/PasswordChecklist';

export default function AuthModal({ isOpen, onClose, onAuthSuccess, contextNotice = null }) {
  const [isRegister, setIsRegister] = useState(false);
  const [isReset, setIsReset] = useState(false);
  const [registerStep, setRegisterStep] = useState(1);
  const [resetStep, setResetStep] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('client');
  const [companyName, setCompanyName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpNotice, setOtpNotice] = useState(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [pendingNotice, setPendingNotice] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  if (!isOpen) return null;

  const modeKey = isReset ? `reset-${resetStep}` : isRegister ? `register-${registerStep}` : 'login';
  const registerChecks = getPasswordChecks(password, confirmPassword);
  const resetChecks = getPasswordChecks(newPassword, confirmNewPassword);

  const isSubmitDisabled =
    loading ||
    (isRegister && registerStep === 1 && !registerChecks.allValid) ||
    (isReset && resetStep === 2 && !resetChecks.allValid);

  const resetRegisterFlow = (clearPasswords = false) => {
    setRegisterStep(1);
    setResetStep(1);
    setOtpCode('');
    setNewPassword('');
    setConfirmNewPassword('');
    if (clearPasswords) {
      setPassword('');
      setConfirmPassword('');
    }
    setOtpNotice(null);
    setResendCooldown(0);
    setPendingNotice(null);
    setError(null);
  };

  const handleRequestOtp = async () => {
    if (!registerChecks.allValid) {
      setError('Please meet all password requirements and confirm both passwords match.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await api.sendOtp({ email, full_name: fullName });
      setRegisterStep(2);
      setResendCooldown(30);
      setOtpNotice(
        res.delivery_mode === 'smtp'
          ? `A 6-digit verification code was emailed to ${email}.`
          : `Local dev mode (SMTP not configured): check the backend terminal for your 6-digit verification code.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.requestPasswordReset(email);
      setResendCooldown(30);
      setOtpNotice(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (isReset && resetStep === 1) {
      setLoading(true);
      try {
        const res = await api.requestPasswordReset(email);
        setResetStep(2);
        setResendCooldown(30);
        setOtpNotice(
          res.delivery_mode === 'smtp'
            ? `A 6-digit reset code was emailed to ${email}.`
            : `If the account exists, a reset code was sent. Local dev mode: check the backend terminal.`
        );
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (isReset && resetStep === 2) {
      if (!resetChecks.allValid) {
        setError('Please meet all password requirements and confirm both passwords match.');
        return;
      }
      setLoading(true);
      try {
        const res = await api.confirmPasswordReset({
          email,
          otp_code: otpCode,
          new_password: newPassword,
        });
        resetRegisterFlow(true);
        setPendingNotice(res.message);
        setIsReset(false);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (isRegister && registerStep === 1) {
      await handleRequestOtp();
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const data = await api.register({
          full_name: fullName,
          email,
          password,
          otp_code: otpCode,
          role,
          company_name: companyName,
        });
        if (data.pending_verification) {
          resetRegisterFlow(true);
          setPendingNotice(data.message || 'Your operator account was created and is pending broker verification.');
          setIsRegister(false);
          return;
        }
        resetRegisterFlow(true);
        onAuthSuccess(data.user);
      } else {
        const data = await api.login(email, password);
        setPassword('');
        onAuthSuccess(data.user);
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative space-y-5 max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          aria-label="Close authentication modal"
          onClick={() => {
            resetRegisterFlow(true);
            setIsReset(false);
            setIsRegister(false);
            onClose();
          }}
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3 border border-blue-200">
            {isRegister && registerStep === 2 ? <KeyRound className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
          </div>
          <h2 className="font-luxury font-bold text-3xl text-slate-900">
            {isReset
              ? "Reset Password"
              : isRegister
              ? registerStep === 2
                ? "Verify Your Email"
                : "Create Sovereign Account"
              : "Access Terminal"}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {isReset
              ? resetStep === 2
                ? `Enter the 6-digit reset code sent to ${email}`
                : "Request a secure password reset code"
              : isRegister
              ? registerStep === 2
                ? `Enter the 6-digit OTP sent to ${email}`
                : "Register your private aviation profile (OTP verified)"
              : "Sign in to manage flights, fleets & approved quotes"}
          </p>
        </div>

        {pendingNotice && !error && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl text-xs font-medium">
            {pendingNotice}
          </div>
        )}

        {contextNotice && !error && !pendingNotice && (
          <div className="bg-blue-50 border border-blue-200 text-blue-800 p-3 rounded-xl text-xs font-medium">
            {contextNotice}
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs">
            {error}
          </div>
        )}

        {otpNotice && ((isRegister && registerStep === 2) || (isReset && resetStep === 2)) && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            <span>{otpNotice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {isRegister && registerStep === 1 && (
            <>
              <div>
                <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Lord Sterling"
                  className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Role Type</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                >
                  <option value="client">Client (Charter Traveler / Family Office)</option>
                  <option value="operator">Operator (Aircraft Fleet Owner / Carrier)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Company / Organization</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Apex Holdings"
                  className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
            </>
          )}

          {isReset && resetStep === 1 && (
            <div>
              <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Email Address</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@domain.com"
                className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          )}

          {(!isReset && (!isRegister || registerStep === 1)) && (
            <>
              <div>
                <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@domain.com"
                  className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <PasswordInput
                key={`${modeKey}-pwd`}
                id={`auth-${modeKey}-password`}
                name="password"
                label="Password"
                required
                minLength={isRegister ? 12 : undefined}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isRegister ? '••••••••••••' : '••••••••'}
              />

              {isRegister && (
                <>
                  <PasswordInput
                    key={`${modeKey}-confirm`}
                    id="auth-register-confirm-password"
                    name="confirm_password"
                    label="Confirm Password"
                    required
                    minLength={12}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••••••"
                  />
                  <PasswordChecklist
                    password={password}
                    confirmPassword={confirmPassword}
                  />
                </>
              )}
            </>
          )}

          {isRegister && registerStep === 2 && (
            <div className="space-y-3">
              <div>
                <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">6-Digit Verification OTP</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full bg-slate-50 border border-blue-300 rounded-xl p-3 text-center font-mono text-xl tracking-[0.4em] text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <button
                  type="button"
                  onClick={() => resetRegisterFlow(false)}
                  className="text-slate-500 hover:text-slate-900 flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Edit Email / Details
                </button>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || loading}
                  onClick={handleRequestOtp}
                  className="text-blue-700 font-semibold hover:underline disabled:text-slate-400 disabled:no-underline"
                >
                  {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </div>
          )}

          {isReset && resetStep === 2 && (
            <div className="space-y-3">
              <div>
                <label className="block text-slate-600 font-semibold uppercase tracking-wider mb-1">6-Digit Reset Code</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full bg-slate-50 border border-blue-300 rounded-xl p-3 text-center font-mono text-xl tracking-[0.4em] text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <PasswordInput
                key={`${modeKey}-new-pwd`}
                id="auth-reset-new-password"
                name="new_password"
                label="New Password"
                required
                minLength={12}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••••••"
              />

              <PasswordInput
                key={`${modeKey}-confirm-new`}
                id="auth-reset-confirm-password"
                name="confirm_new_password"
                label="Confirm New Password"
                required
                minLength={12}
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="••••••••••••"
              />

              <PasswordChecklist
                password={newPassword}
                confirmPassword={confirmNewPassword}
              />

              <div className="flex items-center justify-between text-[11px]">
                <button
                  type="button"
                  onClick={() => resetRegisterFlow(true)}
                  className="text-slate-500 hover:text-slate-900"
                >
                  Use a different email
                </button>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || loading}
                  onClick={handleRequestReset}
                  className="text-blue-700 font-semibold hover:underline disabled:text-slate-400 disabled:no-underline"
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitDisabled}
            className="w-full py-3 rounded-xl cobalt-btn font-bold text-xs uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading
              ? "Processing..."
              : isReset
              ? resetStep === 1
                ? "Send Password Reset Code"
                : "Reset Password"
              : isRegister
              ? registerStep === 1
                ? "Send 6-Digit Email OTP"
                : "Verify OTP & Complete Registration"
              : "Authenticate"}
          </button>
        </form>

        <div className="text-center text-xs text-slate-500 pt-3 border-t border-slate-100 space-y-2">
          {!isRegister && !isReset && (
            <button
              type="button"
              onClick={() => {
                resetRegisterFlow(true);
                setIsReset(true);
              }}
              className="block w-full text-slate-500 hover:text-blue-700"
            >
              Forgot password?
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              resetRegisterFlow(true);
              if (isReset) {
                setIsReset(false);
                setIsRegister(false);
              } else {
                setIsRegister(!isRegister);
              }
            }}
            className="text-blue-700 font-semibold hover:underline"
          >
            {isReset
              ? "Back to sign in"
              : isRegister
                ? "Already have an account? Sign in"
                : "New user? Create an account"}
          </button>
        </div>
      </div>
    </div>
  );
}
