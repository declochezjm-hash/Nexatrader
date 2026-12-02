/** Colonnes ajoutées à app_settings (ordre = historique des versions). */
export const APP_SETTINGS_MIGRATION_COLUMNS = [
    { name: 'default_risk_percent', ddl: 'REAL NOT NULL DEFAULT 1.0' },
    { name: 'enabled_indicators', ddl: "TEXT NOT NULL DEFAULT 'wicks,propguard,ai'" },
    { name: 'auto_pilot', ddl: 'INTEGER NOT NULL DEFAULT 0' },
    { name: 'google_access_token', ddl: 'TEXT' },
    { name: 'google_refresh_token', ddl: 'TEXT' },
    { name: 'google_token_expires_at', ddl: 'TEXT' },
    { name: 'google_account_email', ddl: 'TEXT' },
    { name: 'google_oauth_client_id', ddl: 'TEXT' },
    { name: 'paper_trading', ddl: 'INTEGER NOT NULL DEFAULT 1' },
    { name: 'wgf_enforcement_mode', ddl: 'TEXT' },
    { name: 'market_provider', ddl: "TEXT NOT NULL DEFAULT 'simulated'" },
    { name: 'market_api_key', ddl: 'TEXT' },
    { name: 'guardian_mode', ddl: 'INTEGER NOT NULL DEFAULT 0' },
    { name: 'local_social_enabled', ddl: 'INTEGER NOT NULL DEFAULT 0' },
    { name: 'wgf_purchased_wizard_done', ddl: 'INTEGER NOT NULL DEFAULT 0' },
    { name: 'local_social_best_profit', ddl: 'REAL NOT NULL DEFAULT 0' },
    {
      name: 'onboarding_profile',
      ddl: "TEXT NOT NULL DEFAULT 'standard'",
    },
    { name: 'chart_colors', ddl: 'TEXT' },
];

const challengeColumns = [
    { name: 'anti_tilt_until', ddl: 'TEXT' },
    {
      name: 'wgf_program_id',
      ddl: "TEXT NOT NULL DEFAULT 'wgf_2step_phase1'",
    },
    { name: 'wgf_phase', ddl: 'INTEGER NOT NULL DEFAULT 1' },
    { name: 'last_daily_reset_gmt', ddl: 'TEXT' },
    { name: 'eod_trailing_floor', ddl: 'REAL' },
    { name: 'last_eod_process_gmt', ddl: 'TEXT' },
    { name: 'last_equity_snapshot', ddl: 'REAL' },
    { name: 'pass_reason', ddl: 'TEXT' },
    { name: 'one_day_pass', ddl: 'INTEGER NOT NULL DEFAULT 0' },
  ];
const tradeColumns = [{ name: 'plan_snapshot', ddl: 'TEXT' }];

/**
 * Migrations SQLite incrémentales (sans dépendance Electron).
 * @param {import('better-sqlite3').Database} database
 */
export function applySchemaMigrations(database) {
  for (const col of APP_SETTINGS_MIGRATION_COLUMNS) {
    const exists = database
      .prepare(`SELECT 1 FROM pragma_table_info('app_settings') WHERE name = ?`)
      .get(col.name);
    if (!exists) {
      database.exec(`ALTER TABLE app_settings ADD COLUMN ${col.name} ${col.ddl}`);
    }
  }
  for (const col of challengeColumns) {
    const exists = database
      .prepare(`SELECT 1 FROM pragma_table_info('local_challenge') WHERE name = ?`)
      .get(col.name);
    if (!exists) {
      database.exec(`ALTER TABLE local_challenge ADD COLUMN ${col.name} ${col.ddl}`);
    }
  }
  for (const col of tradeColumns) {
    const exists = database
      .prepare(`SELECT 1 FROM pragma_table_info('trades') WHERE name = ?`)
      .get(col.name);
    if (!exists) {
      database.exec(`ALTER TABLE trades ADD COLUMN ${col.name} ${col.ddl}`);
    }
  }

  database.exec(`
    CREATE TABLE IF NOT EXISTS wgf_audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      challenge_id INTEGER,
      event_type TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT,
      equity REAL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
  database.exec(
    `CREATE INDEX IF NOT EXISTS idx_wgf_audit_challenge ON wgf_audit_log(challenge_id, id DESC)`,
  );
}