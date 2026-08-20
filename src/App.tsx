import React, { useEffect, useState, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { RadarDisplay } from './components/RadarDisplay';
import { SignalsButton } from './components/SignalsButton';
import { SignalResultCard } from './components/SignalResultCard';
import { AssetSelectorModal } from './components/AssetSelectorModal';
import { SignalHistoryModal } from './components/SignalHistoryModal';
import { AdminDashboardModal } from './components/AdminDashboardModal';

import {
  AdminSettings,
  MarketAsset,
  RadarState,
  ScanChecklist,
  SignalRecord,
  SystemStatus,
} from './types';
import {
  Radio,
  Sliders,
  History,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Info,
  CheckCircle2,
} from 'lucide-react';

export default function App() {
  const [assets, setAssets] = useState<MarketAsset[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState<string>('all');
  const [radarState, setRadarState] = useState<RadarState>('IDLE');
  const [radarStatusText, setRadarStatusText] = useState<string>('Radar Ready. Click SIGNALS to scan live market.');
  const [rejectionReason, setRejectionReason] = useState<string | undefined>();
  
  const [signals, setSignals] = useState<SignalRecord[]>([]);
  const [activeSignal, setActiveSignal] = useState<SignalRecord | null>(null);

  const [checklist, setChecklist] = useState<ScanChecklist>({
    trendAnalysis: 'PENDING',
    momentumAnalysis: 'PENDING',
    structureAnalysis: 'PENDING',
    volatilityAnalysis: 'PENDING',
    liquidityAnalysis: 'PENDING',
    confirmation: 'PENDING',
  });

  const [settings, setSettings] = useState<AdminSettings>({
    minSignalThreshold: 80,
    trendStrengthThreshold: 70,
    scanIntervalSeconds: 30,
    maxInstrumentsPerScan: 10,
    signalValidityMinutes: 30,
    autoSearchEnabled: false,
    cooldownSeconds: 30,
    aiModel: 'Groq / Gemini 2.5 Flash',
    dataProvider: 'Authorized Live Financial Feed',
    maintenanceMode: false,
  });

  const [systemStatus, setSystemStatus] = useState<SystemStatus>({
    marketData: 'ONLINE',
    signalEngine: 'ONLINE',
    groqAI: 'ONLINE',
    database: 'ONLINE',
    webSocket: 'ONLINE',
    activeSignalCount: 0,
  });

  // Modal open states
  const [isAssetSelectorOpen, setIsAssetSelectorOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  // Helper for current selected asset symbol
  const selectedAsset = assets.find((a) => a.id === selectedAssetId);
  const selectedAssetSymbol = selectedAssetId === 'all' ? 'ALL ASSETS' : selectedAsset?.symbol || selectedAssetId;

  // Connect to SSE Live Stream
  useEffect(() => {
    const eventSource = new EventSource('/api/radar/stream');

    eventSource.addEventListener('INITIAL_STATE', (e) => {
      const data = JSON.parse(e.data);
      if (data.assets) setAssets(data.assets);
      if (data.signals) {
        setSignals(data.signals);
        const latestActive = data.signals.find((s: SignalRecord) => s.status === 'ACTIVE');
        if (latestActive) setActiveSignal(latestActive);
      }
      if (data.settings) setSettings(data.settings);
      if (data.state) setRadarState(data.state);
    });

    eventSource.addEventListener('MARKET_TICK', (e) => {
      const data = JSON.parse(e.data);
      if (data.assets) setAssets(data.assets);
    });

    eventSource.addEventListener('SIGNALS_UPDATED', (e) => {
      const updatedSignals = JSON.parse(e.data);
      setSignals(updatedSignals);
      const activeCount = updatedSignals.filter((s: SignalRecord) => s.status === 'ACTIVE').length;
      setSystemStatus((prev) => ({ ...prev, activeSignalCount: activeCount }));

      const latestActive = updatedSignals.find((s: SignalRecord) => s.status === 'ACTIVE');
      if (latestActive) setActiveSignal(latestActive);
    });

    eventSource.addEventListener('RADAR_STATE', (e) => {
      const data = JSON.parse(e.data);
      if (data.state) setRadarState(data.state);
      if (data.step) setRadarStatusText(data.step);
      if (data.rejectionReason) setRejectionReason(data.rejectionReason);

      // Animate checklist based on state
      if (data.state === 'STARTING') {
        setChecklist({
          trendAnalysis: 'IN_PROGRESS',
          momentumAnalysis: 'PENDING',
          structureAnalysis: 'PENDING',
          volatilityAnalysis: 'PENDING',
          liquidityAnalysis: 'PENDING',
          confirmation: 'PENDING',
        });
      } else if (data.state === 'SCANNING') {
        setChecklist({
          trendAnalysis: 'COMPLETED',
          momentumAnalysis: 'IN_PROGRESS',
          structureAnalysis: 'PENDING',
          volatilityAnalysis: 'PENDING',
          liquidityAnalysis: 'PENDING',
          confirmation: 'PENDING',
        });
      } else if (data.state === 'ANALYZING') {
        setChecklist({
          trendAnalysis: 'COMPLETED',
          momentumAnalysis: 'COMPLETED',
          structureAnalysis: 'IN_PROGRESS',
          volatilityAnalysis: 'IN_PROGRESS',
          liquidityAnalysis: 'PENDING',
          confirmation: 'PENDING',
        });
      } else if (data.state === 'QUALIFYING' || data.state === 'SIGNAL_FOUND') {
        setChecklist({
          trendAnalysis: 'COMPLETED',
          momentumAnalysis: 'COMPLETED',
          structureAnalysis: 'COMPLETED',
          volatilityAnalysis: 'COMPLETED',
          liquidityAnalysis: 'COMPLETED',
          confirmation: 'COMPLETED',
        });
      }

      if (data.signal) {
        setActiveSignal(data.signal);
      }
    });

    eventSource.addEventListener('SETTINGS_UPDATED', (e) => {
      const updated = JSON.parse(e.data);
      setSettings(updated);
    });

    return () => {
      eventSource.close();
    };
  }, []);

  // Trigger manual scan
  const handleStartScan = async () => {
    setRejectionReason(undefined);
    try {
      await fetch('/api/radar/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assetId: selectedAssetId }),
      });
    } catch (err) {
      console.error('Failed to trigger scan:', err);
    }
  };

  // Toggle Auto Search
  const handleToggleAutoSearch = async () => {
    const nextVal = !settings.autoSearchEnabled;
    try {
      await fetch('/api/settings/auto-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: nextVal }),
      });
    } catch (err) {
      console.error('Failed to toggle auto search:', err);
    }
  };

  // Save Settings
  const handleSaveSettings = async (newSettings: Partial<AdminSettings>) => {
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSettings),
      });
    } catch (err) {
      console.error('Failed to save settings:', err);
    }
  };

  // Invalidate signal
  const handleInvalidateSignal = async (id: string) => {
    try {
      await fetch(`/api/signals/${id}/invalidate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (activeSignal?.id === id) {
        setActiveSignal(null);
      }
    } catch (err) {
      console.error('Failed to invalidate signal:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#060a12] text-slate-100 font-sans selection:bg-cyan-500 selection:text-slate-950">
      {/* Header Navigation */}
      <Navbar
        systemStatus={systemStatus}
        settings={settings}
        selectedAssetSymbol={selectedAssetSymbol}
        onOpenAssetSelector={() => setIsAssetSelectorOpen(true)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenAdmin={() => setIsAdminOpen(true)}
        onToggleAutoSearch={handleToggleAutoSearch}
      />

      {/* Live Assets Ticker Bar */}
      <div className="w-full bg-slate-950/80 border-b border-cyan-500/10 py-1.5 px-4 overflow-x-auto whitespace-nowrap text-xs font-mono scrollbar-none">
        <div className="inline-flex gap-6 items-center">
          <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-1">
            <Radio className="h-3 w-3 animate-pulse text-cyan-400" /> LIVE TICKS:
          </span>
          {assets.slice(0, 8).map((a) => {
            const isPos = a.change24h >= 0;
            return (
              <button
                key={a.id}
                onClick={() => setSelectedAssetId(a.id)}
                className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 transition-colors ${
                  selectedAssetId === a.id
                    ? 'bg-cyan-950 border border-cyan-500/40 text-cyan-300'
                    : 'hover:bg-slate-900 text-slate-300'
                }`}
              >
                <span className="font-bold">{a.symbol}</span>
                <span className="text-slate-200">{a.price}</span>
                <span className={isPos ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                  {isPos ? '▲' : '▼'}{Math.abs(a.change24h)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Radar Workspace */}
      <main className="mx-auto max-w-7xl px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left / Central Column: Radar Canvas & Central SIGNALS Button */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center gap-4">
          
          {/* Radar Screen */}
          <RadarDisplay
            state={radarState}
            statusText={radarStatusText}
            rejectionReason={rejectionReason}
            assetSymbol={selectedAssetSymbol}
            checklist={checklist}
          />

          {/* Large Circular SIGNALS Button */}
          <SignalsButton
            state={radarState}
            onScanClick={handleStartScan}
            disabled={settings.maintenanceMode}
          />
        </div>

        {/* Right Column: Signal Result Card & Quick Info */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Active Signal Result Display */}
          {activeSignal ? (
            <SignalResultCard
              signal={activeSignal}
              onInvalidate={handleInvalidateSignal}
            />
          ) : (
            <div className="rounded-2xl border border-cyan-500/20 bg-slate-950/70 p-6 shadow-xl backdrop-blur-md text-center font-mono">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cyan-950/80 border border-cyan-500/40 text-cyan-400 mx-auto mb-3">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-bold text-cyan-300 tracking-wider">
                NO ACTIVE LOCKED SIGNAL
              </h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Click the central <strong className="text-cyan-300">SIGNALS</strong> button to initiate an AI market radar scan across authorized live data.
              </p>

              <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-left text-xs space-y-2">
                <div className="flex items-center gap-2 text-cyan-400 font-bold">
                  <Info className="h-4 w-4" />
                  <span>30-MINUTE SIGNAL LIFECYCLE</span>
                </div>
                <p className="text-slate-300 text-[11px] leading-normal">
                  Signals require an 80/100 threshold score derived from 12 quantitative technical modules and verified by Groq AI. Weak conditions automatically yield <strong>NO SIGNAL</strong> to prevent low-probability setups.
                </p>
              </div>
            </div>
          )}

          {/* Quick Pair Switcher Card */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 shadow-xl backdrop-blur-md font-mono">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                FEATURED INSTRUMENTS
              </span>
              <button
                onClick={() => setIsAssetSelectorOpen(true)}
                className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
              >
                <Sliders className="h-3.5 w-3.5" /> SELECT PAIR
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {assets.slice(0, 6).map((asset) => (
                <button
                  key={asset.id}
                  onClick={() => setSelectedAssetId(asset.id)}
                  className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition-all ${
                    selectedAssetId === asset.id
                      ? 'border-cyan-400 bg-cyan-950/50 text-cyan-200'
                      : 'border-slate-800 bg-slate-900/40 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <span className="font-bold block">{asset.symbol}</span>
                    <span className="text-[10px] text-slate-500">{asset.category}</span>
                  </div>
                  <span className="font-mono text-cyan-300 font-bold">{asset.price}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Modals */}
      <AssetSelectorModal
        isOpen={isAssetSelectorOpen}
        onClose={() => setIsAssetSelectorOpen(false)}
        assets={assets}
        selectedAssetId={selectedAssetId}
        onSelectAsset={(id) => setSelectedAssetId(id)}
      />

      <SignalHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        signals={signals}
      />

      <AdminDashboardModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        systemStatus={systemStatus}
        settings={settings}
        onSaveSettings={handleSaveSettings}
      />
    </div>
  );
}
