import React, { useEffect, useState } from 'react';
import { SignalRecord } from '../types';
import {
  TrendingUp,
  TrendingDown,
  Clock,
  Zap,
  ShieldAlert,
  XCircle,
  BrainCircuit,
  CheckCircle,
} from 'lucide-react';

interface SignalResultCardProps {
  signal: SignalRecord;
  onInvalidate?: (id: string) => void;
}

export const SignalResultCard: React.FC<SignalResultCardProps> = ({
  signal,
  onInvalidate,
}) => {
  const [timeLeftMs, setTimeLeftMs] = useState<number>(
    Math.max(0, signal.expiresAt - Date.now())
  );

  useEffect(() => {
    const timer = setInterval(() => {
      const remaining = Math.max(0, signal.expiresAt - Date.now());
      setTimeLeftMs(remaining);
    }, 1000);

    return () => clearInterval(timer);
  }, [signal.expiresAt]);

  const minutes = Math.floor(timeLeftMs / 60000);
  const seconds = Math.floor((timeLeftMs % 60000) / 1000);
  const isExpired = timeLeftMs <= 0 || signal.status === 'EXPIRED';
  const isBuy = signal.direction === 'BUY';
  const isNoSignal = signal.direction === 'NO_SIGNAL';

  // Format time display MM:SS
  const timeFormatted = `${minutes.toString().padStart(2, '0')}:${seconds
    .toString()
    .padStart(2, '0')}`;

  if (isNoSignal) {
    return (
      <div className="w-full max-w-2xl mx-auto rounded-2xl border border-amber-500/40 bg-slate-950/80 p-5 shadow-xl backdrop-blur-md font-mono text-slate-100">
        <div className="flex items-center gap-3 border-b border-amber-500/20 pb-3 mb-4">
          <ShieldAlert className="h-6 w-6 text-amber-400" />
          <div>
            <h3 className="text-base font-bold text-amber-300">
              NO STRONG SIGNAL FOUND ({signal.assetSymbol})
            </h3>
            <p className="text-xs text-slate-400">
              Market quality or directional momentum below 80/100 threshold
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 p-3.5 border border-slate-800 text-xs text-slate-300">
          <p className="font-semibold text-amber-200 mb-1">AI Reasoning:</p>
          <p>{signal.aiReasoning}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full max-w-2xl mx-auto rounded-2xl border-2 p-5 sm:p-6 shadow-2xl backdrop-blur-md font-mono text-slate-100 transition-all ${
        isBuy
          ? 'border-emerald-500/80 bg-gradient-to-b from-emerald-950/50 via-slate-950/90 to-slate-950 shadow-[0_0_50px_rgba(16,185,129,0.25)]'
          : 'border-rose-500/80 bg-gradient-to-b from-rose-950/50 via-slate-950/90 to-slate-950 shadow-[0_0_50px_rgba(244,63,94,0.25)]'
      }`}
    >
      {/* Header Banner */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-900 px-2.5 py-1 text-xs font-bold text-cyan-300 border border-cyan-500/30">
            {signal.assetSymbol}
          </span>
          <span className="text-xs text-slate-400">
            Entry: <strong className="text-slate-200">{signal.entryPrice}</strong>
          </span>
        </div>

        {/* Countdown Timer */}
        <div className="flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-slate-900/90 px-3 py-1 text-xs font-bold">
          <Clock className="h-4 w-4 text-cyan-400 animate-pulse" />
          <span className="text-slate-400">VALID:</span>
          <span
            className={`font-mono text-sm ${
              isExpired ? 'text-amber-400' : 'text-cyan-300'
            }`}
          >
            {isExpired ? 'EXPIRED' : timeFormatted}
          </span>
        </div>
      </div>

      {/* Main Signal Display */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2 my-2 border-y border-slate-800/80">
        <div className="flex items-center gap-4">
          <div
            className={`flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl border-2 shadow-lg ${
              isBuy
                ? 'border-emerald-400 bg-emerald-950/80 text-emerald-300 shadow-emerald-500/20'
                : 'border-rose-400 bg-rose-950/80 text-rose-300 shadow-rose-500/20'
            }`}
          >
            {isBuy ? (
              <TrendingUp className="h-10 w-10 sm:h-12 sm:w-12" />
            ) : (
              <TrendingDown className="h-10 w-10 sm:h-12 sm:w-12" />
            )}
          </div>

          <div>
            <span className="text-xs font-bold tracking-widest text-slate-400">
              STRONG SIGNAL DETECTED
            </span>
            <h2
              className={`text-3xl sm:text-4xl font-black tracking-wider ${
                isBuy ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {signal.direction}
            </h2>
            <span className="text-xs text-slate-400">
              Technical Score: <strong className="text-cyan-300">{signal.totalQuantScore}/100</strong>
            </span>
          </div>
        </div>

        {/* Confidence Badge */}
        <div className="flex flex-col items-center sm:items-end justify-center rounded-xl bg-slate-900/80 border border-slate-800 p-3.5 w-full sm:w-auto">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            MODEL CONFIDENCE
          </span>
          <span
            className={`text-2xl sm:text-3xl font-black ${
              isBuy ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {signal.confidenceScore}%
          </span>
          <span className="text-[10px] text-slate-500 mt-0.5">
            Statistical candidate alignment
          </span>
        </div>
      </div>

      {/* Metric Breakdown Cards */}
      <div className="grid grid-cols-3 gap-2 my-4 text-xs">
        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2.5 text-center">
          <span className="text-[10px] text-slate-400 block">TREND</span>
          <span className="font-bold text-cyan-300">
            {signal.quantScores.trendDirection.replace('STRONG_', '')}
          </span>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2.5 text-center">
          <span className="text-[10px] text-slate-400 block">MOMENTUM</span>
          <span className="font-bold text-cyan-300">
            RSI {signal.technicalDetails.rsiValue}
          </span>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2.5 text-center">
          <span className="text-[10px] text-slate-400 block">CONFIRMATION</span>
          <span className="font-bold text-cyan-300">
            {signal.quantScores.totalScore}%
          </span>
        </div>
      </div>

      {/* AI Reasoning Section */}
      <div className="rounded-xl bg-slate-900/90 border border-cyan-500/20 p-4 mb-4">
        <div className="flex items-center gap-2 mb-2 text-cyan-400 font-bold text-xs">
          <BrainCircuit className="h-4 w-4" />
          <span>GROQ AI REASONING ENGINE</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          {signal.aiReasoning}
        </p>

        {/* Key Confirmation Factors */}
        <div className="mt-3 pt-3 border-t border-slate-800">
          <span className="text-[11px] font-bold text-slate-400 block mb-1.5">
            KEY CONFIRMATION FACTORS:
          </span>
          <ul className="space-y-1 text-xs text-slate-300">
            {signal.keyConfirmationFactors.map((factor, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <CheckCircle className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>{factor}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Footer Controls & Disclaimer */}
      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800">
        <span>Signal ID: {signal.id.slice(0, 12)}</span>

        {signal.status === 'ACTIVE' && onInvalidate && (
          <button
            onClick={() => onInvalidate(signal.id)}
            className="flex items-center gap-1 text-amber-400 hover:text-amber-300 transition-colors"
          >
            <XCircle className="h-3.5 w-3.5" />
            <span>INVALIDATE SETUP</span>
          </button>
        )}
      </div>
    </div>
  );
};
