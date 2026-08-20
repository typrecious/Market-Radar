export type RadarState =
  | 'IDLE'
  | 'STARTING'
  | 'SCANNING'
  | 'ANALYZING'
  | 'QUALIFYING'
  | 'SIGNAL_FOUND'
  | 'NO_SIGNAL'
  | 'ACTIVE_30_MIN'
  | 'EXPIRED'
  | 'INVALIDATED'
  | 'ERROR';

export type SignalDirection = 'BUY' | 'SELL' | 'NO_SIGNAL';

export type SignalStatus =
  | 'SCANNING'
  | 'QUALIFIED'
  | 'ACTIVE'
  | 'EXPIRED'
  | 'INVALIDATED'
  | 'COMPLETED'
  | 'NO_SIGNAL';

export type AssetCategory = 'FOREX' | 'CRYPTO' | 'COMMODITIES' | 'INDICES';

export interface MarketAsset {
  id: string;
  symbol: string;
  name: string;
  category: AssetCategory;
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
  volatility: 'LOW' | 'NORMAL' | 'HIGH';
  spreadPips: number;
  icon?: string;
}

export interface QuantitativeScores {
  trendDirection: 'STRONG_BULLISH' | 'STRONG_BEARISH' | 'WEAK_SIDEWAYS';
  trendDirectionScore: number; // 0-20
  trendStrengthScore: number;  // 0-20
  momentumScore: number;       // 0-15
  structureScore: number;      // 0-15
  breakoutScore: number;       // 0-10
  volatilityScore: number;     // 0-10
  multiTimeframeScore: number; // 0-10
  totalScore: number;          // 0-100
}

export interface TechnicalDetails {
  emaAlignment: 'BULLISH_STACK' | 'BEARISH_STACK' | 'MIXED';
  adxValue: number;
  rsiValue: number;
  macdHistogram: number;
  structurePattern: 'HIGHER_HIGHS' | 'LOWER_LOWS' | 'RANGING' | 'CONSOLIDATION';
  breakoutConfirmed: boolean;
  atrPips: number;
  multiTimeframeAgreement: boolean;
  marketQuality: 'HIGH' | 'MEDIUM' | 'LOW' | 'UNSUITABLE';
}

export interface SignalRecord {
  id: string;
  assetId: string;
  assetSymbol: string;
  assetName: string;
  direction: SignalDirection;
  confidenceScore: number; // percentage e.g. 88
  totalQuantScore: number; // 0-100
  quantScores: QuantitativeScores;
  technicalDetails: TechnicalDetails;
  aiReasoning: string;
  keyConfirmationFactors: string[];
  generatedAt: number; // timestamp ms
  expiresAt: number;   // timestamp ms (30 mins after generatedAt)
  status: SignalStatus;
  entryPrice: number;
  currentPrice: number;
  invalidatedReason?: string;
  dataSource: string;
  analysisVersion: string;
}

export interface ScanChecklist {
  trendAnalysis: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  momentumAnalysis: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  structureAnalysis: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  volatilityAnalysis: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  liquidityAnalysis: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  confirmation: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
}

export interface AdminSettings {
  minSignalThreshold: number; // default 80
  trendStrengthThreshold: number; // default 70
  scanIntervalSeconds: number; // default 30
  maxInstrumentsPerScan: number; // default 10
  signalValidityMinutes: number; // default 30
  autoSearchEnabled: boolean;
  cooldownSeconds: number; // default 60
  aiModel: string;
  dataProvider: string;
  maintenanceMode: boolean;
}

export interface SystemStatus {
  marketData: 'ONLINE' | 'DEGRADED' | 'OFFLINE';
  signalEngine: 'ONLINE' | 'BUSY' | 'OFFLINE';
  groqAI: 'ONLINE' | 'STANDBY' | 'OFFLINE';
  database: 'ONLINE' | 'OFFLINE';
  webSocket: 'ONLINE' | 'RECONNECTING' | 'OFFLINE';
  lastScanTimestamp?: number;
  activeSignalCount: number;
}
