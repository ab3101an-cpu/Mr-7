import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { signInWithPopup } from 'firebase/auth';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import type { CustomerProfile } from '../shared/types.ts';
import { BrandMark } from './BrandMark.tsx';

interface CustomerAuthSharedProps {
  brandName: string;
  logoUrl: string;
  initialMode?: 'login' | 'register';
  titleOverride?: string;
  onAuthenticated: (token: string, profile: CustomerProfile) => void;
  onDismiss?: () => void;
  isInline?: boolean;
}

export const CustomerAuthCard: React.FC<CustomerAuthSharedProps> = ({
  brandName,
  logoUrl,
  initialMode = 'login',
  titleOverride,
  onAuthenticated,
  onDismiss,
  isInline = false,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      const res = await fetch('/api/customer/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Google sign-in failed.');
      } else {
        onAuthenticated(data.token, data.profile);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('');
      } else {
        setError('Could not complete Google Sign-In. Please check popup access or use Gmail below.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint =
        mode === 'register' ? '/api/customer/auth/register' : '/api/customer/auth/login';
      const bodyPayload =
        mode === 'register'
          ? { email, password, displayName, whatsappPhone }
          : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
      } else {
        onAuthenticated(data.token, data.profile);
      }
    } catch {
      setError('Network error connecting to MR7 account service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`mr7-glass relative w-full max-w-md rounded-3xl border border-[#7C3AED]/45 p-5 sm:p-7 shadow-[0_24px_70px_-15px_rgba(124,58,237,0.6)] ${
        isInline ? 'mx-auto' : 'max-h-[92vh] overflow-y-auto'
      }`}
    >
      {!isInline && onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-[#12121D] text-zinc-400 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      <div className={`flex items-center gap-3 border-b border-white/10 pb-4 ${!isInline ? 'pr-8' : ''}`}>
        <BrandMark brandName={brandName} logoUrl={logoUrl} size="sm" />
        <span className="inline-flex items-center gap-1 rounded-full border border-[#06B6D4]/30 bg-[#06B6D4]/10 px-2.5 py-1 text-[10px] font-semibold text-[#06B6D4]">
          <Sparkles className="h-3 w-3" />
          <span>Customer Profile</span>
        </span>
      </div>

      <div className="mt-4">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
          {titleOverride ||
            (mode === 'register'
              ? 'Create Your MR7 Account'
              : 'Sign In to Account Profile')}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-zinc-400">
          Log in to access your profile, customize your ID, and get live order status updates.
        </p>
      </div>

      {/* Google One-Tap Sign-In */}
      <button
        type="button"
        disabled={loading || googleLoading}
        onClick={() => void handleGoogleSignIn()}
        className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#D4AF37]/40 bg-gradient-to-r from-[#171427] via-[#12172A] to-[#1A1320] py-3 text-xs sm:text-sm font-semibold text-white transition-all hover:border-[#F3E5AB] disabled:opacity-60"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
          <path
            fill="#4285F4"
            d="M23.74 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68l3.88 3.01c2.27-2.09 3.66-5.17 3.66-8.93z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
          />
          <path
            fill="#34A853"
            d="M12 23c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.01c-1.08.72-2.45 1.16-4.05 1.16-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
        </svg>
        <span>
          {googleLoading ? 'Connecting Google...' : 'Continue with Google / Gmail'}
        </span>
      </button>

      <div className="relative my-4 flex items-center">
        <div className="flex-grow border-t border-white/10" />
        <span className="mx-3 shrink-0 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
          Or with Email &amp; Password
        </span>
        <div className="flex-grow border-t border-white/10" />
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-[#0A0A12] p-1">
        <button
          type="button"
          onClick={() => {
            setError('');
            setMode('login');
          }}
          className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
            mode === 'login'
              ? 'bg-[#7C3AED] text-white'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setError('');
            setMode('register');
          }}
          className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
            mode === 'register'
              ? 'bg-[#7C3AED] text-white'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          Create Account
        </button>
      </div>

      {error && (
        <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-950/35 px-3.5 py-2.5 text-xs text-rose-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        {mode === 'register' && (
          <>
            <div>
              <label className="block text-[11px] font-medium text-zinc-300">
                Full Name *
              </label>
              <div className="relative mt-1">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Ali Raza"
                  className="h-10 w-full rounded-xl border border-white/15 bg-[#090910] pl-9 pr-3 text-xs sm:text-sm text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-300">
                WhatsApp Number (Optional)
              </label>
              <div className="relative mt-1">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="tel"
                  value={whatsappPhone}
                  onChange={(e) => setWhatsappPhone(e.target.value)}
                  placeholder="0307 1234567"
                  className="h-10 w-full rounded-xl border border-white/15 bg-[#090910] pl-9 pr-3 text-xs sm:text-sm text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>
          </>
        )}

        <div>
          <label className="block text-[11px] font-medium text-zinc-300">
            Gmail / Email Address *
          </label>
          <div className="relative mt-1">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="yourname@gmail.com"
              className="h-10 w-full rounded-xl border border-white/15 bg-[#090910] pl-9 pr-3 text-xs sm:text-sm text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-zinc-300">
            {mode === 'register'
              ? 'Password (8+ chars, letters & numbers) *'
              : 'Password *'}
          </label>
          <div className="relative mt-1">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="h-10 w-full rounded-xl border border-white/15 bg-[#090910] pl-9 pr-9 text-xs sm:text-sm text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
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

        <button
          type="submit"
          disabled={loading || googleLoading}
          className="mr7-cta-primary w-full rounded-xl py-2.5 sm:py-3 text-xs sm:text-sm font-semibold disabled:opacity-60"
        >
          {loading
            ? 'Please wait...'
            : mode === 'register'
              ? 'Create Account & Continue'
              : 'Sign In & View Profile'}
        </button>
      </form>

      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-zinc-400">
        <span className="inline-flex items-center gap-1.5 text-emerald-400">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Lifetime order history saved</span>
        </span>
        {!isInline && onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="text-zinc-400 underline-offset-2 hover:text-white hover:underline"
          >
            Browse first
          </button>
        )}
      </div>
    </div>
  );
};

interface CustomerAuthModalProps {
  isOpen: boolean;
  brandName: string;
  logoUrl: string;
  initialMode?: 'login' | 'register';
  titleOverride?: string;
  onAuthenticated: (token: string, profile: CustomerProfile) => void;
  onDismiss: () => void;
}

export const CustomerAuthModal: React.FC<CustomerAuthModalProps> = ({
  isOpen,
  ...rest
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') rest.onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, rest]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="mr7-customer-auth-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Customer Account Sign In"
        >
          <motion.div
            key="mr7-customer-auth-dialog"
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 330, damping: 25 }}
            className="w-full max-w-md"
          >
            <CustomerAuthCard {...rest} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
