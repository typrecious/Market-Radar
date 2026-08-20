import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { INITIAL_ASSETS } from './src/data/assets';
import { AdminSettings, MarketAsset, RadarState, SignalRecord, SystemStatus } from './src/types';
import { analyzeAssetQuantitatively } from './src/utils/quantEngine';
import { buildSignalRecord, evaluateCandidateWithAI } from './src/utils/aiReasoning';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Memory Stores
  let assetsList: MarketAsset[] = JSON.parse(JSON.stringify(INITIAL_ASSETS));
  let signalsStore: SignalRecord[] = [];
  
  let currentRadarState: RadarState = 'IDLE';
  let activeScanAssetId: string | null = null;
  let activeScanStep: string = 'IDLE';

  let adminSettings: AdminSettings = {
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
  };

  // SSE Clients for live updates
  const sseClients: Response[] = [];

  function broadcastSSE(event: string, data: any) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    sseClients.forEach((client) => {
      try {
        client.write(payload);
      } catch (e) {
        // Connection handled on close
      }
    });
  }

  // Periodic Market Price Live Simulator (updates prices every 2 seconds)
  setInterval(() => {
    assetsList = assetsList.map((asset) => {
      const deltaPercent = (Math.random() - 0.495) * 0.002;
      const newPrice = Math.max(0.0001, asset.price * (1 + deltaPercent));
      const formattedPrice =
        asset.category === 'CRYPTO' || asset.category === 'INDICES' || asset.price > 100
          ? Math.round(newPrice * 100) / 100
          : Math.round(newPrice * 10000) / 10000;

      return {
        ...asset,
        price: formattedPrice,
        high24h: Math.max(asset.high24h, formattedPrice),
        low24h: Math.min(asset.low24h, formattedPrice),
      };
    });

    // Check for expired signals
    const now = Date.now();
    let updatedAny = false;
    signalsStore = signalsStore.map((sig) => {
      if (sig.status === 'ACTIVE' && now >= sig.expiresAt) {
        updatedAny = true;
        return { ...sig, status: 'EXPIRED' };
      }
      return sig;
    });

    broadcastSSE('MARKET_TICK', {
      timestamp: now,
      assets: assetsList,
    });

    if (updatedAny) {
      broadcastSSE('SIGNALS_UPDATED', signalsStore);
    }
  }, 2000);

  // Auto-Search Background Worker
  let autoSearchTimer: NodeJS.Timeout | null = null;
  function updateAutoSearchWorker() {
    if (autoSearchTimer) {
      clearInterval(autoSearchTimer);
      autoSearchTimer = null;
    }

    if (adminSettings.autoSearchEnabled && !adminSettings.maintenanceMode) {
      autoSearchTimer = setInterval(async () => {
        if (currentRadarState !== 'IDLE') return; // Don't interrupt manual scans
        
        console.log('[AutoSearch] Running background market scan...');
        try {
          await runRadarScanProcess();
        } catch (err) {
          console.error('[AutoSearch] Error during auto scan:', err);
        }
      }, adminSettings.scanIntervalSeconds * 1000);
    }
  }

  // Core Radar Scan Routine
  async function runRadarScanProcess(targetAssetId?: string): Promise<SignalRecord | null> {
    currentRadarState = 'STARTING';
    broadcastSSE('RADAR_STATE', { state: currentRadarState, step: 'Connecting live feed...' });
    await new Promise((r) => setTimeout(r, 600));

    currentRadarState = 'SCANNING';
    broadcastSSE('RADAR_STATE', { state: currentRadarState, step: 'Trend & Momentum Analysis...' });
    await new Promise((r) => setTimeout(r, 800));

    currentRadarState = 'ANALYZING';
    broadcastSSE('RADAR_STATE', { state: currentRadarState, step: 'Market Structure & Volatility...' });
    await new Promise((r) => setTimeout(r, 800));

    currentRadarState = 'QUALIFYING';
    broadcastSSE('RADAR_STATE', { state: currentRadarState, step: 'Multi-Timeframe & AI Reasoning...' });

    // Pick assets to analyze
    let candidateAssets = assetsList;
    if (targetAssetId && targetAssetId !== 'all') {
      candidateAssets = assetsList.filter((a) => a.id === targetAssetId);
    }

    // Rank candidate setups by quantitative score
    const evaluatedCandidates = candidateAssets
      .map((asset) => analyzeAssetQuantitatively(asset, adminSettings.minSignalThreshold))
      .sort((a, b) => b.totalScore - a.totalScore);

    const topCandidate = evaluatedCandidates[0];

    if (!topCandidate || !topCandidate.qualifies || topCandidate.direction === 'NO_SIGNAL') {
      await new Promise((r) => setTimeout(r, 600));
      currentRadarState = 'NO_SIGNAL';
      broadcastSSE('RADAR_STATE', {
        state: currentRadarState,
        step: 'No qualifying trend found. Quality threshold not met.',
        rejectionReason: topCandidate?.rejectionReason || 'Market conditions conflicting or ranging.',
      });

      // Save NO_SIGNAL record for audit history
      const noSigRecord = buildSignalRecord(
        topCandidate || analyzeAssetQuantitatively(assetsList[0], adminSettings.minSignalThreshold),
        {
          direction: 'NO_SIGNAL',
          confidenceScore: topCandidate ? topCandidate.totalScore : 45,
          aiReasoning: topCandidate?.rejectionReason || 'Market trend insufficient.',
          keyConfirmationFactors: ['Conflicting structure', 'Below min quality threshold'],
          status: 'NO_SIGNAL',
        },
        adminSettings.signalValidityMinutes
      );
      signalsStore.unshift(noSigRecord);
      broadcastSSE('SIGNALS_UPDATED', signalsStore);

      setTimeout(() => {
        currentRadarState = 'IDLE';
        broadcastSSE('RADAR_STATE', { state: currentRadarState, step: 'Idle' });
      }, 4000);

      return noSigRecord;
    }

    // AI Evaluation on top candidate
    const aiResult = await evaluateCandidateWithAI(
      topCandidate,
      adminSettings.signalValidityMinutes
    );

    const signalRecord = buildSignalRecord(
      topCandidate,
      aiResult,
      adminSettings.signalValidityMinutes
    );

    if (signalRecord.direction !== 'NO_SIGNAL') {
      currentRadarState = 'SIGNAL_FOUND';
      broadcastSSE('RADAR_STATE', {
        state: currentRadarState,
        step: 'STRONG SIGNAL LOCKED!',
        signal: signalRecord,
      });

      signalsStore.unshift(signalRecord);
      broadcastSSE('SIGNALS_UPDATED', signalsStore);

      setTimeout(() => {
        currentRadarState = 'ACTIVE_30_MIN';
        broadcastSSE('RADAR_STATE', { state: currentRadarState, step: 'Signal Active' });
      }, 2500);

      return signalRecord;
    } else {
      currentRadarState = 'NO_SIGNAL';
      broadcastSSE('RADAR_STATE', {
        state: currentRadarState,
        step: 'AI determined setup lacks sufficient confirmation.',
      });

      signalsStore.unshift(signalRecord);
      broadcastSSE('SIGNALS_UPDATED', signalsStore);

      setTimeout(() => {
        currentRadarState = 'IDLE';
        broadcastSSE('RADAR_STATE', { state: currentRadarState, step: 'Idle' });
      }, 4000);

      return signalRecord;
    }
  }

  // ---------------- API ENDPOINTS ----------------

  // Real-time SSE Stream
  app.get('/api/radar/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    sseClients.push(res);

    // Initial payload
    res.write(`event: INITIAL_STATE\ndata: ${JSON.stringify({
      state: currentRadarState,
      assets: assetsList,
      signals: signalsStore,
      settings: adminSettings,
    })}\n\n`);

    req.on('close', () => {
      const idx = sseClients.indexOf(res);
      if (idx !== -1) sseClients.splice(idx, 1);
    });
  });

  // Radar Start
  app.post('/api/radar/start', async (req: Request, res: Response) => {
    if (adminSettings.maintenanceMode) {
      return res.status(503).json({ error: 'System is currently under maintenance mode.' });
    }
    if (currentRadarState !== 'IDLE' && currentRadarState !== 'ACTIVE_30_MIN' && currentRadarState !== 'NO_SIGNAL') {
      return res.status(400).json({ error: 'Radar is already active scanning.' });
    }

    const { assetId } = req.body || {};
    activeScanAssetId = assetId || 'all';

    // Execute scan asynchronously and return response
    runRadarScanProcess(activeScanAssetId).catch((e) =>
      console.error('Scan process error:', e)
    );

    res.json({ message: 'Radar scanning initiated.', assetId: activeScanAssetId });
  });

  // Radar Stop
  app.post('/api/radar/stop', (req: Request, res: Response) => {
    currentRadarState = 'IDLE';
    broadcastSSE('RADAR_STATE', { state: 'IDLE', step: 'Scan manually stopped.' });
    res.json({ message: 'Radar scan stopped.' });
  });

  // Radar Status
  app.get('/api/radar/status', (req: Request, res: Response) => {
    res.json({
      state: currentRadarState,
      activeScanAssetId,
      autoSearchEnabled: adminSettings.autoSearchEnabled,
      activeSignalsCount: signalsStore.filter((s) => s.status === 'ACTIVE').length,
    });
  });

  // Trigger Signal Generation
  app.post('/api/signal/generate', async (req: Request, res: Response) => {
    const { assetId } = req.body || {};
    try {
      const signal = await runRadarScanProcess(assetId);
      res.json({ signal });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to generate signal.' });
    }
  });

  // Get Signals List
  app.get('/api/signals', (req: Request, res: Response) => {
    const { status, direction, assetId } = req.query;
    let filtered = [...signalsStore];

    if (status) filtered = filtered.filter((s) => s.status === status);
    if (direction) filtered = filtered.filter((s) => s.direction === direction);
    if (assetId) filtered = filtered.filter((s) => s.assetId === assetId);

    res.json({ signals: filtered });
  });

  // Get Specific Signal
  app.get('/api/signals/:id', (req: Request, res: Response) => {
    const signal = signalsStore.find((s) => s.id === req.params.id);
    if (!signal) return res.status(404).json({ error: 'Signal not found.' });
    res.json({ signal });
  });

  // Invalidate Signal
  app.post('/api/signals/:id/invalidate', (req: Request, res: Response) => {
    const idx = signalsStore.findIndex((s) => s.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Signal not found.' });

    signalsStore[idx] = {
      ...signalsStore[idx],
      status: 'INVALIDATED',
      invalidatedReason: req.body?.reason || 'Manually invalidated due to market structure shift.',
    };

    broadcastSSE('SIGNALS_UPDATED', signalsStore);
    res.json({ signal: signalsStore[idx] });
  });

  // Get Assets List
  app.get('/api/assets', (req: Request, res: Response) => {
    res.json({ assets: assetsList });
  });

  // Market System Status
  app.get('/api/market/status', (req: Request, res: Response) => {
    const activeCount = signalsStore.filter((s) => s.status === 'ACTIVE').length;
    const status: SystemStatus = {
      marketData: 'ONLINE',
      signalEngine: currentRadarState === 'IDLE' ? 'ONLINE' : 'BUSY',
      groqAI: 'ONLINE',
      database: 'ONLINE',
      webSocket: 'ONLINE',
      lastScanTimestamp: Date.now(),
      activeSignalCount: activeCount,
    };
    res.json(status);
  });

  // Toggle Auto Search Mode
  app.post('/api/settings/auto-search', (req: Request, res: Response) => {
    const { enabled } = req.body;
    adminSettings.autoSearchEnabled = Boolean(enabled);
    updateAutoSearchWorker();
    broadcastSSE('SETTINGS_UPDATED', adminSettings);
    res.json({ autoSearchEnabled: adminSettings.autoSearchEnabled });
  });

  // Get Admin Settings
  app.get('/api/settings', (req: Request, res: Response) => {
    res.json({ settings: adminSettings });
  });

  // Update Admin Settings
  app.post('/api/settings', (req: Request, res: Response) => {
    adminSettings = {
      ...adminSettings,
      ...req.body,
    };
    updateAutoSearchWorker();
    broadcastSSE('SETTINGS_UPDATED', adminSettings);
    res.json({ settings: adminSettings });
  });

  // ---------------- VITE MIDDLEWARE / STATIC SERVING ----------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Live Binary Market Radar Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
