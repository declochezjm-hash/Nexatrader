import { useEffect, useMemo, useState } from 'react';
import {
  Brain,
  Check,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Home,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { DEFAULT_GEMINI_SETTINGS_ID } from '../lib/geminiModels.js';
import { DEFAULT_WGF_PROGRAM_ID, limitsForProgram } from '../lib/wgfPrograms.js';
import WgfProgramPanel from './WgfProgramPanel.jsx';
import {
  getElectronEnvironmentHint,
  isElectronBridgeAvailable,
  loginWithGoogleIpc,
  waitForElectronBridge,
} from '../lib/electronBridge.js';
import { probeWritableDb } from '../lib/db.js';
import {
  ONBOARDING_INDICATORS,
  ONBOARDING_PROFILES,
  getOnboardingProfile,
} from '../lib/onboardingProfiles.js';

const ICONS = {
  standard: FileSpreadsheet,
  ready: Shield,
  custom: Brain,
};

function accentBorder(accent, active) {
  if (!active) return 'border-slate-800 bg-slate-950/40 hover:border-slate-600';
  if (accent === 'sky') return 'border-sky-500 bg-sky-500/10 ring-1 ring-sky-500/35';
  if (accent === 'violet') return 'border-violet-500 bg-violet-500/10 ring-1 ring-violet-500/35';
  return 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/35';
}

function accentText(accent) {
  if (accent === 'sky') return 'text-sky-400';
  if (accent === 'violet') return 'text-violet-400';
  return 'text-emerald-400';
}

function AccompanimentPanel({ profile, step }) {
  const Icon = ICONS[profile.id] ?? Sparkles;
  return (
    <aside className="flex h-full min-h-0 flex-col rounded-2xl border border-slate-800 bg-slate-950/70 p-5">
      <p className="text-[11px] font-medium uppercase tracking-widest text-slate-500">
        Accompagnement
      </p>
      <div className="mt-2 flex items-start gap-2">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${accentText(profile.accent)}`} />
        <div>
          <h3 className="font-semibold text-slate-100">{profile.title}</h3>
          <p className="text-xs text-slate-400">{profile.forWho}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wide text-emerald-400/90">
            Inclus
          </p>
          <ul className="mt-1.5 space-y-1 text-[11px] text-slate-300">
            {profile.includes.map((line) => (
              <li key={line} className="flex gap-1.5">
                <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
                {line}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
            Pas dans ce profil
          </p>
          <ul className="mt-1.5 space-y-1 text-[11px] text-slate-500">
            {profile.excludes.map((line) => (
              <li key={line}>· {line}</li>
            ))}
          </ul>
        </div>
      </div>

      <p className="mt-4 text-[11px] font-medium uppercase tracking-wide text-slate-500">
        {step === 0 ? 'Parcours guidé' : 'Dès que vous lancez'}
      </p>
      <ol className="mt-2 min-h-0 flex-1 space-y-2 overflow-y-auto">
        {profile.firstSteps.map((item, i) => (
          <li
            key={item.title}
            className="rounded-lg border border-slate-800/80 bg-slate-900/50 px-3 py-2"
          >
            <p className="text-xs font-medium text-slate-100">
              <span className={`mr-1.5 tabular-nums ${accentText(profile.accent)}`}>
                {i + 1}.
              </span>
              {item.title}
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{item.detail}</p>
          </li>
        ))}
      </ol>
      <p className="mt-3 rounded-lg border border-slate-800 bg-slate-900/40 px-3 py-2 text-[11px] leading-relaxed text-slate-400">
        {profile.afterLaunch} Aide ensuite : bouton <strong className="text-slate-200">Hub WGF</strong>.
      </p>
    </aside>
  );
}

/**
 * Page d’accueil plein écran (premier lancement ou bouton Accueil).
 * @param {{ onComplete?: Function, onClose?: Function, dismissible?: boolean }} props
 */
export default function OnboardingWizard({
  onComplete,
  onClose,
  onApplyProfile,
  dismissible = false,
}) {
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState('standard');
  const [aiProvider, setAiProvider] = useState(DEFAULT_GEMINI_SETTINGS_ID);
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleConnected, setGoogleConnected] = useState(false);
  const [googleClientId, setGoogleClientId] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [electronReady, setElectronReady] = useState(isElectronBridgeAvailable());
  const [capital, setCapital] = useState('100000');
  const [wgfProgramId, setWgfProgramId] = useState(DEFAULT_WGF_PROGRAM_ID);
  const [riskPercent, setRiskPercent] = useState('1');
  const [indicators, setIndicators] = useState(['wicks', 'propguard', 'structure']);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [dbReady, setDbReady] = useState(null);
  const [dbHint, setDbHint] = useState('');

  const isStandard = profile === 'standard';
  const isCustom = profile === 'custom';
  const isReady = profile === 'ready';
  const showAiSetup = isReady || isCustom;
  const selected = getOnboardingProfile(profile);
  const progress = useMemo(() => ((step + 1) / 2) * 100, [step]);
  const canLaunch = Boolean(onComplete) && !dismissible;

  useEffect(() => {
    let cancelled = false;
    waitForElectronBridge().then((ready) => {
      if (!cancelled) setElectronReady(ready);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      const probe = await probeWritableDb(8_000);
      if (cancelled) return;
      setDbReady(probe.ready);
      setDbHint(probe.message ?? '');
    };
    void tick();
    const id = setInterval(() => void tick(), 4_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [electronReady]);

  useEffect(() => {
    if (!electronReady) return;
    let cancelled = false;
    (async () => {
      const db = window.nexaTrader?.db;
      if (!db?.get) return;
      const row = await db.get(
        'SELECT google_account_email, api_key, google_access_token, google_oauth_client_id FROM app_settings WHERE id = 1',
      );
      if (cancelled || !row) return;
      if (row.google_oauth_client_id) {
        setGoogleClientId(row.google_oauth_client_id);
      }
      if (row.google_account_email || row.google_access_token || row.api_key === 'google_oauth') {
        setGoogleConnected(true);
        setGoogleEmail(row.google_account_email ?? 'Compte Google');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [electronReady]);

  function selectProfile(id) {
    setProfile(id);
    setError('');
    if (id === 'standard') {
      setIndicators(['wicks', 'propguard', 'structure']);
      setRiskPercent('1');
    } else if (id === 'ready') {
      setIndicators(['wicks', 'propguard', 'ai']);
      setRiskPercent('1');
    }
  }

  function toggleIndicator(id) {
    setIndicators((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function persistGoogleClientId() {
    const db = window.nexaTrader?.db;
    if (!db?.run || !googleClientId.trim()) return;
    await db.run(`UPDATE app_settings SET google_oauth_client_id = ? WHERE id = 1`, [
      googleClientId.trim(),
    ]);
  }

  async function handleGoogleLogin() {
    setError('');
    try {
      const ready = electronReady || (await waitForElectronBridge(5000));
      setElectronReady(ready);
      if (!ready) {
        throw new Error(getElectronEnvironmentHint() ?? 'Connexion Google indisponible ici.');
      }
      if (googleClientId.trim()) {
        await persistGoogleClientId();
      }
      const res = await loginWithGoogleIpc();
      if (res?.ok === false) {
        throw new Error(res.error ?? 'Connexion Google échouée.');
      }
      setGoogleEmail(res.data?.email ?? 'Compte Google');
      setGoogleConnected(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion Google échouée.');
    }
  }

  function goToStep(next) {
    setError('');
    setStep(next);
  }

  async function applyProfileOnly() {
    if (!onApplyProfile) return;
    setError('');
    const probe = await probeWritableDb();
    if (!probe.ready) {
      setError(probe.message ?? 'SQLite indisponible.');
      return;
    }
    setSaving(true);
    try {
      await onApplyProfile(profile);
      onClose?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec de l’application du profil.');
    } finally {
      setSaving(false);
    }
  }

  async function finish() {
    if (!onComplete) {
      onClose?.();
      return;
    }
    setError('');
    const probe = await probeWritableDb();
    if (!probe.ready) {
      setError(probe.message ?? 'SQLite indisponible.');
      return;
    }
    const balance = Number(capital);
    const risk = Number(riskPercent);
    if (!Number.isFinite(balance) || balance <= 0) {
      setError('Indiquez un capital de simulation (USD) supérieur à 0.');
      return;
    }
    if (!Number.isFinite(risk) || risk <= 0 || risk > 5) {
      setError('Le risque par trade doit être entre 0,1 % et 5 %.');
      return;
    }

    setSaving(true);
    try {
      if (!isStandard && googleClientId.trim()) {
        await persistGoogleClientId();
      }
      const limits = limitsForProgram(wgfProgramId);
      const enabled = isStandard
        ? ['wicks', 'propguard', 'structure']
        : isReady
          ? ['wicks', 'propguard', 'ai']
          : indicators;

      await onComplete({
        onboardingProfileId: profile,
        isQuickSetup: isStandard || isReady,
        aiProvider: isStandard ? DEFAULT_GEMINI_SETTINGS_ID : aiProvider,
        apiKey: isStandard ? '' : googleConnected ? 'google_oauth' : geminiApiKey.trim(),
        initialBalance: balance,
        riskPercent: isStandard || isReady ? 1 : risk,
        enabledIndicators: enabled.join(','),
        wgfProgramId,
        profitTargetPercent: limits.profit_target_percent,
        maxDailyLossPercent: limits.max_daily_loss_percent,
        maxOverallLossPercent: limits.max_overall_loss_percent,
        paperTrading: true,
        autoPilot: false,
        marketProvider: isStandard ? 'offline' : 'twelve_data_demo',
        marketApiKey: '',
        guardianMode: isStandard,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec de l’enregistrement.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#070b10] text-slate-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.08),_transparent_50%),radial-gradient(ellipse_at_bottom_right,_rgba(14,165,233,0.07),_transparent_45%)]" />

      <header className="relative z-10 shrink-0 border-b border-slate-800/80 px-6 py-4 sm:px-10">
        <div className="mx-auto flex max-w-6xl items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-400">
              <Home className="h-3.5 w-3.5" />
              NexaTrader
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
              {step === 0 ? 'Bienvenue' : 'Votre espace de simulation'}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-400">
              {step === 0
                ? 'Choisissez un profil. L’accompagnement à droite explique exactement ce qui se passe ensuite.'
                : 'Capital et règles WGF restent locaux (SQLite). Rien n’est un compte We Get Funded réel.'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-slate-500 sm:inline">
              Étape {step + 1} / 2
            </span>
            {dismissible && (
              <button
                type="button"
                onClick={() => onClose?.()}
                className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:border-slate-500 hover:text-slate-200"
                title="Retour au workspace"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
        <div className="mx-auto mt-4 h-1 max-w-6xl overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      {dbReady === false && (
        <div className="relative z-10 shrink-0 border-b border-amber-500/30 bg-amber-500/10 px-6 py-2.5 text-sm text-amber-100 sm:px-10">
          <div className="mx-auto max-w-6xl">
            <p className="font-medium">Enregistrement local impossible</p>
            <p className="text-xs text-amber-200/90">
              {dbHint ||
                'Ouvrez la fenêtre « NexaTrader — Desktop » (npm run dev), pas un onglet navigateur.'}
            </p>
          </div>
        </div>
      )}

      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-5 overflow-hidden px-6 py-5 sm:px-10 lg:flex-row">
        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto pr-1">
          {step === 0 && (
            <div className="space-y-3">
              {ONBOARDING_PROFILES.map((p) => {
                const Icon = ICONS[p.id];
                const active = profile === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectProfile(p.id)}
                    className={`flex w-full gap-4 rounded-2xl border p-4 text-left transition ${accentBorder(p.accent, active)}`}
                  >
                    <Icon className={`mt-0.5 h-6 w-6 shrink-0 ${accentText(p.accent)}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-slate-50">{p.title}</h2>
                        {p.badge && (
                          <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-medium text-sky-200">
                            {p.badge}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-slate-400">{p.subtitle}</p>
                      <p className="mt-2 hidden text-xs text-slate-500 sm:block">{p.forWho}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <label className="block text-sm text-slate-300">
                Capital de simulation (USD)
                <input
                  type="number"
                  min="1000"
                  step="1000"
                  value={capital}
                  onChange={(e) => setCapital(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
                />
                <span className="mt-1 block text-[11px] text-slate-500">
                  Compte paper local — pas un vrai compte We Get Funded.
                </span>
              </label>

              <WgfProgramPanel
                programId={wgfProgramId}
                onProgramChange={setWgfProgramId}
                compact
              />

              {isCustom && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
                  <p className="mb-2 text-sm font-medium text-slate-300">Indicateurs</p>
                  <div className="flex flex-wrap gap-2">
                    {ONBOARDING_INDICATORS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleIndicator(opt.id)}
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          indicators.includes(opt.id)
                            ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/50'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <label className="mt-3 block text-sm text-slate-400">
                    Risque par trade (%)
                    <input
                      type="number"
                      min="0.1"
                      max="5"
                      step="0.1"
                      value={riskPercent}
                      onChange={(e) => setRiskPercent(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
                    />
                  </label>
                </div>
              )}

              {showAiSetup && (
                <div className="space-y-3 rounded-xl border border-violet-500/20 bg-violet-500/5 p-4">
                  <p className="flex items-center gap-2 text-sm font-medium text-violet-100">
                    <Sparkles className="h-4 w-4" />
                    IA (facultatif)
                  </p>
                  <p className="text-xs text-slate-400">
                    Vous pouvez lancer sans clé et la coller plus tard dans Paramètres.
                  </p>
                  <label className="block text-xs text-slate-400">
                    Fournisseur
                    <select
                      value={aiProvider}
                      onChange={(e) => setAiProvider(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                    >
                      <option value={DEFAULT_GEMINI_SETTINGS_ID}>Google Gemini Flash</option>
                      <option value="claude">Anthropic Claude</option>
                      <option value="openai">OpenAI</option>
                      <option value="ollama">Ollama (local)</option>
                    </select>
                  </label>
                  {aiProvider.startsWith('gemini') && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          window.nexaTrader?.app?.openExternal?.(
                            'https://aistudio.google.com/apikey',
                          )
                        }
                        className="w-full rounded-lg bg-violet-600 px-3 py-2 text-xs font-medium text-white hover:bg-violet-500"
                      >
                        Ouvrir Google AI Studio
                      </button>
                      <label className="block text-xs text-slate-400">
                        Clé API Gemini
                        <input
                          type="password"
                          value={geminiApiKey}
                          onChange={(e) => setGeminiApiKey(e.target.value)}
                          placeholder="AIza… (optionnel)"
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                          autoComplete="off"
                          spellCheck={false}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => void handleGoogleLogin()}
                        className="text-[11px] text-slate-400 underline hover:text-slate-200"
                      >
                        Ou connecter Google (OAuth)
                      </button>
                      {googleConnected && (
                        <p className="text-xs text-emerald-400">Connecté : {googleEmail}</p>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {error && (
            <p className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
              {error}
            </p>
          )}
        </div>

        <div className="hidden min-h-0 w-full max-w-md shrink-0 lg:flex lg:flex-col">
          <AccompanimentPanel profile={selected} step={step} />
        </div>
      </div>

      <div className="relative z-10 shrink-0 border-t border-slate-800 lg:hidden">
        <div className="max-h-40 overflow-y-auto px-6 py-3">
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
            Accompagnement — {selected.title}
          </p>
          <ol className="mt-1 space-y-1 text-[11px] text-slate-400">
            {selected.firstSteps.map((s, i) => (
              <li key={s.title}>
                {i + 1}. {s.title}
              </li>
            ))}
          </ol>
        </div>
      </div>

      <footer className="relative z-10 shrink-0 border-t border-slate-800 bg-slate-950/80 px-6 py-3 sm:px-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 0 || saving}
            onClick={() => goToStep(Math.max(0, step - 1))}
            className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-slate-400 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Retour
          </button>
          {step === 0 ? (
            <button
              type="button"
              onClick={() => goToStep(1)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-500"
            >
              Continuer avec {selected.title}
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : dismissible ? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {onApplyProfile ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void applyProfileOnly()}
                  className="rounded-lg border border-emerald-500/50 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-60"
                >
                  {saving ? 'Application…' : 'Appliquer ce profil'}
                </button>
              ) : null}
              <button
                type="button"
                disabled={saving}
                onClick={() => onClose?.()}
                className="rounded-lg bg-slate-800 px-4 py-2.5 text-sm text-slate-200 hover:bg-slate-700 disabled:opacity-60"
              >
                Fermer l’accueil
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={saving || !canLaunch}
              onClick={() => void finish()}
              className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              {saving
                ? 'Enregistrement…'
                : isStandard
                  ? 'Lancer en mode Standard'
                  : 'Lancer NexaTrader'}
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
