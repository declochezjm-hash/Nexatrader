import { DEFAULT_GEMINI_SETTINGS_ID } from './geminiModels.js';
import { DEFAULT_WGF_PROGRAM_ID, limitsForProgram } from './wgfPrograms.js';
import { getElectronEnvironmentHint, waitForElectronBridge } from './electronBridge.js';

const DEFAULT_SETTINGS = {
  id: 1,
  ai_provider: DEFAULT_GEMINI_SETTINGS_ID,
  api_key: '',
  is_quick_setup: 0,
  first_launch_completed: 0,
  default_risk_percent: 1,
  enabled_indicators: 'wicks,propguard,ai',
  auto_pilot: 0,
  paper_trading: 1,
  wgf_enforcement_mode: null,
  chart_colors: null,
};

export function getDb() {
  if (typeof window !== 'undefined' && window.nexaTrader?.db) {
    return window.nexaTrader.db;
  }
  return null;
}

/** @returns {Promise<{ ready: boolean, message: string | null }>} */
export async function probeWritableDb(timeoutMs = 12_000) {
  const bridgeReady = await waitForElectronBridge(timeoutMs);
  if (!bridgeReady) {
    return {
      ready: false,
      message:
        getElectronEnvironmentHint() ??
        'Ouvrez la fenêtre « NexaTrader — Desktop » (npm run dev), pas l’aperçu navigateur.',
    };
  }
  const db = getDb();
  if (!db?.run) {
    return {
      ready: false,
      message:
        'Pont SQLite introuvable. Dans NexaTrader — Desktop, appuyez sur Ctrl+R pour recharger.',
    };
  }
  if (db.status) {
    const status = await db.status();
    if (status?.ok === false || status?.data?.ready === false) {
      const detail = status?.data?.error ?? status?.error ?? 'initialisation échouée';
      return { ready: false, message: `SQLite : ${detail}` };
    }
  }
  if (db.ensureSchema) {
    const schema = await db.ensureSchema();
    if (schema?.ok === false) {
      const detail = schema?.error ?? 'migration échouée';
      return { ready: false, message: `SQLite : ${detail}` };
    }
    const data = schema?.data ?? schema;
    if (data?.hasOnboardingProfile === false) {
      return {
        ready: false,
        message:
          'Migration SQLite incomplète (colonne onboarding_profile). Fermez la fenêtre NexaTrader — Desktop, arrêtez npm run dev (Ctrl+C), puis relancez npm run dev.',
      };
    }
  }
  return { ready: true, message: null };
}

/** @returns {Promise<NonNullable<ReturnType<typeof getDb>>>} */
export async function assertWritableDb(timeoutMs = 15_000) {
  const probe = await probeWritableDb(timeoutMs);
  if (!probe.ready) {
    throw new Error(probe.message ?? 'SQLite indisponible.');
  }
  const db = getDb();
  if (!db) {
    throw new Error(
      'SQLite indisponible. Ouvrez la fenêtre « NexaTrader — Desktop » (npm run dev), pas l’aperçu navigateur.',
    );
  }
  return db;
}

export async function fetchAppSettings() {
  const db = getDb();
  if (!db) {
    return { ...DEFAULT_SETTINGS, _offline: true };
  }

  if (db.status) {
    const status = await db.status();
    if (status?.ok === false || status?.data?.ready === false) {
      return { ...DEFAULT_SETTINGS, _offline: true, _dbError: status?.data?.error ?? status?.error };
    }
  }

  const row = await db.get('SELECT * FROM app_settings WHERE id = 1');
  return row ?? { ...DEFAULT_SETTINGS };
}

export async function fetchActiveChallenge() {
  const db = getDb();
  if (!db) {
    return null;
  }
  return db.get(
    `SELECT * FROM local_challenge
     WHERE status IN ('active', 'paused', 'passed')
     ORDER BY id DESC
     LIMIT 1`,
  );
}

export async function fetchRecentTrades(limit = 50) {
  const db = getDb();
  if (!db) {
    return [];
  }
  return db.query(
    `SELECT id, symbol, type, lot_size, risk_percent, pnl, status, created_at
     FROM trades
     ORDER BY id DESC
     LIMIT ?`,
    [limit],
  );
}

export async function fetchAllTradesForExport() {
  const db = getDb();
  if (!db) return [];
  return db.query(
    `SELECT id, symbol, type, lot_size, risk_percent, pnl, status, created_at
     FROM trades
     ORDER BY id ASC`,
  );
}

/** @deprecated Utiliser limitsForProgram depuis wgfPrograms.js */
export const WGF_READY_DEFAULTS = limitsForProgram(DEFAULT_WGF_PROGRAM_ID);
