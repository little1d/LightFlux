import { describe, expect, it } from 'vitest';

import pkg from '../package.json';
import release from '../src-tauri/tauri.conf.json';
import dev from '../src-tauri/tauri.dev.conf.json';
import mac from '../src-tauri/tauri.macos.conf.json';

describe('desktop development isolation', () => {
  it('starts the dev command with a separate application identity', () => {
    const configPath = pkg.scripts['desktop:dev'].match(/--config\s+(\S+)/)?.[1];
    expect(configPath).toBe('src-tauri/tauri.dev.conf.json');
    expect(release.identifier).toBe('com.little1d.lightflux');
    expect(dev.identifier).toBe('com.little1d.lightflux.dev');
    expect(dev.productName).toBe('LightFlux Dev');
    // The overlay must not restate the window list: config merging replaces
    // arrays, which would drop the macOS glass window in development.
    expect('app' in dev).toBe(false);
    expect('build' in dev).toBe(false);
    const stableSchemes = release.plugins['deep-link'].desktop.schemes;
    expect(dev.plugins['deep-link'].desktop.schemes.some(
      (scheme: string) => stableSchemes.includes(scheme),
    )).toBe(false);
  });

  it('gives the macOS window native glass without changing other platforms', () => {
    const [base] = release.app.windows;
    const [glass] = mac.app.windows;
    expect(release.app.macOSPrivateApi).toBe(true);
    expect('transparent' in base).toBe(false);
    expect(glass).toMatchObject({
      ...base,
      label: 'main',
      transparent: true,
      titleBarStyle: 'Overlay',
      windowEffects: { effects: ['sidebar'] },
    });
  });
});
