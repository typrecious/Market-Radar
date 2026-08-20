import React from 'react';
import { RadarState } from '../types';
import { Radio, Search, CheckCircle2, XCircle, Loader2 } from 'lucide-react';

interface SignalsButtonProps {
  state: RadarState;
  onScanClick: () => void;
  disabled?: boolean;
}

export const SignalsButton: React.FC<SignalsButtonProps> = ({
  state,
  onScanClick,
  disabled,
}) => {
  const isScanning =
    state === 'STARTING' ||
    state === 'SCANNING' ||
    state === 'ANALYZING' ||
    state === 'QUALIFYING';

  const isLocked = state === 'SIGNAL_FOUND' || state === 'ACTIVE_30_MIN';
  const isNoSignal = state === 'NO_SIGNAL';

  let buttonLabel = 'SIGNALS';
  let buttonSubText = 'CLICK TO SCAN';
  let colorClasses =
    'border-cyan-400 bg-gradient-to-b from-cyan-900/80 via-slate-900 to-cyan-950/90 text-cyan-200 shadow-[0_0_40px_rgba(0,243,255,0.35)] hover:shadow-[0_0_60px_rgba(0,243,255,0.6)] hover:border-cyan-300';

  if (isScanning) {
    buttonLabel = 'SCANNING';
    buttonSubText = 'RADAR ACTIVE';
    colorClasses =
      'border-cyan-300 bg-gradient-to-b from-cyan-800/90 via-slate-900 to-cyan-950 text-cyan-100 shadow-[0_0_50px_rgba(0,243,255,0.6)] animate-pulse';
  } else if (isLocked) {
    buttonLabel = 'SIGNAL LOCKED';
    buttonSubText = '30-MIN VALIDITY';
    colorClasses =
      'border-emerald-400 bg-gradient-to-b from-emerald-900/90 via-slate-900 to-emerald-950 text-emerald-200 shadow-[0_0_50px_rgba(16,185,129,0.5)]';
  } else if (isNoSignal) {
    buttonLabel = 'NO SIGNAL';
    buttonSubText = 'WAIT / RETRY SCAN';
    colorClasses =
      'border-amber-500/80 bg-gradient-to-b from-amber-950/80 via-slate-900 to-amber-950/90 text-amber-200 shadow-[0_0_30px_rgba(245,158,11,0.3)]';
  }

  return (
    <div className="flex flex-col items-center justify-center py-4">
      <button
        onClick={onScanClick}
        disabled={disabled || isScanning}
        className={`group relative flex h-36 w-36 sm:h-44 sm:w-44 items-center justify-center rounded-full border-4 p-2 transition-all duration-300 transform active:scale-95 disabled:opacity-80 disabled:cursor-not-allowed ${colorClasses}`}
      >
        {/* Glowing Rings Outer Animation */}
        <div className="absolute -inset-1.5 rounded-full bg-gradient-to-r from-cyan-500 via-emerald-400 to-cyan-600 opacity-30 blur-md group-hover:opacity-60 transition duration-500" />

        {/* Inner Button Canvas */}
        <div className="relative flex h-full w-full flex-col items-center justify-center rounded-full border border-cyan-500/30 bg-slate-950/80 p-3 text-center backdrop-blur-md">
          {isScanning ? (
            <Loader2 className="h-8 w-8 text-cyan-300 animate-spin mb-1" />
          ) : isLocked ? (
            <CheckCircle2 className="h-8 w-8 text-emerald-400 mb-1" />
          ) : isNoSignal ? (
            <XCircle className="h-8 w-8 text-amber-400 mb-1" />
          ) : (
            <Radio className="h-8 w-8 text-cyan-400 group-hover:scale-110 transition-transform mb-1" />
          )}

          <span className="font-mono text-sm sm:text-base font-extrabold tracking-widest text-cyan-100 group-hover:text-cyan-300">
            {buttonLabel}
          </span>
          <span className="mt-1 font-mono text-[10px] sm:text-xs tracking-wider text-slate-400">
            {buttonSubText}
          </span>
        </div>
      </button>

      <span className="mt-3 text-xs font-mono text-slate-400">
        {isScanning ? 'Radar running 12 quant modules + Groq AI...' : 'Tap SIGNALS to trigger radar scan'}
      </span>
    </div>
  );
};
