import { useState } from 'react';
import { reload, sendEmailVerification, type User } from 'firebase/auth';
import { MailCheck, RefreshCw } from 'lucide-react';

interface EmailVerificationBannerProps {
  user: User;
  onVerified: () => void;
  onNotify: (title: string, description?: string, tone?: 'gold' | 'neutral' | 'error') => void;
}

export function EmailVerificationBanner({
  user,
  onVerified,
  onNotify,
}: EmailVerificationBannerProps) {
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleResend = async () => {
    setSending(true);
    try {
      await sendEmailVerification(user);
      onNotify('Verification email sent', `Check ${user.email} to confirm your address.`, 'gold');
    } catch (err) {
      onNotify(
        'Could not send email',
        err instanceof Error ? err.message : 'Please wait a moment before retrying.',
        'error'
      );
    } finally {
      setSending(false);
    }
  };

  const handleCheck = async () => {
    setChecking(true);
    try {
      await reload(user);
      if (user.emailVerified) {
        onVerified();
        onNotify('Email verified', 'Your private studio workspace is now unlocked.', 'gold');
      } else {
        onNotify(
          'Not verified yet',
          'Open the confirmation link in your email inbox, then check again.',
          'neutral'
        );
      }
    } catch (err) {
      onNotify('Unable to refresh', err instanceof Error ? err.message : 'Try again.', 'error');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="bg-[#1B1714] border-b border-[#CFA65B]/35">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 text-sm">
          <MailCheck className="w-4 h-4 text-[#CFA65B] shrink-0 mt-0.5 sm:mt-0" />
          <p className="text-[#F5EFE4]">
            Verify <span className="text-[#DFBA74] font-medium">{user.email}</span> to unlock cloud persistence and email-based sharing.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleResend}
            disabled={sending}
            className="px-3.5 py-1.5 rounded-lg text-xs border border-[#312A24] hover:border-[#CFA65B]/50 text-[#F5EFE4] transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            {sending ? 'Sending...' : 'Resend Link'}
          </button>
          <button
            type="button"
            onClick={handleCheck}
            disabled={checking}
            className="px-3.5 py-1.5 rounded-lg text-xs bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
            <span>I&apos;ve Verified</span>
          </button>
        </div>
      </div>
    </div>
  );
}
