import React, { useState } from 'react';
import { SignalRecord } from '../types';
import { History, X, Search, Filter, TrendingUp, TrendingDown, Clock, ShieldAlert } from 'lucide-react';

interface SignalHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  signals: SignalRecord[];
}

export const SignalHistoryModal: React.FC<SignalHistoryModalProps> = ({
  isOpen,
  onClose,
  signals,
}) => {
  const [directionFilter, setDirectionFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchAsset, setSearchAsset] = useState<string>('');

  if (!isOpen) return null;

  const filteredSignals = signals.filter((sig) => {
    const matchesDirection =
      directionFilter === 'ALL' || sig.direction === directionFilter;
    const matchesStatus =
      statusFilter === 'ALL' || sig.status === statusFilter;
    const matchesAsset =
      sig.assetSymbol.toLowerCase().includes(searchAsset.toLowerCase()) ||
      sig.assetName.toLowerCase().includes(searchAsset.toLowerCase());

    return matchesDirection && matchesStatus && matchesAsset;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md font-mono text-slate-100">
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-cyan-500/30 bg-[#080d1a] p-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-cyan-400" />
            <h2 className="text-base font-bold text-cyan-300">
              SIGNAL HISTORY LOG ({signals.length})
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
          {/* Asset Search */}
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Filter by Asset..."
              value={searchAsset}
              onChange={(e) => setSearchAsset(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-900 py-2 pl-8 pr-3 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          {/* Direction Filter */}
          <select
            value={directionFilter}
            onChange={(e) => setDirectionFilter(e.target.value)}
            className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
          >
            <option value="ALL">All Directions (BUY / SELL / NO SIGNAL)</option>
            <option value="BUY">BUY Signals Only</option>
            <option value="SELL">SELL Signals Only</option>
            <option value="NO_SIGNAL">NO SIGNAL Audits</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">ACTIVE (Within 30 Min)</option>
            <option value="EXPIRED">EXPIRED</option>
            <option value="INVALIDATED">INVALIDATED</option>
            <option value="NO_SIGNAL">NO_SIGNAL</option>
          </select>
        </div>

        {/* Signals Table */}
        <div className="flex-1 overflow-y-auto border border-slate-800 rounded-xl bg-slate-950/60">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 bg-slate-900 text-slate-400 border-b border-slate-800 font-semibold">
              <tr>
                <th className="p-3">TIME</th>
                <th className="p-3">ASSET</th>
                <th className="p-3">SIGNAL</th>
                <th className="p-3">CONFIDENCE</th>
                <th className="p-3">QUANT SCORE</th>
                <th className="p-3">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredSignals.map((sig) => {
                const isBuy = sig.direction === 'BUY';
                const isSell = sig.direction === 'SELL';
                const dateFormatted = new Date(sig.generatedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <tr key={sig.id} className="hover:bg-slate-900/50 transition-colors">
                    <td className="p-3 text-slate-400 font-mono">{dateFormatted}</td>
                    <td className="p-3 font-bold text-slate-200">{sig.assetSymbol}</td>
                    <td className="p-3">
                      {isBuy && (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-950/80 border border-emerald-500/50 px-2 py-0.5 font-bold text-emerald-400">
                          <TrendingUp className="h-3 w-3" /> BUY
                        </span>
                      )}
                      {isSell && (
                        <span className="inline-flex items-center gap-1 rounded bg-rose-950/80 border border-rose-500/50 px-2 py-0.5 font-bold text-rose-400">
                          <TrendingDown className="h-3 w-3" /> SELL
                        </span>
                      )}
                      {!isBuy && !isSell && (
                        <span className="inline-flex items-center gap-1 rounded bg-slate-900 border border-slate-700 px-2 py-0.5 text-slate-400">
                          <ShieldAlert className="h-3 w-3" /> NO SIGNAL
                        </span>
                      )}
                    </td>
                    <td className="p-3 font-bold text-cyan-300">
                      {sig.direction !== 'NO_SIGNAL' ? `${sig.confidenceScore}%` : '-'}
                    </td>
                    <td className="p-3 font-mono text-slate-300">
                      {sig.totalQuantScore}/100
                    </td>
                    <td className="p-3">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                          sig.status === 'ACTIVE'
                            ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40'
                            : sig.status === 'EXPIRED'
                            ? 'bg-slate-900 text-slate-500 border border-slate-800'
                            : sig.status === 'INVALIDATED'
                            ? 'bg-amber-950 text-amber-300 border border-amber-500/40'
                            : 'bg-slate-900 text-slate-400'
                        }`}
                      >
                        {sig.status}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {filteredSignals.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    No signals matching current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400">
          <span>Total records: {filteredSignals.length}</span>
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-4 py-1.5 font-semibold text-slate-300 hover:bg-slate-700"
          >
            CLOSE LOG
          </button>
        </div>
      </div>
    </div>
  );
};
