import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Home, Upload } from 'lucide-react';
import { useTrading } from '../context/TradingContext.jsx';
import {
  getOnboardingProfile,
  getWorkspaceGuideSteps,
  resolveWorkspaceProfileId,
} from '../lib/onboardingProfiles.js';
import { isOfflineMarketProvider, normalizeMarketProvider } from '../lib/marketFeedMode.js';

const DISMISS_KEY = 'nexatrader_profile_guide_minimized';

function accentRing(accent) {
  if (accent === 'sky') return 'border-sky-500/40 bg-sky-500/10';
  if (accent === 'violet') return 'border-violet-500/40 bg-violet-500/10';
  return 'border-emerald-500/40 bg-emerald-500/10';
}

function accentText(accent) {
  if (accent === 'sky') return 'text-sky-300';
  if (accent === 'violet') return 'text-violet-300';
  return 'text-emerald-300';
}

export default function ProfileGuideStrip() {
  const {
    settings,
    importedSeries,
    importedChartImage,
    symbol,
    trades,
    setSettingsOpen,
    setHomeOpen,
    setTutorialOpen,
    updateSettings,
    requestChartImport,
    downloadChartSample,
    chartReady,
  } = useTrading();

  const [minimized, setMinimized] = useState(() => {
    try {
      if (localStorage.getItem(DISMISS_KEY) === '1') return true;
    } catch {
      /* ignore */
    }
    return false;
  });
  const [activeStep, setActiveStep] = useState(0);

  const profileId = resolveWorkspaceProfileId(settings);
  const profile = getOnboardingProfile(profileId);
  const steps = getWorkspaceGuideSteps(profileId);
  const market = normalizeMarketProvider(settings?.market_provider);
  const offline = isOfflineMarketProvider(market);

  const hasImport =
    (importedSeries?.symbol === symbol && (importedSeries?.candles?.length ?? 0) > 0) ||
    (importedChartImage?.symbol === symbol && Boolean(importedChartImage?.dataUrl));
  const hasDemoFeed = !offline && chartReady;
  const hasTrade = (trades?.length ?? 0) > 0;

  const stepDone = useMemo(() => {
    const map = {};
    if (profileId === 'standard') {
      map.load = hasImport;
      map.explore = hasImport;
      map.simulate = hasTrade;
      map.switch = hasDemoFeed && !offline;
    } else if (profileId === 'ready') {
      map.feed = hasDemoFeed;
      map.program = Boolean(settings?.wgf_enforcement_mode);
      map.trade = hasTrade;
      map.ia = Boolean(settings?.api_key?.trim());
    } else {
      map.feed = hasImport || hasDemoFeed;
      map.indicators = Boolean(settings?.enabled_indicators);
      map.risk = Number(settings?.default_risk_percent) > 0;
      map.hub = true;
    }
    return map;
  }, [
    profileId,
    hasImport,
    hasDemoFeed,
    hasTrade,
    offline,
    settings?.wgf_enforcement_mode,
    settings?.api_key,
    settings?.enabled_indicators,
    settings?.default_risk_percent,
    chartReady,
  ]);

  const current = steps[Math.min(activeStep, steps.length - 1)];
  const currentDone = stepDone[current?.id];

  useEffect(() => {
    if (hasImport && !minimized && profileId === 'standard') {
      try {
        localStorage.setItem(DISMISS_KEY, '1');
      } catch {
        /* ignore */
      }
      setMinimized(true);
    }
  }, [hasImport, minimized, profileId]);

  function toggleMinimize() {
    setMinimized((v) => {
      const next = !v;
      try {
        localStorage.setItem(DISMISS_KEY, next ? '1' : '0');
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  async function runAction(action) {
    switch (action) {
      case 'import':
        requestChartImport?.();
        break;
      case 'sample':
        downloadChartSample?.();
        break;
      case 'demo':
        await updateSettings({ marketProvider: 'twelve_data_demo', marketApiKey: '' });
        break;
      case 'settings':
        setSettingsOpen(true);
        break;
      case 'home':
        setHomeOpen(true);
        break;
      case 'hub':
        setTutorialOpen(true);
        break;
      default:
        break;
    }
  }

  if (minimized) {
    return (
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-900/60 px-3 py-1">
        <button
          type="button"
          onClick={toggleMinimize}
          className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${accentRing(profile.accent)} ${accentText(profile.accent)}`}
        >
          Profil {profile.title} — afficher le guide
        </button>
        {offline && !hasImport && (
          <span className="text-[11px] text-amber-300">
            Aucune donnée : importez une image ou un fichier OHLC
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="shrink-0 border-b border-slate-800/80 bg-gradient-to-r from-slate-950 via-slate-900/95 to-slate-950 px-3 py-2.5 sm:px-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${accentRing(profile.accent)} ${accentText(profile.accent)}`}
            >
              Profil {profile.title}
            </span>
            <span className="text-[11px] text-slate-500">{profile.subtitle}</span>
            <button
              type="button"
              onClick={() => setHomeOpen(true)}
              className="inline-flex items-center gap-1 text-[10px] text-slate-400 underline hover:text-slate-200"
            >
              <Home className="h-3 w-3" />
              Changer de profil
            </button>
          </div>
          <p className="mt-1.5 text-sm font-medium text-slate-100">
            {currentDone ? (
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <Check className="h-4 w-4" />
                {current.title} — fait
              </span>
            ) : (
              current.title
            )}
          </p>
          <p className="mt-0.5 max-w-3xl text-xs leading-relaxed text-slate-400">{current.how}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <button
            type="button"
            onClick={toggleMinimize}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] text-slate-500 hover:bg-slate-800 hover:text-slate-300"
          >
            Réduire
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {steps.map((s, i) => {
          const done = stepDone[s.id];
          const active = i === activeStep;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveStep(i)}
              className={`rounded-full px-2.5 py-1 text-[10px] font-medium transition ${
                active
                  ? 'bg-slate-700 text-slate-100 ring-1 ring-slate-500'
                  : done
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-slate-800/80 text-slate-500 hover:text-slate-300'
              }`}
            >
              {done ? '✓ ' : `${i + 1}. `}
              {s.title}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        {current.action === 'import' && !currentDone && (
          <button
            type="button"
            onClick={() => void runAction('import')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-500"
          >
            <Upload className="h-3.5 w-3.5" />
            {current.actionLabel}
          </button>
        )}
        {current.altAction === 'sample' && !hasImport && (
          <button
            type="button"
            onClick={() => void runAction('sample')}
            className="rounded-lg border border-slate-600 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-400"
          >
            {current.altLabel}
          </button>
        )}
        {current.action &&
          current.action !== 'import' &&
          current.action !== 'none' &&
          !currentDone && (
            <button
              type="button"
              onClick={() => void runAction(current.action)}
              className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:border-slate-400"
            >
              {current.actionLabel}
            </button>
          )}
        <button
          type="button"
          onClick={() =>
            setActiveStep((i) => {
              const next = i + 1;
              return next >= steps.length ? 0 : next;
            })
          }
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-slate-500 hover:text-slate-300"
        >
          Étape suivante
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}