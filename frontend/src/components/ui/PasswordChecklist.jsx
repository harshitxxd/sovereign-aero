import React from 'react';
import { Check, Circle } from 'lucide-react';

// Must match backend validate_password() in backend/main.py exactly
export const SPECIAL_CHARS = '!@#$%^&*()_+-=[]{}|;:,.<>?';

export function getPasswordChecks(password = '', confirmPassword = '') {
  const rules = [
    {
      id: 'length',
      label: 'At least 12 characters',
      met: password.length >= 12,
    },
    {
      id: 'upper',
      label: 'One uppercase letter (A–Z)',
      met: /[A-Z]/.test(password),
    },
    {
      id: 'lower',
      label: 'One lowercase letter (a–z)',
      met: /[a-z]/.test(password),
    },
    {
      id: 'digit',
      label: 'One number (0–9)',
      met: /[0-9]/.test(password),
    },
    {
      id: 'special',
      label: `One special character: ${SPECIAL_CHARS}`,
      met: [...password].some((ch) => SPECIAL_CHARS.includes(ch)),
    },
  ];

  const matches = password.length > 0 && password === confirmPassword;
  const allValid = rules.every((r) => r.met) && matches;

  return { rules, matches, allValid };
}

/**
 * Live password requirements checklist for Sign Up and Reset Password flows.
 */
export default function PasswordChecklist({ password, confirmPassword }) {
  const { rules, matches } = getPasswordChecks(password, confirmPassword);

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5 text-[11px]">
      <div className="font-bold uppercase tracking-wider text-slate-500 text-[10px] mb-1">
        Password Requirements
      </div>
      {rules.map((rule) => (
        <div
          key={rule.id}
          className={`flex items-start gap-2 transition-colors ${
            rule.met ? 'text-emerald-700 font-medium' : 'text-slate-500'
          }`}
        >
          {rule.met ? (
            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <Circle className="w-3.5 h-3.5 text-slate-300 shrink-0 mt-0.5" />
          )}
          <span className="break-all">{rule.label}</span>
        </div>
      ))}
      <div
        className={`flex items-center gap-2 pt-1 mt-1 border-t border-slate-200 transition-colors ${
          matches ? 'text-emerald-700 font-medium' : 'text-slate-500'
        }`}
      >
        {matches ? (
          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        ) : (
          <Circle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
        )}
        <span>Passwords match</span>
      </div>
    </div>
  );
}
