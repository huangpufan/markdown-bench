import { validateProfile } from '../src/core/schema-validator.js';
import { existsSync } from 'node:fs';
import { nativeAdapters } from './t1/native-profiles.mjs';
import { profiles } from './profiles.mjs';

const jsAdapters = Object.entries(profiles).map(([id, declaration]) => {
  const profile: unknown = declaration;
  if (!validateProfile(profile) || profile.adapter_id !== id)
    throw new Error('Invalid public adapter profile: ' + id);
  const path = './' + profile.tracks[0].toLowerCase() + '/' + id + '.mjs';
  return { profile, module: new URL(path, import.meta.url) };
});

export const adapters = [...jsAdapters, ...nativeAdapters.filter(({ module }) => existsSync(module.command))];
