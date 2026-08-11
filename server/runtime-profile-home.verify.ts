import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const profileId = '11111111-1111-4111-8111-111111111111';
const fixtureHome = await mkdtemp(join(tmpdir(), 'openchatcut-runtime-home-'));
const previousHome = process.env.HOME;

try {
  process.env.HOME = fixtureHome;
  const { DEV_PROFILE_ID_ENV, resolveRuntimeProfile } = await import('./runtime-profile.ts');
  const profile = resolveRuntimeProfile({ [DEV_PROFILE_ID_ENV]: profileId });
  assert.equal(
    profile.rootDir,
    join(fixtureHome, '.openchatcut', 'dev-profiles', profileId),
    'an explicitly supplied HOME isolates development profile paths on every platform',
  );
} finally {
  if (previousHome === undefined) delete process.env.HOME;
  else process.env.HOME = previousHome;
  await rm(fixtureHome, { recursive: true, force: true });
}

console.log('runtime profile HOME verification passed');
