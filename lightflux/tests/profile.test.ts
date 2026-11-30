import { describe, expect, it } from 'vitest';

import { mergeConcurrentAppStates } from '../services/appStateMerge';
import { IDENTICON_GRID, identicon } from '../services/identicon';
import {
  AVATAR_IMAGE_MAX_LENGTH,
  PersistedAppState,
  defaultAvatarSeed,
  normalizeProfile,
} from '../types/todo';

const PHOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';

describe('identicon', () => {
  it('draws the same picture for the same seed', () => {
    expect(identicon('lightflux-1')).toEqual(identicon('lightflux-1'));
    expect(identicon('lightflux-1')).not.toEqual(identicon('lightflux-2'));
  });

  it('is mirrored left to right and never nearly empty', () => {
    for (const seed of ['a', 'b', '', 'lightflux-0', 'x'.repeat(64), '头像']) {
      const { cells, color } = identicon(seed);
      expect(cells).toHaveLength(IDENTICON_GRID * IDENTICON_GRID);
      for (let row = 0; row < IDENTICON_GRID; row += 1) {
        for (let col = 0; col < IDENTICON_GRID; col += 1) {
          expect(cells[row * IDENTICON_GRID + col]).toBe(
            cells[row * IDENTICON_GRID + (IDENTICON_GRID - 1 - col)],
          );
        }
      }
      expect(cells.filter(Boolean).length).toBeGreaterThanOrEqual(6);
      expect(color).toMatch(/^hsl\(\d+, \d+%, \d+%\)$/);
    }
  });
});

describe('profile normalization', () => {
  it('gives workspaces without a profile a stable seed from their start time', () => {
    expect(normalizeProfile(undefined, 42)).toEqual({
      avatarSeed: defaultAvatarSeed(42),
      avatarImage: null,
    });
    expect(normalizeProfile(undefined, 42)).toEqual(normalizeProfile(null, 42));
  });

  it('keeps valid values and drops malformed ones', () => {
    expect(normalizeProfile({ avatarSeed: ' abc ', avatarImage: PHOTO }, 1)).toEqual({
      avatarSeed: 'abc',
      avatarImage: PHOTO,
    });
    expect(
      normalizeProfile({ avatarSeed: 'x'.repeat(65), avatarImage: 'https://example.com/a.png' }, 1),
    ).toEqual({ avatarSeed: defaultAvatarSeed(1), avatarImage: null });
    expect(
      normalizeProfile(
        { avatarSeed: 'ok', avatarImage: `data:image/png;base64,${'A'.repeat(AVATAR_IMAGE_MAX_LENGTH)}` },
        1,
      ).avatarImage,
    ).toBeNull();
    expect(normalizeProfile({ avatarSeed: 'ok', avatarImage: 'data:image/svg+xml;base64,AAAA' }, 1).avatarImage).toBeNull();
  });
});

describe('profile merge', () => {
  const state = (updatedAt: number, avatarSeed: string, avatarImage: string | null = null): PersistedAppState => ({
    schemaVersion: 12,
    updatedAt,
    analyticsStartedAt: 1,
    projects: [
      { id: 'inbox', name: 'Inbox', color: '#8B7EFF', createdAt: 1, kind: 'inbox', sortOrder: 0 },
    ],
    language: 'zh',
    navigationOrder: ['today', 'completed', 'calendar', 'projects', 'trash'],
    hiddenNavigationItems: [],
    trashRetentionDays: 30,
    profile: { avatarSeed, avatarImage },
    todos: [],
    milestones: [],
    taskEvents: [],
  });

  it('keeps a profile changed on only one device', () => {
    const base = state(10, 'base');
    expect(mergeConcurrentAppStates(base, state(20, 'base'), state(30, 'remote', PHOTO), 40).profile)
      .toEqual({ avatarSeed: 'remote', avatarImage: PHOTO });
    expect(mergeConcurrentAppStates(base, state(30, 'local'), state(20, 'base'), 40).profile)
      .toEqual({ avatarSeed: 'local', avatarImage: null });
  });
});
