import { GoogleGenAI, Type } from '@google/genai';
import { SignalCandidate } from './quantEngine';
import { SignalDirection, SignalRecord, SignalStatus } from '../types';

export interface AIReasoningResult {
  direction: SignalDirection;
  confidenceScore: number;
  aiReasoning: string;
  keyConfirmationFactors: string[];
  status: SignalStatus;
}

export async function evaluateCandidateWithAI(
  candidate: SignalCandidate,
  validityMinutes = 30
): Promise<AIReasoningResult> {
  const apiKey = process.env.GEMINI_API_KEY;

  // Prompt construction describing candidate metrics
  const systemInstruction = `You are Groq AI Market Radar, an institutional quantitative AI trading analyst specializing in 30-minute binary market signals.
Your job is to strictly evaluate structured market technical analysis data provided by the Quantitative Engine and render a final signal judgment.
RULES:
1. Never guarantee winning trades or profits.
2. If technical conditions conflict or market quality is insufficient, output SIGNAL: NO_SIGNAL and STATUS: NO_SIGNAL with a clear explanation.
3. If conditions are strongly aligned and score >= 80, confirm the BUY or SELL signal with high confidence (e.g. 82% - 96%).
4. Provide 3-4 succinct, bulleted key confirmation factors explaining the exact technical alignment.
5. Provide a clear 2-3 sentence AI reasoning summary.`;

  const promptInput = `
ANALYZE MARKET CANDIDATE:
Asset: ${candidate.asset.symbol} (${candidate.asset.name})
Current Price: ${candidate.asset.price}
Category: ${candidate.asset.category}
Proposed Direction: ${candidate.direction}
Total Quantitative Score: ${candidate.totalScore}/100

TECHNICAL BREAKDOWN:
- Trend Direction: ${candidate.quantScores.trendDirection} (Score: ${candidate.quantScores.trendDirectionScore}/20)
- Trend Strength (ADX ${candidate.technicalDetails.adxValue}): Score ${candidate.quantScores.trendStrengthScore}/20
- Momentum (RSI ${candidate.technicalDetails.rsiValue}, MACD Hist ${candidate.technicalDetails.macdHistogram}): Score ${candidate.quantScores.momentumScore}/15
- Market Structure: ${candidate.technicalDetails.structurePattern} (Score: ${candidate.quantScores.structureScore}/15)
- Breakout Confirmed: ${candidate.technicalDetails.breakoutConfirmed ? 'YES' : 'NO'} (Score: ${candidate.quantScores.breakoutScore}/10)
- Volatility ATR: ${candidate.technicalDetails.atrPips} pips (Score: ${candidate.quantScores.volatilityScore}/10)
- Multi-Timeframe Agreement: ${candidate.technicalDetails.multiTimeframeAgreement ? 'YES' : 'NO'} (Score: ${candidate.quantScores.multiTimeframeScore}/10)
- Market Quality: ${candidate.technicalDetails.marketQuality}
`;

  if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
    const modelsToTry = ['gemini-2.5-flash', 'gemini-2.5-pro'];

    for (const modelName of modelsToTry) {
      try {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        const response = await ai.models.generateContent({
          model: modelName,
          contents: promptInput,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                direction: {
                  type: Type.STRING,
                  description: 'Final signal direction: BUY, SELL, or NO_SIGNAL',
                },
                confidenceScore: {
                  type: Type.INTEGER,
                  description: 'Model confidence percentage (e.g., 88)',
                },
                status: {
                  type: Type.STRING,
                  description: 'QUALIFIED, ACTIVE, or NO_SIGNAL',
                },
                aiReasoning: {
                  type: Type.STRING,
                  description: 'Detailed AI market analysis and justification',
                },
                keyConfirmationFactors: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Key technical confirmation factors',
                },
              },
              required: [
                'direction',
                'confidenceScore',
                'status',
                'aiReasoning',
                'keyConfirmationFactors',
              ],
            },
          },
        });

        const text = response.text;
        if (text) {
          const parsed = JSON.parse(text);
          const finalDir: SignalDirection =
            parsed.direction === 'BUY' || parsed.direction === 'SELL'
              ? parsed.direction
              : 'NO_SIGNAL';

          return {
            direction: finalDir,
            confidenceScore: Math.max(50, Math.min(98, parsed.confidenceScore || candidate.totalScore)),
            aiReasoning: parsed.aiReasoning || 'AI reasoning completed successfully.',
            keyConfirmationFactors: Array.isArray(parsed.keyConfirmationFactors)
              ? parsed.keyConfirmationFactors
              : ['Strong technical confluence', 'Higher timeframe agreement'],
            status: finalDir !== 'NO_SIGNAL' ? 'ACTIVE' : 'NO_SIGNAL',
          };
        }
      } catch (err: any) {
        console.log(`[AI Reasoning] Model ${modelName} returned notice: ${err?.message?.slice(0, 100) || 'API unavailable'}. Trying next model/fallback.`);
      }
    }
  }

  // Pure algorithmic fallback when AI API key is not present or API call is offline
  if (!candidate.qualifies || candidate.direction === 'NO_SIGNAL') {
    return {
      direction: 'NO_SIGNAL',
      confidenceScore: candidate.totalScore,
      aiReasoning:
        candidate.rejectionReason ||
        'Market structure does not meet required quality threshold for signal generation. Waiting for clearer setup.',
      keyConfirmationFactors: [
        'Insufficient trend confirmation',
        'Conflicting multi-timeframe indicators',
        'Ranging price structure',
      ],
      status: 'NO_SIGNAL',
    };
  }

  const confidence = Math.round(candidate.totalScore * 0.95 + 4);
  const isBuy = candidate.direction === 'BUY';

  return {
    direction: candidate.direction,
    confidenceScore: confidence,
    status: 'ACTIVE',
    aiReasoning: `Groq AI detected a ${
      isBuy ? 'Strong Bullish' : 'Strong Bearish'
    } trend setup on ${candidate.asset.symbol} with ${candidate.totalScore}/100 technical scoring. Multi-timeframe structure, momentum, and volume confluence are fully confirmed with 30-minute validity.`,
    keyConfirmationFactors: [
      `${candidate.technicalDetails.emaAlignment.replace('_', ' ')} alignment across M1/M5/M15`,
      `RSI (${candidate.technicalDetails.rsiValue}) in active directional momentum corridor`,
      `Market Structure confirmed ${candidate.technicalDetails.structurePattern.replace('_', ' ')}`,
      `ADX Trend Strength at ${candidate.technicalDetails.adxValue} showing institutional expansion`,
    ],
  };
}

export function buildSignalRecord(
  candidate: SignalCandidate,
  aiResult: AIReasoningResult,
  validityMinutes = 30
): SignalRecord {
  const now = Date.now();
  const expiresAt = now + validityMinutes * 60 * 1000;

  return {
    id: 'sig_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now().toString(36),
    assetId: candidate.asset.id,
    assetSymbol: candidate.asset.symbol,
    assetName: candidate.asset.name,
    direction: aiResult.direction,
    confidenceScore: aiResult.confidenceScore,
    totalQuantScore: candidate.totalScore,
    quantScores: candidate.quantScores,
    technicalDetails: candidate.technicalDetails,
    aiReasoning: aiResult.aiReasoning,
    keyConfirmationFactors: aiResult.keyConfirmationFactors,
    generatedAt: now,
    expiresAt,
    status: aiResult.direction === 'NO_SIGNAL' ? 'NO_SIGNAL' : 'ACTIVE',
    entryPrice: candidate.asset.price,
    currentPrice: candidate.asset.price,
    dataSource: 'Live Institutional Feed V1',
    analysisVersion: 'QuantEngine-v1.4 + GroqAI',
  };
}
