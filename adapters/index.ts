import { validateProfile } from '../src/core/schema-validator.js';
import { profiles } from './profiles.mjs';

export const adapters = Object.entries(profiles).map(([id, declaration]) => {
  const profile: unknown = declaration;
  if (!validateProfile(profile) || profile.adapter_id !== id)
    throw new Error('Invalid public adapter profile: ' + id);
  const path = './' + profile.tracks[0].toLowerCase() + '/' + id + '.mjs';
  return { profile, module: new URL(path, import.meta.url) };
});
