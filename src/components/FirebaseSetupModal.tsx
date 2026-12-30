import { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { FIREBASE_PROJECT_ID, FIREBASE_STORAGE_BUCKET } from '../lib/firebase';

interface FirebaseSetupModalProps {
  open: boolean;
  onClose: () => void;
}

const CORS_SNIPPET = `[
  {
    "origin": ["*"],
    "method": ["GET", "HEAD", "POST", "PUT", "DELETE"],
    "maxAgeSeconds": 3600,
    "responseHeader": ["Content-Type", "Authorization", "x-goog-resumable"]
  }
]`;

export function FirebaseSetupModal({ open, onClose }: FirebaseSetupModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopyCors = async () => {
    try {
      await navigator.clipboard.writeText(CORS_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in sandbox
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B0907]/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl studio-card rounded-2xl max-h-[88vh] overflow-y-auto animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#312A24] flex items-center justify-between gap-4">
          <div>
            <h2 id="setup-modal-title" className="font-serif text-xl font-medium text-[#F5EFE4]">
              Firebase Console Setup
            </h2>
            <p className="text-xs text-[#B5AA9B] mt-1 font-mono">
              Project: {FIREBASE_PROJECT_ID}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup guide"
            className="p-2 rounded-lg text-[#B5AA9B] hover:text-[#F5EFE4] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 text-sm text-[#B5AA9B] leading-relaxed">
          <div className="space-y-2 pb-5 border-b border-[#312A24]">
            <h3 className="text-[#F5EFE4] font-medium">
              01. Email &amp; Password Authentication
            </h3>
            <p>
              Google Sign-In is already active. To allow Email &amp; Password registration and login, open Firebase Console &rarr; Authentication &rarr; Sign-in method, select <span className="text-[#F5EFE4]">Email/Password</span>, and enable it.
            </p>
          </div>

          <div className="space-y-2 pb-5 border-b border-[#312A24]">
            <h3 className="text-[#F5EFE4] font-medium">
              02. Firebase Storage for Direct File Uploads
            </h3>
            <p>
              Open Firebase Console &rarr; Storage and click Get Started for bucket{' '}
              <span className="font-mono text-xs text-[#DFBA74]">{FIREBASE_STORAGE_BUCKET}</span>.
              Paste the contents of the included <span className="font-mono text-xs text-[#F5EFE4]">storage.rules</span> file into the Rules tab and publish.
            </p>
            <p className="text-xs">
              Note: External HTTPS URL imports work immediately even before Storage is enabled.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-[#F5EFE4] font-medium">
                03. Storage CORS for ZIP Archive Downloads
              </h3>
              <button
                type="button"
                onClick={handleCopyCors}
                className="inline-flex items-center gap-1.5 text-xs text-[#CFA65B] hover:text-[#DFBA74] transition-colors whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy JSON'}</span>
              </button>
            </div>
            <p className="text-xs">
              Apply this CORS policy via Cloud Shell (<span className="font-mono text-[#F5EFE4]">gsutil cors set storage.cors.json gs://{FIREBASE_STORAGE_BUCKET}</span>) so browser-based collection ZIP exports can fetch your uploaded files cleanly.
            </p>
            <pre className="p-4 rounded-xl bg-[#13100E] border border-[#312A24] text-xs font-mono text-[#F5EFE4] overflow-x-auto">
              {CORS_SNIPPET}
            </pre>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#312A24] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E] text-sm font-medium transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
