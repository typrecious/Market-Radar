import React, { useState } from 'react';
import { MarketAsset } from '../types';
import { Search, X, Check, Globe, Sparkles, Filter } from 'lucide-react';

interface AssetSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  assets: MarketAsset[];
  selectedAssetId: string;
  onSelectAsset: (assetId: string) => void;
}

export const AssetSelectorModal: React.FC<AssetSelectorModalProps> = ({
  isOpen,
  onClose,
  assets,
  selectedAssetId,
  onSelectAsset,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  if (!isOpen) return null;

  const categories = ['ALL', 'FOREX', 'CRYPTO', 'COMMODITIES', 'INDICES'];

  const filteredAssets = assets.filter((asset) => {
    const matchesSearch =
      asset.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      asset.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      activeCategory === 'ALL' || asset.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-lg rounded-2xl border border-cyan-500/30 bg-[#080d1a] p-5 shadow-2xl font-mono text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-cyan-400" />
            <h2 className="text-base font-bold text-cyan-300">
              SELECT MARKET ASSET
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scan All Option */}
        <button
          onClick={() => {
            onSelectAsset('all');
            onClose();
          }}
          className={`w-full mb-4 flex items-center justify-between rounded-xl border p-3 transition-all ${
            selectedAssetId === 'all'
              ? 'border-cyan-400 bg-cyan-950/60 text-cyan-200 shadow-[0_0_15px_rgba(0,243,255,0.25)]'
              : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-cyan-500/40 hover:bg-slate-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-cyan-400 animate-pulse" />
            <div className="text-left">
              <span className="font-bold text-sm block">SCAN ALL AVAILABLE ASSETS</span>
              <span className="text-[11px] text-slate-400">
                AI Radar automatically scans and identifies the strongest setup
              </span>
            </div>
          </div>
          {selectedAssetId === 'all' && <Check className="h-5 w-5 text-cyan-400" />}
        </button>

        {/* Search Bar */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search symbol (e.g. EUR/USD, BTC, GOLD)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2 pl-9 pr-4 text-xs text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-2 mb-3 text-[11px]">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`rounded-lg px-2.5 py-1 font-semibold whitespace-nowrap transition-colors ${
                activeCategory === cat
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Asset List */}
        <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
          {filteredAssets.map((asset) => {
            const isSelected = selectedAssetId === asset.id;
            const isPositive = asset.change24h >= 0;

            return (
              <button
                key={asset.id}
                onClick={() => {
                  onSelectAsset(asset.id);
                  onClose();
                }}
                className={`w-full flex items-center justify-between rounded-xl border p-2.5 transition-all text-xs ${
                  isSelected
                    ? 'border-cyan-400 bg-cyan-950/40 text-cyan-200'
                    : 'border-slate-800/80 bg-slate-900/40 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="text-left">
                    <span className="font-bold text-sm block text-slate-100">
                      {asset.symbol}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {asset.name}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-right">
                  <div>
                    <span className="font-bold block text-slate-200">
                      {asset.price}
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${
                        isPositive ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isPositive ? '+' : ''}
                      {asset.change24h}%
                    </span>
                  </div>
                  {isSelected && <Check className="h-4 w-4 text-cyan-400" />}
                </div>
              </button>
            );
          })}

          {filteredAssets.length === 0 && (
            <div className="p-6 text-center text-xs text-slate-500">
              No matching assets found.
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="mt-4 pt-3 border-t border-slate-800 text-right">
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-4 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700"
          >
            RETURN TO RADAR
          </button>
        </div>
      </div>
    </div>
  );
};
