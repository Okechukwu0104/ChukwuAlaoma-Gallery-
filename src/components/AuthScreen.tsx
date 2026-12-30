import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { ArrowRight, Eye, Loader2 } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { STUDIO_HERO_IMAGE } from '../lib/guestData';
import { BrandMark } from './BrandMark';

type AuthMode = 'signin' | 'signup' | 'reset';

interface AuthScreenProps {
  onExploreGuest: () => void;
  onNotify: (title: string, description?: string, tone?: 'gold' | 'neutral' | 'error') => void;
}

function formatAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email & Password sign-in is not yet enabled in your Firebase Console. Please use Google Sign-In below, or enable Email/Password under Authentication → Sign-in method.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please verify your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account already exists for this email address. Please sign in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing.';
    case 'auth/popup-blocked':
      return 'Browser blocked the sign-in popup. Please allow popups for this site and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return err instanceof Error ? err.message : 'Unable to complete authentication.';
  }
}

export function AuthScreen({ onExploreGuest, onNotify }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [heroFailed, setHeroFailed] = useState(false);

  const handleGoogleSignIn = async () => {
    setError('');
    setInfo('');
    setGoogleBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onNotify('Welcome to your studio', 'Signed in with your Google account.', 'gold');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError('Please enter your email address.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'reset') {
        await sendPasswordResetEmail(auth, cleanEmail);
        setInfo('Password reset link sent. Check your inbox (and spam folder).');
        setMode('signin');
      } else if (mode === 'signup') {
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setSubmitting(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        if (displayName.trim()) {
          await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 100) });
        }
        await sendEmailVerification(cred.user);
        onNotify(
          'Studio account created',
          'We sent a verification link to your email to unlock sharing and cloud sync.',
          'gold'
        );
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#13100E] text-[#F5EFE4] flex flex-col lg:flex-row">
      {/* Left warm sunlit studio showcase */}
      <div className="relative lg:w-[56%] p-6 sm:p-10 lg:p-12 flex flex-col justify-between min-h-[420px] lg:min-h-screen overflow-hidden border-b lg:border-b-0 lg:border-r border-[#312A24]/80">
        {!heroFailed ? (
          <img
            src={STUDIO_HERO_IMAGE}
            alt="ChukwuAlaoma Gallery private sunlit studio salon"
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#2A2018] via-[#1B1714] to-[#13100E]" />
        )}

        {/* Measured warm espresso scrim for high readability */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#13100E]/92 via-[#13100E]/55 to-[#13100E]/45"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between">
          <BrandMark size="md" layout="inline" />
          <span className="text-[11px] uppercase tracking-[0.22em] text-[#F5EFE4]/80">
            Private Studio
          </span>
        </div>

        <div className="relative z-10 max-w-xl mt-16 lg:mt-auto mb-6 space-y-5">
          <p className="font-serif italic text-base text-[#DFBA74]">
            ChukwuAlaoma Gallery
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[50px] font-medium leading-[1.12] tracking-tight text-[#F5EFE4] [text-wrap:balance]">
            A quiet home for the memories we keep.
          </h1>
          <p className="text-[15px] text-[#F5EFE4]/82 leading-relaxed max-w-md">
            Save your favorite photos, videos, and moments in simple collections, watch them back like stories, share together, and look back on every year.
          </p>

          <div className="pt-2">
            <button
              type="button"
              onClick={onExploreGuest}
              className="group inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl bg-[#1B1714]/85 backdrop-blur border border-[#CFA65B]/45 hover:border-[#DFBA74] text-sm text-[#F5EFE4] hover:text-[#DFBA74] transition-all whitespace-nowrap shadow-[0_10px_30px_-14px_rgba(0,0,0,0.8)]"
            >
              <Eye className="w-4 h-4 text-[#CFA65B]" />
              <span>Look Around First</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#F5EFE4]/75 border-t border-[#F5EFE4]/15 pt-5">
          <span>Simple collections</span>
          <span aria-hidden="true">·</span>
          <span>Easy sharing</span>
          <span aria-hidden="true">·</span>
          <span>Story mode</span>
          <span aria-hidden="true">·</span>
          <span>Yearly recap</span>
        </div>
      </div>

      {/* Right warm espresso authentication panel */}
      <div className="lg:w-[44%] flex items-center justify-center px-6 py-12 lg:px-14 bg-[#13100E]">
        <div className="w-full max-w-md space-y-7 animate-gallery-fade">
          <div className="text-center space-y-3.5">
            <BrandMark size="md" className="mx-auto" />
            <div className="space-y-1.5">
              <h2 className="font-serif text-2xl font-medium text-[#F5EFE4]">
                {mode === 'signin'
                  ? 'Welcome home'
                  : mode === 'signup'
                    ? 'Create your account'
                    : 'Reset your password'}
              </h2>
              <p className="text-sm text-[#B5AA9B]">
                {mode === 'signin'
                  ? 'Sign in to open ChukwuAlaoma Gallery — for Chukwukasi & Alaoma.'
                  : mode === 'signup'
                    ? 'Start saving your photos, videos, and collections together.'
                    : 'Enter your email and we will send a reset link.'}
              </p>
            </div>
          </div>

          <div className="studio-card rounded-2xl p-6 sm:p-8 space-y-6">
            {mode !== 'reset' && (
              <>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={googleBusy || submitting}
                  className="w-full h-11 px-4 rounded-xl bg-[#F5EFE4] text-[#13100E] text-sm font-medium hover:bg-[#FFFFFF] transition-colors flex items-center justify-center gap-3 disabled:opacity-60 whitespace-nowrap"
                >
                  {googleBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <GoogleGlyph />
                  )}
                  <span>Continue with Google</span>
                </button>

                <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.22em] text-[#B5AA9B]">
                  <span className="h-px flex-1 bg-[#312A24]" />
                  <span>or email</span>
                  <span className="h-px flex-1 bg-[#312A24]" />
                </div>
              </>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-name" className="block text-xs text-[#B5AA9B]">
                    Your name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Chukwukasi Okechukwu"
                    maxLength={100}
                    autoComplete="name"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#13100E] border border-[#312A24] text-sm text-[#F5EFE4] placeholder:text-[#B5AA9B]/50 focus:border-[#CFA65B] focus:outline-none transition-colors"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block text-xs text-[#B5AA9B]">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@studio.com"
                  maxLength={254}
                  autoComplete="email"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#13100E] border border-[#312A24] text-sm text-[#F5EFE4] placeholder:text-[#B5AA9B]/50 focus:border-[#CFA65B] focus:outline-none transition-colors"
                />
              </div>

              {mode !== 'reset' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="auth-password" className="block text-xs text-[#B5AA9B]">
                      Password
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setError('');
                          setInfo('');
                          setMode('reset');
                        }}
                        className="text-xs text-[#CFA65B] hover:text-[#DFBA74] transition-colors"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    minLength={6}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#13100E] border border-[#312A24] text-sm text-[#F5EFE4] placeholder:text-[#B5AA9B]/50 focus:border-[#CFA65B] focus:outline-none transition-colors"
                  />
                </div>
              )}

              {error ? (
                <div className="text-xs text-red-200 bg-red-950/35 border border-red-400/30 rounded-xl px-3.5 py-2.5 leading-relaxed">
                  {error}
                </div>
              ) : null}

              {info ? (
                <div className="text-xs text-[#DFBA74] bg-[#CFA65B]/12 border border-[#CFA65B]/35 rounded-xl px-3.5 py-2.5 leading-relaxed">
                  {info}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={submitting || googleBusy}
                className="w-full h-11 px-4 rounded-xl bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-60 whitespace-nowrap"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {mode === 'signin'
                    ? 'Open Studio'
                    : mode === 'signup'
                      ? 'Create Account'
                      : 'Send Reset Link'}
                </span>
              </button>
            </form>

            <div className="text-center text-xs text-[#B5AA9B] pt-1">
              {mode === 'signin' ? (
                <>
                  New to CA Gallery?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setInfo('');
                      setMode('signup');
                    }}
                    className="text-[#CFA65B] hover:text-[#DFBA74] font-medium transition-colors"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have a studio?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setInfo('');
                      setMode('signin');
                    }}
                    className="text-[#CFA65B] hover:text-[#DFBA74] font-medium transition-colors"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </div>

          <p className="text-center text-xs text-[#B5AA9B]/85">
            Prefer to wander first?{' '}
            <button
              type="button"
              onClick={onExploreGuest}
              className="text-[#F5EFE4] underline underline-offset-4 decoration-[#312A24] hover:decoration-[#CFA65B] transition-colors"
            >
              Explore the sample gallery
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29a7.18 7.18 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.09C6.23 6.86 8.88 4.75 12 4.75Z"
      />
    </svg>
  );
}
