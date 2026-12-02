import assert from 'node:assert/strict';
import { APP_SETTINGS_MIGRATION_COLUMNS } from '../electron/schemaMigrations.js';

assert.ok(
  APP_SETTINGS_MIGRATION_COLUMNS.some((c) => c.name === 'onboarding_profile'),
  'La migration doit déclarer onboarding_profile',
);
assert.ok(
  APP_SETTINGS_MIGRATION_COLUMNS.some((c) => c.name === 'chart_colors'),
  'La migration doit déclarer chart_colors',
);
const onboarding = APP_SETTINGS_MIGRATION_COLUMNS.find((c) => c.name === 'onboarding_profile');
assert.match(onboarding.ddl, /standard/, 'Valeur par défaut standard attendue');

console.log('sqliteMigrations: OK');