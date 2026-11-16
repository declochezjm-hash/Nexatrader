import { DEFAULT_GEMINI_SETTINGS_ID } from './geminiModels.js';

/**
 * Patch Paramètres SQLite selon le profil d’accueil (sans recréer le challenge).
 * @param {'standard' | 'ready' | 'custom'} profileId
 */
export function buildProfileSettingsPatch(profileId) {
  if (profileId === 'standard') {
    return {
      onboardingProfileId: 'standard',
      marketProvider: 'offline',
      marketApiKey: '',
      enabledIndicators: 'wicks,propguard,structure',
      riskPercent: 1,
      guardianMode: true,
      apiKey: '',
      autoPilot: false,
      paperTrading: true,
      aiProvider: DEFAULT_GEMINI_SETTINGS_ID,
    };
  }
  if (profileId === 'ready') {
    return {
      onboardingProfileId: 'ready',
      marketProvider: 'twelve_data_demo',
      marketApiKey: '',
      enabledIndicators: 'wicks,propguard,ai',
      riskPercent: 1,
      guardianMode: false,
      autoPilot: false,
      paperTrading: true,
    };
  }
  return {
    onboardingProfileId: 'custom',
    marketProvider: 'twelve_data_demo',
    guardianMode: false,
  };
}