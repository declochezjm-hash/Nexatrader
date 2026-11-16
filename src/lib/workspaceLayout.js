/** Presets et persistance layout workspace (graphique | PropGuard | journal). */

export const WORKSPACE_LAYOUT_STORAGE_KEY = 'nexatrader_layout_v2';

export const WORKSPACE_PRESETS = {
  chart: { sidebarWidth: 280, journalHeight: 140, sidebarOpen: true, bottomOpen: true },
  balanced: { sidebarWidth: 320, journalHeight: 200, sidebarOpen: true, bottomOpen: true },
  journal: { sidebarWidth: 260, journalHeight: 320, sidebarOpen: true, bottomOpen: true },
  focus: { sidebarWidth: 300, journalHeight: 120, sidebarOpen: true, bottomOpen: false },
  /** Profil Standard — maximise la zone graphique (import CSV). */
  standard: { sidebarWidth: 260, journalHeight: 88, sidebarOpen: true, bottomOpen: false },
};

const PROFILE_LAYOUT = {
  standard: 'standard',
  ready: 'balanced',
  custom: 'balanced',
};

export function applyWorkspaceLayoutPreset(presetKey) {
  const preset = WORKSPACE_PRESETS[presetKey] ?? WORKSPACE_PRESETS.balanced;
  try {
    localStorage.setItem(
      WORKSPACE_LAYOUT_STORAGE_KEY,
      JSON.stringify({
        sidebarWidth: preset.sidebarWidth,
        journalHeight: preset.journalHeight,
        sidebarOpen: preset.sidebarOpen !== false,
        bottomOpen: preset.bottomOpen !== false,
      }),
    );
  } catch {
    /* quota */
  }
}

export function applyWorkspaceLayoutForProfile(profileId) {
  applyWorkspaceLayoutPreset(PROFILE_LAYOUT[profileId] ?? 'balanced');
}