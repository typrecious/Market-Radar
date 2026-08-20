import React from 'react';
import { RadarState, ScanChecklist } from '../types';
import { Activity, ShieldCheck, Zap, AlertCircle } from 'lucide-react';

interface RadarDisplayProps {
  state: RadarState;
  statusText: string;
  rejectionReason?: string;
  assetSymbol: string;
  checklist: ScanChecklist;
  confidenceScore?: number;
}

export const RadarDisplay: React.FC<RadarDisplayProps> = ({
  state,
  statusText,
  rejectionReason,
  assetSymbol,
  checklist,
  confidenceScore,
}) => {
  const isScanning =
    state === 'STARTING' ||
    state === 'SCANNING' ||
    state === 'ANALYZING' ||
    state === 'QUALIFYING';

  const isSignalFound = state === 'SIGNAL_FOUND' || state === 'ACTIVE_30_MIN';
  const isNoSignal = state === 'NO_SIGNAL';

  return (
    <div className="relative flex flex-col items-center justify-center p-4 sm:p-6 w-full max-w-2xl mx-auto">
      {/* Outer Radar Container with Neon Glow */}
      <div className="relative flex items-center justify-center w-72 h-72 sm:w-88 sm:h-88 md:w-96 md:h-96 rounded-full border-2 border-cyan-500/30 bg-[#060a14]/90 shadow-[0_0_50px_rgba(0,243,255,0.15)] overflow-hidden">
        
        {/* Background Grid & Radial Lines */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,243,255,0.08)_0%,transparent_70%)] pointer-events-none" />
        
        {/* Crosshair Lines */}
        <div className="absolute w-full h-[1px] bg-cyan-500/20" />
        <div className="absolute h-full w-[1px] bg-cyan-500/20" />
        <div className="absolute w-full h-[1px] bg-cyan-500/10 rotate-45" />
        <div className="absolute w-full h-[1px] bg-cyan-500/10 -rotate-45" />

        {/* Concentric Radar Rings */}
        <div className="absolute w-[80%] h-[80%] rounded-full border border-cyan-500/20" />
        <div className="absolute w-[60%] h-[60%] rounded-full border border-cyan-500/25 border-dashed" />
        <div className="absolute w-[40%] h-[40%] rounded-full border border-cyan-500/30" />
        <div className="absolute w-[20%] h-[20%] rounded-full border border-cyan-500/40" />

        {/* Rotating Scanner Beam when scanning */}
        {(isScanning || state === 'IDLE') && (
          <div
            className={`absolute w-1/2 h-1/2 top-0 right-0 origin-bottom-left pointer-events-none ${
              isScanning ? 'animate-spin' : ''
            }`}
            style={{
              animationDuration: isScanning ? '2.5s' : '10s',
              background: 'conic-gradient(from 0deg at 0% 100%, rgba(0, 243, 255, 0.4) 0deg, rgba(0, 243, 255, 0) 60deg)',
            }}
          />
        )}

        {/* Glowing Radar Target Points / Particles */}
        <div className="absolute top-1/4 left-1/3 h-2 w-2 rounded-full bg-cyan-400 animate-ping opacity-75" />
        <div className="absolute bottom-1/3 right-1/4 h-2 w-2 rounded-full bg-emerald-400 animate-ping opacity-60" />
        <div className="absolute top-1/3 right-1/3 h-1.5 w-1.5 rounded-full bg-cyan-300 opacity-80" />

        {/* Center Orb */}
        <div className="relative z-10 flex flex-col items-center justify-center w-28 h-28 sm:w-36 sm:h-36 rounded-full border-2 border-cyan-400/50 bg-slate-950/80 shadow-[0_0_30px_rgba(0,243,255,0.4)] backdrop-blur-md">
          {isScanning && (
            <div className="flex flex-col items-center gap-1">
              <Activity className="h-6 w-6 sm:h-8 sm:w-8 text-cyan-400 animate-spin" />
              <span className="text-[10px] sm:text-xs font-mono tracking-widest text-cyan-300 font-bold animate-pulse">
                SCANNING
              </span>
            </div>
          )}

          {isSignalFound && (
            <div className="flex flex-col items-center gap-1">
              <Zap className="h-7 w-7 sm:h-9 sm:w-9 text-emerald-400 animate-bounce" />
              <span className="text-[10px] sm:text-xs font-mono tracking-widest text-emerald-400 font-bold">
                LOCKED
              </span>
            </div>
          )}

          {isNoSignal && (
            <div className="flex flex-col items-center gap-1">
              <AlertCircle className="h-7 w-7 sm:h-8 sm:w-8 text-amber-400" />
              <span className="text-[10px] sm:text-xs font-mono tracking-widest text-amber-400 font-bold">
                NO SIGNAL
              </span>
            </div>
          )}

          {state === 'IDLE' && (
            <div className="flex flex-col items-center gap-1">
              <ShieldCheck className="h-6 w-6 sm:h-8 sm:w-8 text-cyan-400/80" />
              <span className="text-[10px] sm:text-xs font-mono tracking-widest text-cyan-400/70 font-semibold">
                RADAR READY
              </span>
            </div>
          )}
        </div>

        {/* Live HUD Telemetry Text */}
        <div className="absolute bottom-3 text-center px-4">
          <p className="text-[11px] font-mono tracking-wider text-cyan-300 font-semibold truncate max-w-[240px]">
            {statusText}
          </p>
        </div>
      </div>

      {/* Radar Analysis Checklist Panel */}
      <div className="mt-6 w-full rounded-xl border border-cyan-500/20 bg-slate-950/70 p-4 shadow-lg backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-cyan-500/20 pb-2 mb-3">
          <span className="text-xs font-mono text-cyan-400 tracking-wider font-bold">
            RADAR ANALYSIS PIPELINE ({assetSymbol})
          </span>
          <span className="text-[10px] font-mono text-slate-400">
            {isScanning ? 'PROCESSING...' : state}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs font-mono">
          <div className="flex items-center justify-between rounded bg-slate-900/60 p-2 border border-slate-800">
            <span className="text-slate-300">Trend Analysis</span>
            <span className="font-bold text-cyan-400">
              {checklist.trendAnalysis === 'COMPLETED' ? '✓ CONFIRMED' : '...'}
            </span>
          </div>

          <div className="flex items-center justify-between rounded bg-slate-900/60 p-2 border border-slate-800">
            <span className="text-slate-300">Momentum</span>
            <span className="font-bold text-cyan-400">
              {checklist.momentumAnalysis === 'COMPLETED' ? '✓ CONFIRMED' : '...'}
            </span>
          </div>

          <div className="flex items-center justify-between rounded bg-slate-900/60 p-2 border border-slate-800">
            <span className="text-slate-300">Structure</span>
            <span className="font-bold text-cyan-400">
              {checklist.structureAnalysis === 'COMPLETED' ? '✓ CONFIRMED' : '...'}
            </span>
          </div>

          <div className="flex items-center justify-between rounded bg-slate-900/60 p-2 border border-slate-800">
            <span className="text-slate-300">Volatility</span>
            <span className="font-bold text-cyan-400">
              {checklist.volatilityAnalysis === 'COMPLETED' ? '✓ NORMAL' : '...'}
            </span>
          </div>

          <div className="flex items-center justify-between rounded bg-slate-900/60 p-2 border border-slate-800">
            <span className="text-slate-300">Liquidity</span>
            <span className="font-bold text-cyan-400">
              {checklist.liquidityAnalysis === 'COMPLETED' ? '✓ HIGH' : '...'}
            </span>
          </div>

          <div className="flex items-center justify-between rounded bg-slate-900/60 p-2 border border-slate-800">
            <span className="text-slate-300">Multi-TF AI</span>
            <span className="font-bold text-cyan-400">
              {checklist.confirmation === 'COMPLETED' ? '✓ QUALIFIED' : '...'}
            </span>
          </div>
        </div>

        {rejectionReason && (
          <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-950/20 p-2.5 text-xs text-amber-300 font-mono">
            <span className="font-bold uppercase tracking-wide">WAIT REASON: </span>
            {rejectionReason}
          </div>
        )}
      </div>
    </div>
  );
};
