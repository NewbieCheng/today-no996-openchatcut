import assert from 'node:assert/strict';
import {
  CodexConfigImportError,
  importCodexModelSettings,
  parseCodexModelSettings,
} from './config-import.ts';

const source = `
model = "gpt-5.6-luna"
model_reasoning_effort = "high"
model_provider = "custom"

[model_providers.custom]
base_url = "https://example.test/v1"
api_key = "must-never-leave-the-codex-config"
`;

const parsed = parseCodexModelSettings(source);
assert.deepEqual(parsed, {
  model: 'gpt-5.6-luna',
  reasoningEffort: 'high',
}, 'only the explicitly approved model settings are returned');
assert.equal(JSON.stringify(parsed).includes('api_key'), false,
  'credentials and provider details are never part of the browser-facing preview');

const applied: Array<Record<string, string>> = [];
const imported = await importCodexModelSettings(
  async () => source,
  async (patch) => { applied.push(patch); },
);
assert.deepEqual(imported, parsed, 'the applied preview matches the safe parsed settings');
assert.deepEqual(applied, [{
  CODEX_MODEL: 'gpt-5.6-luna',
  CODEX_REASONING_EFFORT: 'high',
}], 'the writer receives only allowed model settings');

assert.throws(
  () => parseCodexModelSettings('model = 42'),
  (error: unknown) => error instanceof CodexConfigImportError,
  'a malformed model value is rejected instead of being coerced',
);
assert.rejects(
  () => importCodexModelSettings(async () => 'service_tier = "default"', async () => {}),
  (error: unknown) => error instanceof CodexConfigImportError && /没有可导入/.test(error.message),
  'a config without approved fields never writes an empty patch',
);

console.log('codex config import verification passed');
