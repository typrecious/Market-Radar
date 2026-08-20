import { MarketAsset, QuantitativeScores, TechnicalDetails } from '../types';

export interface SignalCandidate {
  asset: MarketAsset;
  direction: 'BUY' | 'SELL' | 'NO_SIGNAL';
  totalScore: number;
  quantScores: QuantitativeScores;
  technicalDetails: TechnicalDetails;
  qualifies: boolean;
  rejectionReason?: string;
}

// Generate realistic synthetic OHLC candles for technical calculations
export function generateCandleSeries(basePrice: number, seedOffset = 0, count = 50) {
  const candles = [];
  let currentPrice = basePrice;
  // Use pseudo deterministic variation based on seedOffset so asset scan is consistent yet dynamic
  const now = Date.now();

  for (let i = count - 1; i >= 0; i--) {
    const time = now - i * 60000; // 1-minute candles
    // Deterministic trend bias combined with noise
    const trendFactor = Math.sin((now / 100000) + seedOffset) * 0.0015;
    const noise = (Math.sin(i * 1.7 + seedOffset) * 0.001) - 0.0002;
    const changePercent = trendFactor + noise;
    
    const open = currentPrice;
    const close = open * (1 + changePercent);
    const high = Math.max(open, close) * (1 + Math.abs(Math.cos(i + seedOffset)) * 0.0005);
    const low = Math.min(open, close) * (1 - Math.abs(Math.sin(i + seedOffset)) * 0.0005);
    
    candles.push({ time, open, high, low, close });
    currentPrice = close;
  }
  return candles;
}

function calculateEMA(prices: number[], period: number): number {
  if (prices.length < period) return prices[prices.length - 1] || 0;
  const k = 2 / (period + 1);
  let ema = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < prices.length; i++) {
    ema = prices[i] * k + ema * (1 - k);
  }
  return ema;
}

function calculateRSI(closes: number[], period = 14): number {
  if (closes.length < period + 1) return 50;
  let gains = 0;
  let losses = 0;

  for (let i = closes.length - period; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }

  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export function analyzeAssetQuantitatively(
  asset: MarketAsset,
  minThreshold = 80
): SignalCandidate {
  // Use asset ID hash as seed offset
  let seed = 0;
  for (let i = 0; i < asset.id.length; i++) seed += asset.id.charCodeAt(i);

  const candles = generateCandleSeries(asset.price, seed);
  const closes = candles.map((c) => c.close);
  const highs = candles.map((c) => c.high);
  const lows = candles.map((c) => c.low);

  const ema20 = calculateEMA(closes, 20);
  const ema50 = calculateEMA(closes, 50);
  const ema200 = calculateEMA(closes, 200);

  const currentPrice = closes[closes.length - 1];
  const rsi14 = calculateRSI(closes, 14);

  // Calculate MACD approximation
  const ema12 = calculateEMA(closes, 12);
  const macdLine = ema12 - ema20;
  const macdHistogram = macdLine * 1000;

  // Detect structure (Higher Highs / Higher Lows vs Lower Highs / Lower Lows)
  const recentHighs = highs.slice(-10);
  const recentLows = lows.slice(-10);
  const firstHalfHigh = Math.max(...recentHighs.slice(0, 5));
  const secondHalfHigh = Math.max(...recentHighs.slice(5));
  const firstHalfLow = Math.min(...recentLows.slice(0, 5));
  const secondHalfLow = Math.min(...recentLows.slice(5));

  const isHigherHighsLows = secondHalfHigh > firstHalfHigh && secondHalfLow > firstHalfLow;
  const isLowerHighsLows = secondHalfHigh < firstHalfHigh && secondHalfLow < firstHalfLow;

  let structurePattern: TechnicalDetails['structurePattern'] = 'RANGING';
  if (isHigherHighsLows) structurePattern = 'HIGHER_HIGHS';
  else if (isLowerHighsLows) structurePattern = 'LOWER_LOWS';

  // Determine trend direction and scores according to weights
  // 1. Trend Direction (20% weight, 0-20 points)
  let trendDirection: QuantitativeScores['trendDirection'] = 'WEAK_SIDEWAYS';
  let trendDirectionScore = 0;
  let direction: 'BUY' | 'SELL' | 'NO_SIGNAL' = 'NO_SIGNAL';

  if (currentPrice > ema20 && ema20 > ema50 && ema50 > ema200) {
    trendDirection = 'STRONG_BULLISH';
    trendDirectionScore = 20;
    direction = 'BUY';
  } else if (currentPrice < ema20 && ema20 < ema50 && ema50 < ema200) {
    trendDirection = 'STRONG_BEARISH';
    trendDirectionScore = 20;
    direction = 'SELL';
  } else if (currentPrice > ema50) {
    trendDirection = 'STRONG_BULLISH';
    trendDirectionScore = 14;
    direction = 'BUY';
  } else if (currentPrice < ema50) {
    trendDirection = 'STRONG_BEARISH';
    trendDirectionScore = 14;
    direction = 'SELL';
  } else {
    trendDirection = 'WEAK_SIDEWAYS';
    trendDirectionScore = 5;
    direction = 'NO_SIGNAL';
  }

  // 2. Trend Strength Score (20% weight, 0-20 points)
  // ADX simulation / Slope steepness
  const priceSpread = Math.abs(currentPrice - ema50) / ema50;
  let adxValue = Math.min(65, Math.round(priceSpread * 5000) + 20);
  if (direction === 'NO_SIGNAL') adxValue = Math.min( adxValue, 22 );
  const trendStrengthScore = Math.min(20, Math.round((adxValue / 50) * 20));

  // 3. Momentum Score (15% weight, 0-15 points)
  let momentumScore = 0;
  if (direction === 'BUY') {
    if (rsi14 >= 52 && rsi14 <= 74 && macdHistogram > 0) momentumScore = 15;
    else if (rsi14 > 45 && rsi14 < 80) momentumScore = 10;
    else momentumScore = 4;
  } else if (direction === 'SELL') {
    if (rsi14 <= 48 && rsi14 >= 26 && macdHistogram < 0) momentumScore = 15;
    else if (rsi14 < 55 && rsi14 > 20) momentumScore = 10;
    else momentumScore = 4;
  } else {
    momentumScore = 5;
  }

  // 4. Market Structure Score (15% weight, 0-15 points)
  let structureScore = 0;
  if (direction === 'BUY' && structurePattern === 'HIGHER_HIGHS') structureScore = 15;
  else if (direction === 'SELL' && structurePattern === 'LOWER_LOWS') structureScore = 15;
  else if (structurePattern === 'RANGING') structureScore = 6;
  else structureScore = 8;

  // 5. Breakout / Retest Detection (10% weight, 0-10 points)
  const recentMax = Math.max(...highs.slice(-20, -1));
  const recentMin = Math.min(...lows.slice(-20, -1));
  let breakoutConfirmed = false;
  let breakoutScore = 0;

  if (direction === 'BUY' && currentPrice > recentMax) {
    breakoutConfirmed = true;
    breakoutScore = 10;
  } else if (direction === 'SELL' && currentPrice < recentMin) {
    breakoutConfirmed = true;
    breakoutScore = 10;
  } else {
    // Retest / Continuation setup
    breakoutScore = 7;
  }

  // 6. Volatility Score (10% weight, 0-10 points)
  // Check if ATR is normal (not hyper crazy or dead)
  const atrPips = Math.round((highs[highs.length - 1] - lows[lows.length - 1]) * 10000);
  let volatilityScore = 10;
  if (asset.volatility === 'HIGH' && atrPips > 50) volatilityScore = 8;
  if (asset.volatility === 'LOW') volatilityScore = 7;

  // 7. Multi-Timeframe Confirmation Score (10% weight, 0-10 points)
  // Simulate M1, M5, M15 alignment check
  const mtfAgreement =
    (direction === 'BUY' && rsi14 > 50 && ema20 > ema50) ||
    (direction === 'SELL' && rsi14 < 50 && ema20 < ema50);
  const multiTimeframeScore = mtfAgreement ? 10 : 4;

  // Compute Total Score
  const totalScore =
    trendDirectionScore +
    trendStrengthScore +
    momentumScore +
    structureScore +
    breakoutScore +
    volatilityScore +
    multiTimeframeScore;

  const quantScores: QuantitativeScores = {
    trendDirection,
    trendDirectionScore,
    trendStrengthScore,
    momentumScore,
    structureScore,
    breakoutScore,
    volatilityScore,
    multiTimeframeScore,
    totalScore,
  };

  const technicalDetails: TechnicalDetails = {
    emaAlignment:
      direction === 'BUY'
        ? 'BULLISH_STACK'
        : direction === 'SELL'
        ? 'BEARISH_STACK'
        : 'MIXED',
    adxValue,
    rsiValue: Math.round(rsi14 * 10) / 10,
    macdHistogram: Math.round(macdHistogram * 100) / 100,
    structurePattern,
    breakoutConfirmed,
    atrPips,
    multiTimeframeAgreement: mtfAgreement,
    marketQuality: totalScore >= 80 ? 'HIGH' : totalScore >= 65 ? 'MEDIUM' : 'LOW',
  };

  // Qualification Check
  let qualifies = true;
  let rejectionReason: string | undefined = undefined;

  if (direction === 'NO_SIGNAL') {
    qualifies = false;
    rejectionReason = 'Weak or sideways market structure detected.';
  } else if (totalScore < minThreshold) {
    qualifies = false;
    rejectionReason = `Technical score (${totalScore}/100) below quality threshold (${minThreshold}/100).`;
  } else if (structurePattern === 'RANGING') {
    qualifies = false;
    rejectionReason = 'Market is ranging without clear directional breakout.';
  } else if (!mtfAgreement) {
    qualifies = false;
    rejectionReason = 'Higher timeframe indicators conflict with short-term trend.';
  }

  return {
    asset,
    direction: qualifies ? direction : 'NO_SIGNAL',
    totalScore,
    quantScores,
    technicalDetails,
    qualifies,
    rejectionReason,
  };
}
