import React, { useState } from 'react';
import { AdminSettings, SystemStatus } from '../types';
import { Settings, X, Activity, Server, Database, Brain, Zap, CheckCircle2, Save } from 'lucide-react';

interface AdminDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  systemStatus: SystemStatus;
  settings: AdminSettings;
  onSaveSettings: (newSettings: Partial<AdminSettings>) => void;
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  isOpen,
  onClose,
  systemStatus,
  settings,
  onSaveSettings,
}) => {
  const [formData, setFormData] = useState<AdminSettings>({ ...settings });
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(formData);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md font-mono text-slate-100">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-cyan-500/30 bg-[#080d1a] p-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-cyan-400" />
            <h2 className="text-base font-bold text-cyan-300">
              ADMINISTRATOR DASHBOARD & SYSTEM STATUS
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* System Status Indicators */}
        <div className="mb-6 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
            SYSTEM TELEMETRY
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Activity className="h-3.5 w-3.5 text-cyan-400" /> Market Feed
              </span>
              <span className="font-bold text-emerald-400">
                {systemStatus.marketData}
              </span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Server className="h-3.5 w-3.5 text-cyan-400" /> Signal Engine
              </span>
              <span className="font-bold text-emerald-400">
                {systemStatus.signalEngine}
              </span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Brain className="h-3.5 w-3.5 text-cyan-400" /> Groq / AI Brain
              </span>
              <span className="font-bold text-emerald-400">
                {systemStatus.groqAI}
              </span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Database className="h-3.5 w-3.5 text-cyan-400" /> Database
              </span>
              <span className="font-bold text-emerald-400">
                {systemStatus.database}
              </span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Zap className="h-3.5 w-3.5 text-cyan-400" /> Real-time SSE
              </span>
              <span className="font-bold text-emerald-400">
                {systemStatus.webSocket}
              </span>
            </div>
          </div>
        </div>

        {/* Configuration Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            QUANTITATIVE ENGINE CONFIGURATION
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Min Signal Score Threshold (0-100)
              </label>
              <input
                type="number"
                min={50}
                max={98}
                value={formData.minSignalThreshold}
                onChange={(e) =>
                  setFormData({ ...formData, minSignalThreshold: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-500">Default: 80</span>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Signal Validity Period (Minutes)
              </label>
              <input
                type="number"
                min={5}
                max={120}
                value={formData.signalValidityMinutes}
                onChange={(e) =>
                  setFormData({ ...formData, signalValidityMinutes: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-500">Default: 30 minutes</span>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Auto-Search Scan Interval (Seconds)
              </label>
              <input
                type="number"
                min={10}
                max={300}
                value={formData.scanIntervalSeconds}
                onChange={(e) =>
                  setFormData({ ...formData, scanIntervalSeconds: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-500">Default: 30s</span>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                AI Reasoning Provider
              </label>
              <select
                value={formData.aiModel}
                onChange={(e) => setFormData({ ...formData, aiModel: e.target.value })}
                className="w-full rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-200 focus:border-cyan-500 focus:outline-none"
              >
                <option value="Groq / Gemini 2.5 Flash">Groq / Gemini 2.5 Flash Engine</option>
                <option value="Groq Llama 3 70B Quant">Groq Llama 3 70B Quantized</option>
                <option value="Gemini 2.5 Pro">Gemini 2.5 Pro Deep Reasoning</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
            <input
              type="checkbox"
              id="maintenance"
              checked={formData.maintenanceMode}
              onChange={(e) =>
                setFormData({ ...formData, maintenanceMode: e.target.checked })
              }
              className="rounded border-slate-800 bg-slate-900 text-cyan-500 focus:ring-0"
            />
            <label htmlFor="maintenance" className="text-slate-300 font-semibold">
              Enable Maintenance Mode (Pause live radar scanning)
            </label>
          </div>

          {/* Submit */}
          <div className="pt-4 flex items-center justify-between border-t border-slate-800">
            {savedSuccess ? (
              <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                <CheckCircle2 className="h-4 w-4" /> Parameters Saved!
              </span>
            ) : (
              <span className="text-[10px] text-slate-500">
                Changes apply instantly across radar workers
              </span>
            )}

            <button
              type="submit"
              className="flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2 font-bold text-slate-950 shadow-lg shadow-cyan-500/20 hover:bg-cyan-400 transition-colors"
            >
              <Save className="h-4 w-4" /> SAVE CONFIG
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
