import React from 'react';
import { Activity, Radio, Settings, History, Sliders, Zap } from 'lucide-react';
import { AdminSettings, SystemStatus } from '../types';

interface NavbarProps {
  systemStatus: SystemStatus;
  settings: AdminSettings;
  selectedAssetSymbol: string;
  onOpenAssetSelector: () => void;
  onOpenHistory: () => void;
  onOpenAdmin: () => void;
  onToggleAutoSearch: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  systemStatus,
  settings,
  selectedAssetSymbol,
  onOpenAssetSelector,
  onOpenHistory,
  onOpenAdmin,
  onToggleAutoSearch,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-cyan-500/20 bg-[#070b14]/90 backdrop-blur-md px-4 py-3 text-slate-100 shadow-lg shadow-cyan-950/30">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4">
        {/* Brand Title */}
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-950/40 shadow-[0_0_15px_rgba(0,243,255,0.25)]">
            <Radio className="h-5 w-5 text-cyan-400 animate-pulse" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-wider text-cyan-300 sm:text-lg font-mono">
                AI MARKET RADAR
              </h1>
              <span className="rounded-full bg-cyan-950/80 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-cyan-400 border border-cyan-500/30">
                V1.0
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              30-Min Live Quantitative Signal Engine
            </p>
          </div>
        </div>

        {/* Center Controls: Selected Pair & Auto Search */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Asset Selector Trigger */}
          <button
            onClick={onOpenAssetSelector}
            className="flex items-center gap-2 rounded-lg border border-cyan-500/30 bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition-all hover:border-cyan-400 hover:bg-cyan-950/50 hover:shadow-[0_0_10px_rgba(0,243,255,0.2)]"
          >
            <Sliders className="h-3.5 w-3.5 text-cyan-400" />
            <span className="text-slate-400 hidden xs:inline">PAIR:</span>
            <span className="font-mono text-cyan-300 font-bold">{selectedAssetSymbol}</span>
          </button>

          {/* Auto Search Mode Toggle */}
          <button
            onClick={onToggleAutoSearch}
            className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
              settings.autoSearchEnabled
                ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                : 'border-slate-700 bg-slate-900/60 text-slate-400 hover:border-slate-500 hover:text-slate-200'
            }`}
          >
            <Zap className={`h-3.5 w-3.5 ${settings.autoSearchEnabled ? 'text-emerald-400 animate-bounce' : 'text-slate-500'}`} />
            <span className="hidden md:inline">AUTO SEARCH:</span>
            <span className="font-mono font-bold">{settings.autoSearchEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* Right Tools: History & Admin */}
        <div className="flex items-center gap-2">
          {/* History Button */}
          <button
            onClick={onOpenHistory}
            className="relative flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-all hover:border-cyan-500/40 hover:text-cyan-300"
            title="Signal History"
          >
            <History className="h-4 w-4 text-cyan-400" />
            <span className="hidden sm:inline">HISTORY</span>
            {systemStatus.activeSignalCount > 0 && (
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-cyan-500 text-[10px] font-bold text-slate-950">
                {systemStatus.activeSignalCount}
              </span>
            )}
          </button>

          {/* Admin Dashboard Settings */}
          <button
            onClick={onOpenAdmin}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/80 text-slate-400 transition-all hover:border-cyan-500/50 hover:text-cyan-300 hover:shadow-[0_0_10px_rgba(0,243,255,0.2)]"
            title="Admin System Dashboard"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
