import * as comrak from './comrak-gfm.mjs';
import * as pulldown from './pulldown-cmark-gfm.mjs';
import * as goldmark from './goldmark-gfm.mjs';

export const nativeAdapters = [comrak, pulldown, goldmark];
export const nativeProfiles = Object.fromEntries(nativeAdapters.map(({ profile }) => [profile.adapter_id, profile]));
