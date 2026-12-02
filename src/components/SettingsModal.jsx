import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Circle, X } from 'lucide-react';
import { useTrading } from '../context/TradingContext.jsx';
import { PARAMETRES_A_COMPLETER, TUTORIAL_STORAGE_KEY } from '../lib/tutorialContent.js';
import { setSkipPreTradeChecklist } from '../lib/preTradeChecklist.js';
import { testGeminiConnection } from '../engine/aiService.js';
import GoogleSignInButton from './GoogleSignInButton.jsx';
import { loginWithGoogleIpc, waitForElectronBridge, getElectronEnvironmentHint } from '../lib/electronBridge.js';
import { testMarketConnectionFromMain } from '../lib/marketDataClient.js';
import { DEFAULT_GEMINI_SETTINGS_ID, normalizeGeminiSettingsId } from '../lib/geminiModels.js';
import { WGF_READY_DEFAULTS } from '../lib/db.js';
import { DEFAULT_WGF_PROGRAM_ID, limitsForProgram } from '../lib/wgfPrograms.js';
import { ONE_DAY_PASS_PROGRAM_ID } from '../lib/wgfOneDayPass.js';
import {
  resolveWgfEnforcementMode,
  WGF_ENFORCEMENT_OPTIONS,
} from '../lib/wgfEnforcement.js';
import WgfProgramPanel from './WgfProgramPanel.jsx';
import {
  isDemoMarketProvider,
  isLiveMarketProvider,
  isOfflineMarketProvider,
  normalizeMarketProvider,
} from '../lib/marketFeedMode.js';
import {
  getOnboardingProfile,
  resolveWorkspaceProfileId,
} from '../lib/onboardingProfiles.js';
import {
  CHART_COLOR_PRESETS,
  DEFAULT_CHART_COLORS,
  POSITION_COLOR_PRESETS,
  chartColorsFromSettings,
  serializeChartColors,
} from '../lib/chartAppearance.js';

const MARKET_PROVIDERS = [
  {
    id: 'offline',
    label: 'Manuel — import CSV, TXT ou JSON (sans live, sans IA marché)',
  },
  {
    id: 'twelve_data_demo',
    label: 'Twelve Data — démo (sans clé, flux réaliste XAU / NAS)',
  },
  { id: 'twelve_data', label: 'Twelve Data — live (clé API gratuite)' },
  { id: 'finnhub', label: 'Finnhub — live (clé API gratuite)' },
];

const SETTINGS_TABS = [
  { id: 'guide', label: 'Guide' },
  { id: 'wgf', label: 'WGF' },
  { id: 'market', label: 'Marché' },
  { id: 'chart', label: 'Graphique' },
  { id: 'ia', label: 'IA' },
  { id: 'account', label: 'Compte' },
];

const AI_PROVIDERS = [
  { id: DEFAULT_GEMINI_SETTINGS_ID, label: 'Google Gemini 2.5 Flash (recommandé)' },
  { id: 'gemini-flash-latest', label: 'Google Gemini Flash (latest)' },
  { id: 'gemini-2.0-flash', label: 'Google Gemini 2.0 Flash' },
  { id: 'claude', label: 'Claude' },
  { id: 'openai', label: 'OpenAI' },
  { id: 'ollama', label: 'Ollama' },
];

export default function SettingsModal() {
  const {
    settingsOpen,
    setSettingsOpen,
    setTutorialOpen,
    setHomeOpen,
    requestChartImport,
    settings,
    challenge,
    updateSettings,
    updateChallengeSettings,
    applyWgfProgram,
    setOneDayPass,
    resetChallenge,
    setShowWgfPurchasedWizard,
    reloadApp,
  } = useTrading();
  const [aiProvider, setAiProvider] = useState(DEFAULT_GEMINI_SETTINGS_ID);
  const [riskPercent, setRiskPercent] = useState('1');
  const [autoPilot, setAutoPilot] = useState(false);
  const [paperTrading, setPaperTrading] = useState(true);
  const [localSocialEnabled, setLocalSocialEnabled] = useState(false);
  const [wgfEnforcementMode, setWgfEnforcementMode] = useState('conservative');
  const [saving, setSaving] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleClientId, setGoogleClientId] = useState('');
  const [testingAi, setTestingAi] = useState(false);
  const [aiTestMessage, setAiTestMessage] = useState('');
  const [aiTestOk, setAiTestOk] = useState(null);
  const [challengeCapital, setChallengeCapital] = useState('100000');
  const [profitTarget, setProfitTarget] = useState('8');
  const [maxDaily, setMaxDaily] = useState('5');
  const [maxOverall, setMaxOverall] = useState('10');
  const [challengeMsg, setChallengeMsg] = useState('');
  const [challengeBusy, setChallengeBusy] = useState(false);
  const [oneDayPassBusy, setOneDayPassBusy] = useState(false);
  const [wgfProgramId, setWgfProgramId] = useState(DEFAULT_WGF_PROGRAM_ID);
  const [advancedLimits, setAdvancedLimits] = useState(false);
  const [marketProvider, setMarketProvider] = useState('twelve_data_demo');
  const [marketApiKey, setMarketApiKey] = useState('');
  const [testingMarket, setTestingMarket] = useState(false);
  const [marketTestMessage, setMarketTestMessage] = useState('');
  const [marketTestOk, setMarketTestOk] = useState(null);
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [showOAuthAdvanced, setShowOAuthAdvanced] = useState(false);
  const [oauthPreconfigured, setOauthPreconfigured] = useState(false);
  const [geminiEnvKey, setGeminiEnvKey] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [saveOk, setSaveOk] = useState(null);
  const [settingsTab, setSettingsTab] = useState('guide');
  const [chartColors, setChartColors] = useState({ ...DEFAULT_CHART_COLORS });
  const [linkWicksToBody, setLinkWicksToBody] = useState(true);

  const settingsHydratedRef = useRef(false);
  const challengeHydratedRef = useRef(false);

  useEffect(() => {
    if (!settingsOpen) {
      settingsHydratedRef.current = false;
      challengeHydratedRef.current = false;
      setSettingsTab('guide');
      return;
    }
    if (!settings || settingsHydratedRef.current) return;
    settingsHydratedRef.current = true;

    setAiProvider(normalizeGeminiSettingsId(settings.ai_provider));
    setRiskPercent(String(settings.default_risk_percent ?? 1));
    setAutoPilot(Number(settings.auto_pilot) === 1);
    setPaperTrading(settings.paper_trading == null || Number(settings.paper_trading) === 1);
    setLocalSocialEnabled(Number(settings.local_social_enabled) === 1);
    setWgfEnforcementMode(resolveWgfEnforcementMode(settings));
    setGoogleEmail(settings.google_account_email ?? '');
    setGoogleClientId(settings.google_oauth_client_id ?? '');
    setMarketProvider(normalizeMarketProvider(settings.market_provider));
    setMarketApiKey(settings.market_api_key ?? '');
    const storedKey = settings.api_key;
    setGeminiApiKey(storedKey && storedKey !== 'google_oauth' ? storedKey : '');
    setShowOAuthAdvanced(Boolean(settings.google_oauth_client_id?.trim()));
    const colors = chartColorsFromSettings(settings);
    setChartColors(colors);
    setLinkWicksToBody(colors.wickUp === colors.up && colors.wickDown === colors.down);
  }, [settingsOpen, settings]);

  useEffect(() => {
    if (!settingsOpen || !challenge || challengeHydratedRef.current) return;
    challengeHydratedRef.current = true;
    setChallengeCapital(String(challenge.initial_balance ?? 100000));
    setProfitTarget(String(challenge.profit_target_percent ?? WGF_READY_DEFAULTS.profit_target_percent));
    setMaxDaily(String(challenge.max_daily_loss_percent ?? WGF_READY_DEFAULTS.max_daily_loss_percent));
    setMaxOverall(
      String(challenge.max_overall_loss_percent ?? WGF_READY_DEFAULTS.max_overall_loss_percent),
    );
    setWgfProgramId(challenge.wgf_program_id ?? DEFAULT_WGF_PROGRAM_ID);
    setChallengeMsg('');
  }, [settingsOpen, challenge]);

  const oneDayPassEligible =
    (challenge?.wgf_program_id ?? wgfProgramId) === ONE_DAY_PASS_PROGRAM_ID;
  const oneDayPassActive = oneDayPassEligible && Number(challenge?.one_day_pass) === 1;

  async function handleOneDayPassToggle(checked) {
    setOneDayPassBusy(true);
    setChallengeMsg('');
    try {
      await setOneDayPass(checked);
      setChallengeMsg(
        checked
          ? 'One Day Pass activé : 1 jour minimum, consistency désactivée.'
          : 'One Day Pass désactivé : règles 1 Step standard.',
      );
    } catch (err) {
      setChallengeMsg(err instanceof Error ? err.message : 'Échec One Day Pass.');
    } finally {
      setOneDayPassBusy(false);
    }
  }

  function syncLimitsFromProgram(programId) {
    const lim = limitsForProgram(programId);
    setProfitTarget(String(lim.profit_target_percent));
    setMaxDaily(String(lim.max_daily_loss_percent));
    setMaxOverall(String(lim.max_overall_loss_percent));
  }

  function handleWgfProgramChange(programId) {
    setWgfProgramId(programId);
    syncLimitsFromProgram(programId);
  }

  useEffect(() => {
    if (!settingsOpen) return;
    let cancelled = false;
    (async () => {
      const res = await window.nexaTrader?.auth?.isGoogleOAuthConfigured?.();
      const envRes = await window.nexaTrader?.ai?.geminiEnvStatus?.();
      if (!cancelled) {
        setOauthPreconfigured(res?.data?.configured === true);
        setGeminiEnvKey(envRes?.data?.hasEnvKey === true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [settingsOpen]);

  const googleConnected =
    Boolean(settings?.google_access_token) || settings?.api_key === 'google_oauth';

  const geminiKeyStored =
    Boolean(settings?.api_key && settings.api_key !== 'google_oauth') ||
    Boolean(geminiApiKey.trim());

  const parametresCtx = useMemo(
    () => ({
      challenge,
      marketOk:
        isOfflineMarketProvider(marketProvider) ||
        isDemoMarketProvider(marketProvider) ||
        (isLiveMarketProvider(marketProvider) &&
          Boolean(marketApiKey.trim() || settings?.market_api_key?.trim())),
      geminiOk: googleConnected || geminiKeyStored || geminiEnvKey,
      riskOk: Number(riskPercent) >= 0.1 && Number(riskPercent) <= 5,
    }),
    [
      challenge,
      marketProvider,
      marketApiKey,
      settings?.market_api_key,
      googleConnected,
      geminiKeyStored,
      geminiEnvKey,
      riskPercent,
    ],
  );

  if (!settingsOpen) return null;

  const workspaceProfile = getOnboardingProfile(resolveWorkspaceProfileId(settings));
  const marketOffline = isOfflineMarketProvider(marketProvider);

  function openTutorialFromSettings() {
    setSettingsOpen(false);
    setTutorialOpen(true);
  }

  function reenablePreTradeChecklist() {
    setSkipPreTradeChecklist(false);
    setSaveOk(true);
    setSaveMsg('Checklist pré-ordre réactivée (affichée avant chaque ordre).');
  }

  function resetTutorialAutoShow() {
    try {
      localStorage.removeItem(TUTORIAL_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setSaveOk(true);
    setSaveMsg('Le tutoriel s’ouvrira automatiquement au prochain lancement de l’app.');
  }

  function openGoogleAiStudio() {
    window.nexaTrader?.app?.openExternal?.('https://aistudio.google.com/apikey');
  }

  function buildSettingsPayload() {
    const keyTrim = geminiApiKey.trim();
    const apiKey = googleConnected
      ? 'google_oauth'
      : keyTrim || (settings?.api_key !== 'google_oauth' ? settings?.api_key ?? '' : '');

    return {
      aiProvider: normalizeGeminiSettingsId(aiProvider),
      apiKey,
      riskPercent: Number(riskPercent),
      autoPilot,
      googleOAuthClientId: googleClientId.trim(),
      paperTrading,
      wgfEnforcementMode,
      marketProvider,
      marketApiKey: marketApiKey.trim() || settings?.market_api_key || '',
      localSocialEnabled,
      chartColors: serializeChartColors(chartColors),
    };
  }

  async function persistGoogleClientIdIfNeeded() {
    const trimmed = googleClientId.trim();
    if (!trimmed || trimmed.includes('VOTRE_CLIENT_ID')) return;
    await updateSettings({ ...buildSettingsPayload(), googleOAuthClientId: trimmed });
  }

  async function handleGoogleLogin() {
    setGoogleLoading(true);
    setAiTestMessage('');
    try {
      const ready = await waitForElectronBridge(5000);
      if (!ready) {
        throw new Error(getElectronEnvironmentHint() ?? 'Connexion Google indisponible.');
      }
      if (googleClientId.trim()) {
        await persistGoogleClientIdIfNeeded();
      }
      const res = await loginWithGoogleIpc();
      if (res?.ok === false) {
        throw new Error(res.error ?? 'Connexion Google échouée.');
      }
      setGoogleEmail(res.data?.email ?? 'Compte Google');
      await reloadApp();
    } catch (error) {
      setAiTestOk(false);
      const base = error instanceof Error ? error.message : 'Connexion Google échouée.';
      setAiTestMessage(
        `${base} — Utilisez plutôt une clé API : bouton « Ouvrir Google AI Studio », connectez-vous avec votre e-mail Google, copiez la clé et collez-la ci-dessous.`,
      );
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleTestAiKey() {
    setTestingAi(true);
    setAiTestMessage('');
    setAiTestOk(null);
    try {
      const key = geminiApiKey.trim();
      if (!googleConnected && !key && !geminiEnvKey) {
        setAiTestOk(false);
        setAiTestMessage(
          'Étape manquante : ouvrez Google AI Studio, connectez-vous avec votre e-mail Google, créez une clé API gratuite, puis collez-la dans le champ ci-dessus.',
        );
        return;
      }
      const testSettings = {
        ...settings,
        api_key: googleConnected ? 'google_oauth' : key,
        google_access_token: settings?.google_access_token,
        ai_provider: normalizeGeminiSettingsId(aiProvider),
      };
      const result = await testGeminiConnection(testSettings);
      setAiTestMessage(
        result.ok
          ? `${result.message} Cliquez Enregistrer pour mémoriser la clé.`
          : result.message,
      );
      setAiTestOk(result.ok);
    } finally {
      setTestingAi(false);
    }
  }

  async function handleSaveGeminiKeyOnly() {
    const key = geminiApiKey.trim();
    if (!key && !googleConnected && !geminiEnvKey && !settings?.api_key) {
      setSaveOk(false);
      setSaveMsg('Collez d’abord votre clé API Gemini.');
      return;
    }
    setSaving(true);
    setSaveMsg('');
    try {
      await updateSettings(buildSettingsPayload());
      setSaveOk(true);
      setSaveMsg('Paramètres enregistrés dans SQLite.');
    } catch (err) {
      setSaveOk(false);
      setSaveMsg(err instanceof Error ? err.message : 'Échec enregistrement.');
    } finally {
      setSaving(false);
    }
  }

  async function handleApplyWgfProgram() {
    setChallengeBusy(true);
    setChallengeMsg('');
    try {
      await applyWgfProgram(wgfProgramId);
      setChallengeMsg(`Programme « ${wgfProgramId} » appliqué au challenge actif.`);
    } catch (err) {
      setChallengeMsg(err instanceof Error ? err.message : 'Échec application programme.');
    } finally {
      setChallengeBusy(false);
    }
  }

  async function handleSaveChallengeLimits(e) {
    e.preventDefault();
    setChallengeBusy(true);
    setChallengeMsg('');
    try {
      await updateChallengeSettings({
        profitTargetPercent: Number(profitTarget),
        maxDailyLossPercent: Number(maxDaily),
        maxOverallLossPercent: Number(maxOverall),
      });
      setChallengeMsg('Limites WGF enregistrées sur le challenge actif.');
    } catch (err) {
      setChallengeMsg(err instanceof Error ? err.message : 'Échec enregistrement challenge.');
    } finally {
      setChallengeBusy(false);
    }
  }

  async function handleResetChallenge() {
    if (
      !window.confirm(
        'Créer un nouveau challenge ? Les trades restent dans le journal ; l’équité repart du capital saisi.',
      )
    ) {
      return;
    }
    setChallengeBusy(true);
    setChallengeMsg('');
    try {
      await resetChallenge({
        initialBalance: Number(challengeCapital),
        programId: wgfProgramId,
        profitTargetPercent: Number(profitTarget),
        maxDailyLossPercent: Number(maxDaily),
        maxOverallLossPercent: Number(maxOverall),
      });
      setChallengeMsg('Nouveau challenge actif.');
    } catch (err) {
      setChallengeMsg(err instanceof Error ? err.message : 'Échec reset challenge.');
    } finally {
      setChallengeBusy(false);
    }
  }

  async function handleTestMarket() {
    setTestingMarket(true);
    setMarketTestMessage('');
    setMarketTestOk(null);
    try {
      if (isOfflineMarketProvider(marketProvider)) {
        setMarketTestOk(true);
        setMarketTestMessage(
          'Mode manuel : aucun flux réseau. Importez un CSV, TXT ou JSON sur le graphique.',
        );
        return;
      }
      if (isDemoMarketProvider(marketProvider)) {
        setMarketTestOk(true);
        setMarketTestMessage(
          'Mode démo Twelve Data actif — ticks, spread et sessions simulés. Aucune clé requise.',
        );
        return;
      }
      const ready = await waitForElectronBridge(3000);
      if (!ready) {
        throw new Error(getElectronEnvironmentHint() ?? 'Test live réservé à la fenêtre Electron.');
      }
      const data = await testMarketConnectionFromMain({
        provider: marketProvider,
        apiKey: marketApiKey.trim(),
        symbol: 'XAUUSD',
      });
      setMarketTestOk(true);
      setMarketTestMessage(
        `OK — ${data.candleCount} bougies, dernier close ${Number(data.lastClose).toFixed(2)}.`,
      );
    } catch (error) {
      setMarketTestOk(false);
      setMarketTestMessage(error instanceof Error ? error.message : 'Test marché échoué.');
    } finally {
      setTestingMarket(false);
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setSaveMsg('');
    try {
      await updateSettings(buildSettingsPayload());
      setSaveOk(true);
      setSaveMsg('Paramètres enregistrés.');
      setSettingsOpen(false);
    } catch (err) {
      setSaveOk(false);
      setSaveMsg(err instanceof Error ? err.message : 'Échec enregistrement.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <div className="border-b border-slate-800 px-4 py-3">
          <div className="flex items-center justify-between">
            <h2 id="settings-title" className="text-sm font-semibold text-slate-100">
              Paramètres
            </h2>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="rounded p-1 text-slate-400 hover:text-white"
              aria-label="Fermer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700/80 bg-slate-950/60 px-3 py-2">
            <div>
              <p className="text-[10px] uppercase tracking-wide text-slate-500">Profil actif</p>
              <p className="text-xs font-medium text-slate-100">
                {workspaceProfile.title} — {workspaceProfile.subtitle}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  setHomeOpen(true);
                }}
                className="rounded-md border border-sky-600/40 px-2 py-1 text-[10px] text-sky-200 hover:bg-sky-600/15"
              >
                Changer de profil
              </button>
              {marketOffline && (
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    requestChartImport?.();
                  }}
                  className="rounded-md bg-sky-600 px-2 py-1 text-[10px] font-medium text-white hover:bg-sky-500"
                >
                  Importer un fichier
                </button>
              )}
            </div>
          </div>
        </div>
        <form onSubmit={handleSave} className="flex max-h-[85vh] flex-col">
          <div
            className="flex shrink-0 gap-1 overflow-x-auto border-b border-slate-800 px-4 py-2"
            role="tablist"
            aria-label="Sections des paramètres"
          >
            {SETTINGS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={settingsTab === tab.id}
                onClick={() => setSettingsTab(tab.id)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-[11px] font-medium ${
                  settingsTab === tab.id
                    ? 'bg-slate-800 text-slate-100'
                    : 'text-slate-500 hover:bg-slate-900 hover:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          <fieldset
            className={`space-y-3 rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 ${settingsTab !== 'guide' ? 'hidden' : ''}`}
          >
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-amber-300">
              Guide & paramétrage à compléter
            </legend>
            <p className="text-[10px] leading-relaxed text-slate-400">
              Suivez cette liste avant votre première session sérieuse. Les cases vertes indiquent ce
              qui est déjà OK dans ce formulaire.
            </p>
            <ul className="space-y-2">
              {PARAMETRES_A_COMPLETER.map((item) => {
                const complete = item.done(parametresCtx);
                return (
                  <li
                    key={item.id}
                    className="flex gap-2 rounded-lg border border-slate-800/80 bg-slate-950/50 px-2.5 py-2"
                  >
                    {complete ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />
                    )}
                    <div>
                      <p className="text-[11px] font-medium text-slate-200">{item.title}</p>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">{item.help}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  setHomeOpen(true);
                }}
                className="rounded-lg border border-sky-600/40 bg-sky-600/15 px-3 py-1.5 text-[11px] text-sky-200 hover:bg-sky-600/25"
              >
                Page d’accueil (profils)
              </button>
              <button
                type="button"
                onClick={openTutorialFromSettings}
                className="rounded-lg border border-emerald-600/40 bg-emerald-600/15 px-3 py-1.5 text-[11px] text-emerald-200 hover:bg-emerald-600/25"
              >
                Ouvrir le tutoriel complet
              </button>
              <button
                type="button"
                onClick={reenablePreTradeChecklist}
                className="rounded-lg border border-slate-600 px-3 py-1.5 text-[11px] text-slate-300 hover:border-slate-400"
              >
                Réactiver checklist pré-ordre
              </button>
              <button
                type="button"
                onClick={resetTutorialAutoShow}
                className="rounded-lg border border-slate-600 px-3 py-1.5 text-[11px] text-slate-300 hover:border-slate-400"
              >
                Réafficher tutoriel au démarrage
              </button>
            </div>
          </fieldset>

          <fieldset
            className={`space-y-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 ${settingsTab !== 'wgf' ? 'hidden' : ''}`}
          >
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-emerald-400">
              Challenge prop (WGF)
            </legend>
            <p className="text-[10px] leading-relaxed text-slate-500">
              Choisissez le programme We Get Funded à simuler. Les limites numériques sont alignées
              sur la FAQ WGF (objectif profit, phases, consistency et jours min. actifs). Le reset
              journalier 00:00 GMT est actif pour les programmes avec perte jour (5 % / 3 %).
            </p>
            {challenge ? (
              <p className="text-[10px] text-slate-400">
                Statut :{' '}
                <span className="text-slate-200">{challenge.status}</span> · Équité{' '}
                {Number(challenge.current_equity ?? 0).toLocaleString('fr-FR')} $ /{' '}
                {Number(challenge.initial_balance ?? 0).toLocaleString('fr-FR')} $
              </p>
            ) : (
              <p className="text-[10px] text-amber-300">Aucun challenge actif — créez-en un ci-dessous.</p>
            )}

            <WgfProgramPanel
              programId={wgfProgramId}
              onProgramChange={handleWgfProgramChange}
              showApplyHint
            />

            {oneDayPassEligible ? (
              <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-violet-500/30 bg-violet-500/5 px-3 py-2 text-[11px] text-slate-300">
                <input
                  type="checkbox"
                  checked={oneDayPassActive}
                  disabled={!challenge || oneDayPassBusy || challengeBusy}
                  onChange={(e) => void handleOneDayPassToggle(e.target.checked)}
                  className="mt-0.5 rounded border-slate-600"
                />
                <span>
                  <span className="font-medium text-violet-200">One Day Pass (WGF 1 Step)</span>
                  <span className="mt-0.5 block leading-snug text-slate-500">
                    Option payante chez WGF : validation possible en 1 jour de trading actif, sans
                    règle de consistency 50 %.
                  </span>
                </span>
              </label>
            ) : null}

            <label className="flex items-center gap-2 text-[11px] text-slate-400">
              <input
                type="checkbox"
                checked={localSocialEnabled}
                onChange={(e) => setLocalSocialEnabled(e.target.checked)}
                className="rounded border-slate-600"
              />
              Challenge social local (records personnels, sans réseau)
            </label>

            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                setShowWgfPurchasedWizard(true);
              }}
              className="w-full rounded-lg border border-emerald-600/40 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200 hover:border-emerald-500/60"
            >
              Parcours « J&apos;ai acheté WGF »
            </button>

            <p className="text-[10px] text-slate-500">
              Calendrier économique réel : clé Finnhub + provider live → rechargé au démarrage
              (sinon simulation NFP/CPI/FOMC).
            </p>

            <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/50 p-3">
              <p className="text-[11px] font-medium text-slate-300">Mode PropGuard (étape 6)</p>
              {WGF_ENFORCEMENT_OPTIONS.map((opt) => (
                <label
                  key={opt.id}
                  className={`flex cursor-pointer gap-2 rounded-lg border px-3 py-2 text-[11px] ${
                    wgfEnforcementMode === opt.id
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-slate-100'
                      : 'border-slate-800 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="wgfEnforcement"
                    checked={wgfEnforcementMode === opt.id}
                    onChange={() => setWgfEnforcementMode(opt.id)}
                    className="mt-0.5"
                  />
                  <span>
                    <span className="font-medium text-slate-200">{opt.label}</span>
                    <span className="mt-0.5 block leading-snug text-slate-500">{opt.description}</span>
                  </span>
                </label>
              ))}
            </div>

            <label className="block text-xs text-slate-400">
              Capital initial (USD)
              <input
                type="number"
                min="1000"
                step="1000"
                value={challengeCapital}
                onChange={(e) => setChallengeCapital(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
              />
            </label>
            <label className="flex items-center gap-2 text-[11px] text-slate-400">
              <input
                type="checkbox"
                checked={advancedLimits}
                onChange={(e) => setAdvancedLimits(e.target.checked)}
                className="rounded border-slate-600"
              />
              Personnaliser les limites (avancé)
            </label>
            {advancedLimits && (
            <div className="grid grid-cols-3 gap-2">
              <label className="block text-[10px] text-slate-400">
                Objectif profit %
                <input
                  type="number"
                  min="1"
                  max="20"
                  step="0.5"
                  value={profitTarget}
                  onChange={(e) => setProfitTarget(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-slate-100"
                />
              </label>
              <label className="block text-[10px] text-slate-400">
                Perte jour max %
                <input
                  type="number"
                  min="1"
                  max="10"
                  step="0.5"
                  value={maxDaily}
                  onChange={(e) => setMaxDaily(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-slate-100"
                />
              </label>
              <label className="block text-[10px] text-slate-400">
                Drawdown max %
                <input
                  type="number"
                  min="1"
                  max="15"
                  step="0.5"
                  value={maxOverall}
                  onChange={(e) => setMaxOverall(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-slate-100"
                />
              </label>
            </div>
            )}
            <div className="flex flex-wrap gap-2">
              {challenge && (
                <button
                  type="button"
                  disabled={challengeBusy}
                  onClick={() => void handleApplyWgfProgram()}
                  className="rounded-lg border border-emerald-500/50 bg-emerald-600/25 px-3 py-1.5 text-[11px] font-medium text-emerald-100 hover:bg-emerald-600/35 disabled:opacity-50"
                >
                  Appliquer le programme WGF
                </button>
              )}
              {advancedLimits && (
              <button
                type="button"
                disabled={challengeBusy}
                onClick={handleSaveChallengeLimits}
                className="rounded-lg border border-emerald-600/50 bg-emerald-600/20 px-3 py-1.5 text-[11px] text-emerald-200 hover:bg-emerald-600/30 disabled:opacity-50"
              >
                Enregistrer les limites
              </button>
              )}
              <button
                type="button"
                disabled={challengeBusy}
                onClick={handleResetChallenge}
                className="rounded-lg border border-slate-600 px-3 py-1.5 text-[11px] text-slate-300 hover:border-slate-400 disabled:opacity-50"
              >
                Nouveau challenge
              </button>
            </div>
            {challengeMsg && (
              <p className="text-[10px] text-slate-300">{challengeMsg}</p>
            )}
          </fieldset>

          <fieldset
            className={`space-y-3 rounded-xl border border-sky-500/20 bg-sky-500/5 p-3 ${settingsTab !== 'market' ? 'hidden' : ''}`}
          >
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-sky-400">
              Données marché
            </legend>
            <p className="text-[10px] leading-relaxed text-slate-500">
              <strong className="font-medium text-slate-300">Manuel</strong> : vous chargez vos
              courbes (CSV, TXT, JSON). <strong className="font-medium text-sky-300/90">Démo</strong> : flux
              simulé sans clé.{' '}
              <strong className="font-medium text-emerald-300/90">Live</strong> : API Twelve Data
              ou Finnhub.
            </p>
            <label className="block text-xs text-slate-400">
              Source des bougies
              <select
                value={marketProvider}
                onChange={(e) => setMarketProvider(normalizeMarketProvider(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
              >
                {MARKET_PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            {isOfflineMarketProvider(marketProvider) && (
              <p className="rounded-lg border border-slate-600/40 bg-slate-900/60 px-3 py-2 text-[10px] text-slate-300">
                Pas de cotation en direct. Sur le graphique : Importer une image de courbe ou un
                fichier OHLC, ou glisser-déposer. PNG exporte la vue.
              </p>
            )}
            {isDemoMarketProvider(marketProvider) && (
              <p className="rounded-lg border border-sky-500/25 bg-sky-500/10 px-3 py-2 text-[10px] text-sky-100/90">
                Démo : ticks XAUUSD / NAS100, spread dynamique et sessions — identique au moteur
                Twelve Data local de NexaTrader. Enregistrez pour appliquer au graphique.
              </p>
            )}
            {isLiveMarketProvider(marketProvider) && (
              <>
                <label className="block text-xs text-slate-400">
                  Clé API marché
                  <input
                    type="password"
                    value={marketApiKey}
                    onChange={(e) => setMarketApiKey(e.target.value)}
                    placeholder="Coller la clé du fournisseur"
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                    autoComplete="off"
                  />
                </label>
                <p className="text-[10px] text-slate-500">
                  Twelve Data :{' '}
                  <button
                    type="button"
                    className="text-sky-400 underline"
                    onClick={() =>
                      window.nexaTrader?.app?.openExternal?.('https://twelvedata.com/register')
                    }
                  >
                    twelvedata.com
                  </button>{' '}
                  · Finnhub :{' '}
                  <button
                    type="button"
                    className="text-sky-400 underline"
                    onClick={() =>
                      window.nexaTrader?.app?.openExternal?.('https://finnhub.io/register')
                    }
                  >
                    finnhub.io
                  </button>
                </p>
                <button
                  type="button"
                  disabled={testingMarket}
                  onClick={handleTestMarket}
                  className="w-full rounded-lg border border-sky-600/40 bg-sky-600/15 px-3 py-2 text-[11px] text-sky-200 hover:border-sky-500 disabled:opacity-50"
                >
                  {testingMarket ? 'Test en cours…' : 'Tester la connexion live'}
                </button>
              </>
            )}
            {(isDemoMarketProvider(marketProvider) || isOfflineMarketProvider(marketProvider)) && (
              <button
                type="button"
                disabled={testingMarket}
                onClick={handleTestMarket}
                className="w-full rounded-lg border border-slate-600 px-3 py-2 text-[11px] text-slate-300 disabled:opacity-50"
              >
                {isOfflineMarketProvider(marketProvider)
                  ? 'Vérifier le mode manuel'
                  : 'Vérifier le mode démo'}
              </button>
            )}
            {marketTestMessage && (
              <p className={`text-[11px] ${marketTestOk ? 'text-emerald-400' : 'text-amber-300'}`}>
                {marketTestMessage}
              </p>
            )}
          </fieldset>

          <fieldset
            className={`space-y-3 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3 ${settingsTab !== 'chart' ? 'hidden' : ''}`}
          >
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-cyan-300">
              Graphique — bougies et mèches
            </legend>
            <p className="text-[10px] leading-relaxed text-slate-500">
              Couleurs du chandelier (corps) et des mèches. Enregistrez pour appliquer. Sur une
              image importée, ces couleurs concernent les bougies interactives (live / CSV), pas la
              capture.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CHART_COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setChartColors((prev) => ({ ...prev, ...preset.colors }));
                    setLinkWicksToBody(
                      preset.colors.wickUp === preset.colors.up &&
                        preset.colors.wickDown === preset.colors.down,
                    );
                  }}
                  className="rounded-md border border-slate-600 bg-slate-950 px-2 py-1 text-[10px] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-100"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: 'up', label: 'Bougie haussière (corps)' },
                { key: 'down', label: 'Bougie baissière (corps)' },
                { key: 'wickUp', label: 'Mèche haussière' },
                { key: 'wickDown', label: 'Mèche baissière' },
              ].map((item) => (
                <label key={item.key} className="block text-[11px] text-slate-400">
                  {item.label}
                  <span className="mt-1 flex items-center gap-2">
                    <input
                      type="color"
                      value={chartColors[item.key]}
                      disabled={
                        linkWicksToBody && (item.key === 'wickUp' || item.key === 'wickDown')
                      }
                      onChange={(e) => {
                        const value = e.target.value;
                        setChartColors((prev) => {
                          const next = { ...prev, [item.key]: value };
                          if (linkWicksToBody) {
                            if (item.key === 'up') next.wickUp = value;
                            if (item.key === 'down') next.wickDown = value;
                          }
                          return next;
                        });
                      }}
                      className="h-9 w-12 cursor-pointer rounded border border-slate-700 bg-slate-950 p-0.5 disabled:opacity-40"
                    />
                    <input
                      type="text"
                      value={chartColors[item.key]}
                      disabled={
                        linkWicksToBody && (item.key === 'wickUp' || item.key === 'wickDown')
                      }
                      onChange={(e) => {
                        const value = e.target.value;
                        setChartColors((prev) => {
                          const next = { ...prev, [item.key]: value };
                          if (linkWicksToBody) {
                            if (item.key === 'up') next.wickUp = value;
                            if (item.key === 'down') next.wickDown = value;
                          }
                          return next;
                        });
                      }}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono text-[11px] text-slate-100 disabled:opacity-40"
                    />
                  </span>
                </label>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={linkWicksToBody}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setLinkWicksToBody(checked);
                  if (checked) {
                    setChartColors((prev) => ({
                      ...prev,
                      wickUp: prev.up,
                      wickDown: prev.down,
                    }));
                  }
                }}
                className="rounded border-slate-600 bg-slate-950"
              />
              Mêmes couleurs pour les mèches que pour le corps
            </label>
            <div className="flex h-16 overflow-hidden rounded-lg border border-slate-700">
              <div className="flex flex-1 flex-col">
                <div className="h-3" style={{ background: chartColors.wickUp }} />
                <div className="flex-1" style={{ background: chartColors.up }} />
                <div className="h-3" style={{ background: chartColors.wickUp }} />
              </div>
              <div className="flex flex-1 flex-col">
                <div className="h-3" style={{ background: chartColors.wickDown }} />
                <div className="flex-1" style={{ background: chartColors.down }} />
                <div className="h-3" style={{ background: chartColors.wickDown }} />
              </div>
            </div>

            <p className="pt-2 text-xs font-semibold uppercase tracking-wide text-cyan-300">
              Positions Long / Short
            </p>
            <p className="text-[10px] leading-relaxed text-slate-500">
              Couleurs des zones cible et stop, distinctes pour Long et Short. Plus l’opacité est
              élevée, plus les rectangles sont visibles sur l’image ou le live.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {POSITION_COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setChartColors((prev) => ({ ...prev, ...preset.colors }))}
                  className="rounded-md border border-slate-600 bg-slate-950 px-2 py-1 text-[10px] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-100"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: 'longTarget', label: 'Long — cible' },
                { key: 'longStop', label: 'Long — stop' },
                { key: 'shortTarget', label: 'Short — cible' },
                { key: 'shortStop', label: 'Short — stop' },
                { key: 'entryLine', label: 'Ligne d’entrée' },
              ].map((item) => (
                <label key={item.key} className="block text-[11px] text-slate-400">
                  {item.label}
                  <span className="mt-1 flex items-center gap-2">
                    <input
                      type="color"
                      value={chartColors[item.key] ?? DEFAULT_CHART_COLORS[item.key]}
                      onChange={(e) =>
                        setChartColors((prev) => ({ ...prev, [item.key]: e.target.value }))
                      }
                      className="h-9 w-12 cursor-pointer rounded border border-slate-700 bg-slate-950 p-0.5"
                    />
                    <input
                      type="text"
                      value={chartColors[item.key] ?? ''}
                      onChange={(e) =>
                        setChartColors((prev) => ({ ...prev, [item.key]: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono text-[11px] text-slate-100"
                    />
                  </span>
                </label>
              ))}
            </div>
            <label className="block text-[11px] text-slate-400">
              Opacité des zones ({Math.round((chartColors.fillOpacity ?? 0.42) * 100)} %)
              <input
                type="range"
                min="12"
                max="75"
                value={Math.round((chartColors.fillOpacity ?? 0.42) * 100)}
                onChange={(e) =>
                  setChartColors((prev) => ({
                    ...prev,
                    fillOpacity: Number(e.target.value) / 100,
                  }))
                }
                className="mt-1 w-full"
              />
            </label>
            <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-slate-700 text-[10px] font-medium text-slate-950">
              <div className="flex h-12">
                <div
                  className="flex flex-1 items-center justify-center"
                  style={{ background: chartColors.longTarget }}
                >
                  Long cible
                </div>
                <div
                  className="flex flex-1 items-center justify-center text-white"
                  style={{ background: chartColors.longStop }}
                >
                  Long stop
                </div>
              </div>
              <div className="flex h-12">
                <div
                  className="flex flex-1 items-center justify-center text-slate-950"
                  style={{ background: chartColors.shortTarget }}
                >
                  Short cible
                </div>
                <div
                  className="flex flex-1 items-center justify-center text-white"
                  style={{ background: chartColors.shortStop }}
                >
                  Short stop
                </div>
              </div>
            </div>
          </fieldset>

          <fieldset
            className={`space-y-3 rounded-xl border border-violet-500/15 bg-violet-500/5 p-3 ${settingsTab !== 'ia' ? 'hidden' : ''}`}
          >
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-violet-300">
              Intelligence artificielle
            </legend>
            <p className="text-[10px] leading-relaxed text-slate-500">
              Score PropGuard, résumé journalier et Coach IA. Erreur 429 = quota Gemini : attendez 1–2
              minutes ou utilisez le fallback SQLite affiché sur la carte IA.
            </p>
          <label className="block text-xs text-slate-400">
            Fournisseur IA
            <select
              value={aiProvider}
              onChange={(e) => setAiProvider(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            >
              {AI_PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          {aiProvider.startsWith('gemini') && (
            <fieldset className="space-y-3 rounded-xl border border-violet-500/20 bg-violet-500/5 p-3">
              <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-violet-300">
                Gemini avec votre e-mail Google
              </legend>
              <p className="text-[11px] leading-relaxed text-slate-300">
                NexaTrader ne peut pas réutiliser la connexion du site gemini.google.com. Avec votre
                compte Google (Gmail), la méthode simple et gratuite est une{' '}
                <strong className="font-medium text-violet-200">clé API</strong> créée sur Google
                AI Studio — même identifiant, même compte.
              </p>
              <ol className="list-decimal space-y-1 pl-4 text-[10px] text-slate-400">
                <li>Cliquez « Ouvrir Google AI Studio » (navigateur).</li>
                <li>Connectez-vous avec votre adresse e-mail Google.</li>
                <li>Créez une clé API → Copier.</li>
                <li>Collez la clé ci-dessous → Tester → Enregistrer la clé.</li>
              </ol>
              <button
                type="button"
                onClick={openGoogleAiStudio}
                className="w-full rounded-lg bg-violet-600 px-3 py-2.5 text-xs font-medium text-white hover:bg-violet-500"
              >
                Ouvrir Google AI Studio
              </button>
              {geminiEnvKey && (
                <p className="text-[10px] text-emerald-400">
                  Une clé GEMINI_API_KEY est définie dans le fichier .env — vous pouvez tester sans
                  coller, ou Enregistrer pour confirmer les autres paramètres.
                </p>
              )}
              {(googleConnected || geminiKeyStored) && (
                <p className="text-[10px] text-emerald-400">
                  {googleConnected
                    ? `Gemini actif via Google : ${googleEmail || 'compte connecté'}`
                    : 'Gemini actif via clé API (pensez à Enregistrer si vous venez de coller la clé).'}
                </p>
              )}
              <label className="block text-xs text-slate-400">
                Clé API Gemini
                <input
                  type="password"
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                  placeholder="AIza… (collée depuis AI Studio)"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={testingAi}
                  onClick={handleTestAiKey}
                  className="flex-1 rounded-lg border border-slate-600 px-3 py-2 text-[11px] text-slate-200 hover:border-slate-400 disabled:opacity-40"
                >
                  {testingAi ? 'Test…' : 'Tester la connexion IA'}
                </button>
                <button
                  type="button"
                  disabled={saving || (!geminiApiKey.trim() && !googleConnected && !geminiEnvKey)}
                  onClick={handleSaveGeminiKeyOnly}
                  className="flex-1 rounded-lg border border-emerald-600/50 bg-emerald-600/20 px-3 py-2 text-[11px] text-emerald-200 hover:bg-emerald-600/30 disabled:opacity-40"
                >
                  Enregistrer la clé
                </button>
              </div>
              {oauthPreconfigured ? (
                <>
                  <div className="relative py-1 text-center text-[10px] text-slate-600">
                    <span className="bg-slate-900 px-2">OAuth (optionnel)</span>
                    <div className="absolute inset-x-0 top-1/2 -z-10 border-t border-slate-800" />
                  </div>
                  <GoogleSignInButton
                    onClick={handleGoogleLogin}
                    loading={googleLoading}
                    connectedEmail={googleConnected ? googleEmail : null}
                    label="Continuer avec Google"
                  />
                </>
              ) : (
                <p className="rounded-lg border border-slate-700/80 bg-slate-950/60 px-3 py-2 text-[10px] text-slate-500">
                  Le bouton « Continuer avec Google » nécessite un Client ID OAuth (développeur).
                  Avec un compte Google personnel, utilisez la clé AI Studio ci-dessus — c’est
                  l’équivalent pour NexaTrader.
                </p>
              )}
              <button
                type="button"
                className="text-[10px] text-slate-500 underline"
                onClick={() => setShowOAuthAdvanced((v) => !v)}
              >
                {showOAuthAdvanced ? 'Masquer' : 'Client ID OAuth (développeur)'}
              </button>
              {showOAuthAdvanced && (
                <>
                  <label className="block text-xs text-slate-400">
                    Client ID OAuth (application de bureau)
                    <input
                      type="text"
                      value={googleClientId}
                      onChange={(e) => setGoogleClientId(e.target.value)}
                      placeholder="xxxx.apps.googleusercontent.com"
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </label>
                  <p className="text-[10px] leading-relaxed text-slate-500">
                    Redirection autorisée :{' '}
                    <span className="text-slate-400">http://127.0.0.1:42813/callback</span>
                  </p>
                </>
              )}
            </fieldset>
          )}

          {aiTestMessage && (
            <p className={`text-[11px] ${aiTestOk ? 'text-emerald-400' : 'text-amber-300'}`}>
              {aiTestMessage}
            </p>
          )}
          </fieldset>

          <fieldset
            className={`space-y-3 rounded-xl border border-orange-500/20 bg-orange-500/5 p-3 ${settingsTab !== 'account' ? 'hidden' : ''}`}
          >
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-orange-300">
              Trading & discipline
            </legend>
            <p className="text-[10px] leading-relaxed text-slate-500">
              Le risque % alimente le calculateur de lot PropGuard. Le mode WGF strict / conservateur
              règle news, session NAS100 et spread. Auto-Pilot ne doit rester activé que si vous
              acceptez des ordres préparés automatiquement (score ≥ 80 %).
            </p>
          <label className="block text-xs text-slate-400">
            Risque par trade (%)
            <input
              type="number"
              min="0.1"
              max="5"
              step="0.1"
              value={riskPercent}
              onChange={(e) => setRiskPercent(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={paperTrading}
              onChange={(e) => setPaperTrading(e.target.checked)}
              className="rounded border-slate-600 bg-slate-950"
            />
            Mode paper — compte simulé local (reprise challenge en pause sans Kill Switch)
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={autoPilot}
              onChange={(e) => setAutoPilot(e.target.checked)}
              className="rounded border-slate-600 bg-slate-950"
            />
            Auto-Pilot — préparer l&apos;ordre si score IA ≥ 80 %
          </label>
          </fieldset>
          </div>
          <div className="shrink-0 space-y-2 border-t border-slate-800 bg-slate-900 px-4 py-3">
            {saveMsg && (
              <p className={`text-[11px] ${saveOk ? 'text-emerald-400' : 'text-amber-300'}`}>
                {saveMsg}
              </p>
            )}
            <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="rounded-lg px-3 py-2 text-xs text-slate-400"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              {saving ? 'Enregistrement…' : 'Enregistrer tout'}
            </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
