import assert from 'node:assert/strict';
import {
  getOnboardingProfile,
  getWorkspaceGuideSteps,
  resolveWorkspaceProfileId,
} from '../src/lib/onboardingProfiles.js';
import { isOfflineMarketProvider, normalizeMarketProvider } from '../src/lib/marketFeedMode.js';
import { buildProfileSettingsPatch } from '../src/lib/profileSettings.js';
import {
  WORKSPACE_PRESETS,
  applyWorkspaceLayoutPreset,
} from '../src/lib/workspaceLayout.js';

assert.equal(resolveWorkspaceProfileId({ onboarding_profile: 'ready' }), 'ready');
assert.equal(
  resolveWorkspaceProfileId({ market_provider: 'offline', is_quick_setup: 1 }),
  'standard',
);
assert.equal(getWorkspaceGuideSteps('standard').length, 4);
assert.equal(getOnboardingProfile('custom').title, 'Personnalisé');
assert.equal(isOfflineMarketProvider(normalizeMarketProvider('csv')), true);

assert.equal(buildProfileSettingsPatch('standard').marketProvider, 'offline');
assert.equal(buildProfileSettingsPatch('ready').marketProvider, 'twelve_data_demo');
assert.ok(WORKSPACE_PRESETS.standard);
applyWorkspaceLayoutPreset('standard');

console.log('onboardingProfiles: OK');