import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import type { AdminAuthStatus } from '../../shared/types.ts';
import { BrandMark } from '../BrandMark.tsx';

interface AdminAuthGateProps {
  authStatus: AdminAuthStatus;
  brandName: string;
  logoUrl: string;
  onAuthenticated: (
    token: string,
    email: string,
    username: string,
    mustChangePassword: boolean
  ) => void;
  onBackToStorefront: () => void;
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({
  authStatus,
  brandName,
  logoUrl,
  onAuthenticated,
  onBackToStorefront,
}) => {
  const [mode, setMode] = useState<'login' | 'claim' | 'recovery'>(
    authStatus.needsInitialClaim ? 'claim' : 'login'
  );
  // STRICTLY EMPTY BY DEFAULT — NEVER PRE-FILL CREDENTIALS
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoverySecret, setRecoverySecret] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'claim') {
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setLoading(true);
      try {
        const res = await fetch('/api/admin/auth/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, username, newPassword: password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Setup failed.');
        } else {
          onAuthenticated(
            data.token,
            data.email,
            data.username || username,
            Boolean(data.mustChangePassword)
          );
        }
      } catch {
        setError('Network error during initial admin setup.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'recovery') {
      if (password !== confirmPassword) {
        setError('New passwords do not match.');
        return;
      }
      setLoading(true);
      try {
        const res = await fetch('/api/admin/auth/recovery/reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            username,
            recoverySecret,
            newPassword: password,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Password recovery failed.');
        } else {
          onAuthenticated(
            data.token,
            data.email,
            data.username || username,
            Boolean(data.mustChangePassword)
          );
        }
      } catch {
        setError('Network error during password recovery.');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Standard Email + Username + Password login
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Sign in failed.');
      } else {
        onAuthenticated(
          data.token,
          data.email,
          data.username || username,
          Boolean(data.mustChangePassword)
        );
      }
    } catch {
      setError('Network error during authentication.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#070709] px-4 py-12">
      <div className="w-full max-w-md">
        <button
          type="button"
          onClick={onBackToStorefront}
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-[#F3E5AB]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Storefront</span>
        </button>

        <div className="mr7-glass rounded-2xl p-6 sm:p-8">
          <div className="flex items-center justify-between border-b border-white/10 pb-5">
            <BrandMark brandName={brandName} logoUrl={logoUrl} size="sm" />
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF37]">
              <ShieldCheck className="h-4 w-4" />
              <span>Admin Access</span>
            </span>
          </div>

          <div className="mt-6">
            <h1 className="font-display text-2xl font-bold text-white">
              {mode === 'claim'
                ? 'Initial Admin Security Setup'
                : mode === 'recovery'
                  ? 'Administrator Password Recovery'
                  : 'Sign In to MR7 Console'}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              {mode === 'claim'
                ? 'Set your administrator email address, username, and password to secure the console.'
                : mode === 'recovery'
                  ? 'Reset your admin password using your email, username, and server recovery passcode.'
                  : 'Enter your administrator Email Address, Username, and Password.'}
            </p>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off" className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="email"
                  name="admin_email_manual"
                  autoComplete="off"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter administrator email address"
                  className="h-11 w-full rounded-xl border border-white/15 bg-[#09090D] pl-10 pr-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300">
                Username
              </label>
              <div className="relative mt-1.5">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  name="admin_username_manual"
                  autoComplete="off"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter administrator username"
                  className="h-11 w-full rounded-xl border border-white/15 bg-[#09090D] pl-10 pr-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            {mode === 'recovery' && (
              <div>
                <label className="block text-xs font-medium text-zinc-300">
                  Server Recovery Passcode
                </label>
                <div className="relative mt-1.5">
                  <input
                    type={showRecovery ? 'text' : 'password'}
                    autoComplete="off"
                    required
                    value={recoverySecret}
                    onChange={(e) => setRecoverySecret(e.target.value)}
                    placeholder="Enter server recovery secret"
                    className="h-11 w-full rounded-xl border border-white/15 bg-[#09090D] pl-3.5 pr-10 text-sm text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRecovery((s) => !s)}
                    aria-label={showRecovery ? 'Hide recovery passcode' : 'Show recovery passcode'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                  >
                    {showRecovery ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-300">
                {mode === 'login' ? 'Password' : 'New Strong Password (8+ chars, letters & numbers)'}
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="admin_password_manual"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="h-11 w-full rounded-xl border border-white/15 bg-[#09090D] pl-10 pr-10 text-sm text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {(mode === 'claim' || mode === 'recovery') && (
              <div>
                <label className="block text-xs font-medium text-zinc-300">
                  Confirm New Password
                </label>
                <div className="relative mt-1.5">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    className="h-11 w-full rounded-xl border border-white/15 bg-[#09090D] pl-10 pr-10 text-sm text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((s) => !s)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="gold-gradient-btn w-full rounded-xl py-3 text-sm font-semibold disabled:opacity-60"
            >
              {loading
                ? 'Verifying...'
                : mode === 'claim'
                  ? 'Save Admin Credentials & Enter'
                  : mode === 'recovery'
                    ? 'Reset Password & Sign In'
                    : 'Sign In'}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
            {!authStatus.needsInitialClaim && mode !== 'recovery' ? (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode('recovery');
                }}
                className="text-zinc-400 hover:text-[#F3E5AB]"
              >
                Forgot password?
              </button>
            ) : mode === 'recovery' ? (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode('login');
                }}
                className="text-zinc-400 hover:text-[#F3E5AB]"
              >
                Back to Sign In
              </button>
            ) : (
              <span className="text-zinc-500">First-run setup active</span>
            )}
            <span className="font-mono-tabular text-[11px] text-zinc-500">
              Scrypt + HMAC
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
