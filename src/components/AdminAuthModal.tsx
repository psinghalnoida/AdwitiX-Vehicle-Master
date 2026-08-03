import React, { useState } from 'react';
import { Lock, Unlock, ShieldCheck, KeyRound, Mail, CheckCircle2, AlertCircle, RefreshCw, X, UserCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdminAuthenticated: boolean;
  onAuthenticate: (mpin: string) => boolean;
  onLogout: () => void;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  isOpen,
  onClose,
  isAdminAuthenticated,
  onAuthenticate,
  onLogout
}) => {
  const [mpinInput, setMpinInput] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showRecovery, setShowRecovery] = useState<boolean>(false);
  const [recoveryEmail, setRecoveryEmail] = useState<string>('psinghalnoida@gmail.com');
  const [recoverySent, setRecoverySent] = useState<boolean>(false);
  const [isRecovering, setIsRecovering] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const success = onAuthenticate(mpinInput);
    if (success) {
      setSuccessMsg('mPIN Authenticated! Welcome Super Admin Piyush Singhal.');
      setMpinInput('');
      setTimeout(() => {
        onClose();
        setSuccessMsg(null);
      }, 1200);
    } else {
      setErrorMsg('Invalid mPIN entered. Please enter 4148 or click "Recover mPIN".');
    }
  };

  const handleTriggerRecovery = (e: React.FormEvent) => {
    e.preventDefault();
    if (recoveryEmail.trim().toLowerCase() !== 'psinghalnoida@gmail.com') {
      setErrorMsg('mPIN recovery is registered strictly for psinghalnoida@gmail.com');
      return;
    }

    setIsRecovering(true);
    setErrorMsg(null);

    setTimeout(() => {
      setIsRecovering(false);
      setRecoverySent(true);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-5 text-white relative"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition p-1 rounded-lg bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title Header */}
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Lock className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-lg font-bold">Admin Manual Override Lock</h2>
              <span className="bg-amber-400/10 text-amber-400 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded border border-amber-400/30">
                Piyush Singhal
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Automated Engine runs continuously. Access required for Manual Overrides.
            </p>
          </div>
        </div>

        {/* Current State Indicator */}
        {isAdminAuthenticated ? (
          <div className="bg-emerald-950/80 border border-emerald-500/40 rounded-xl p-4 text-xs space-y-3">
            <div className="flex items-center justify-between text-emerald-300 font-bold">
              <span className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <span>Super Admin Piyush Singhal (Authenticated)</span>
              </span>
              <span className="text-[10px] bg-emerald-900 px-2 py-0.5 rounded text-emerald-200">
                Full Override Access
              </span>
            </div>
            <p className="text-slate-300 text-[11px]">
              Registered Email: <strong className="text-emerald-300">psinghalnoida@gmail.com</strong>
            </p>
            <button
              onClick={() => {
                onLogout();
                onClose();
              }}
              aria-label="Lock Admin Portal"
              className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold py-2 rounded-lg text-xs transition flex items-center justify-center space-x-2 shadow-md"
            >
              <Lock className="w-4 h-4" />
              <span>Lock Admin Override Mode</span>
            </button>
          </div>
        ) : (
          <div>
            {!showRecovery ? (
              /* mPIN Login Form */
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">
                    Target Administrator Profile
                  </span>
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span>Piyush Singhal</span>
                    <span className="text-blue-400 font-mono text-[11px]">psinghalnoida@gmail.com</span>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-1.5 flex items-center justify-between">
                    <span>Enter 4-Digit Security mPIN</span>
                    <span className="text-slate-500 font-normal text-[11px]">Default mPIN: 4148</span>
                  </label>
                  <div className="relative">
                    <KeyRound className="w-5 h-5 absolute left-3 top-3 text-slate-500" />
                    <input
                      type="password"
                      maxLength={4}
                      value={mpinInput}
                      onChange={(e) => setMpinInput(e.target.value)}
                      placeholder="Enter 4-digit mPIN (4148)"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm font-mono text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      autoFocus
                    />
                  </div>
                </div>

                {errorMsg && (
                  <div className="bg-rose-950/80 border border-rose-800 rounded-lg p-3 text-xs text-rose-300 flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {successMsg && (
                  <div className="bg-emerald-950/80 border border-emerald-800 rounded-lg p-3 text-xs text-emerald-300 flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="submit"
                    className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs py-2.5 rounded-xl transition flex items-center justify-center space-x-2 shadow-lg shadow-blue-600/30"
                  >
                    <Unlock className="w-4 h-4" />
                    <span>Unlock Manual Override Mode</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowRecovery(true);
                      setErrorMsg(null);
                    }}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs px-3 py-2.5 rounded-xl transition"
                  >
                    Recover mPIN
                  </button>
                </div>
              </form>
            ) : (
              /* mPIN Recovery Workflow */
              <form onSubmit={handleTriggerRecovery} className="space-y-4">
                <div className="bg-blue-950/40 border border-blue-500/30 p-3.5 rounded-xl text-xs space-y-1">
                  <span className="text-blue-400 font-bold uppercase text-[10px]">
                    mPIN Self-Service Recovery Portal
                  </span>
                  <p className="text-slate-300 text-[11px]">
                    Enter the registered admin email address for Piyush Singhal to retrieve the mPIN credentials.
                  </p>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-1.5">
                    Registered Admin Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-5 h-5 absolute left-3 top-3 text-slate-500" />
                    <input
                      type="email"
                      value={recoveryEmail}
                      onChange={(e) => setRecoveryEmail(e.target.value)}
                      placeholder="psinghalnoida@gmail.com"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {recoverySent && (
                  <div className="bg-emerald-950/90 border border-emerald-500/50 p-4 rounded-xl text-xs space-y-2">
                    <div className="flex items-center space-x-2 text-emerald-300 font-bold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Security mPIN Dispatch Successful!</span>
                    </div>
                    <p className="text-slate-300 text-[11px]">
                      Security verification code dispatched to <strong className="text-white">psinghalnoida@gmail.com</strong>.
                    </p>
                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex items-center justify-between text-xs mt-2">
                      <span className="text-slate-400">Recovered mPIN Key:</span>
                      <span className="font-mono font-extrabold text-amber-300 text-base">4148</span>
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <div className="bg-rose-950/80 border border-rose-800 rounded-lg p-3 text-xs text-rose-300 flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={isRecovering}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs py-2.5 rounded-xl transition flex items-center justify-center space-x-2 shadow-md"
                  >
                    {isRecovering ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Dispatching mPIN...</span>
                      </>
                    ) : (
                      <>
                        <Mail className="w-4 h-4" />
                        <span>Recover mPIN to Email</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowRecovery(false);
                      setRecoverySent(false);
                      setErrorMsg(null);
                    }}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs px-4 py-2.5 rounded-xl transition"
                  >
                    Back to Login
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

      </motion.div>
    </div>
  );
};
