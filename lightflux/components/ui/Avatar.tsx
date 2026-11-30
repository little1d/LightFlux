import { useMemo } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { IDENTICON_GRID, identicon } from '../../services/identicon';
import { useTodoStore } from '../../store/todoStore';
import { color } from '../../theme';
import type { Profile } from '../../types/todo';

interface AvatarProps {
  size: number;
  /** Defaults to the saved profile; pass one to preview a different avatar. */
  profile?: Profile;
}

/**
 * The user's photo, or their pixel pattern when there is none. Rounded like a
 * macOS app icon rather than a circle, so the pixel grid keeps its corners.
 */
const Avatar = ({ profile: override, size }: AvatarProps) => {
  const saved = useTodoStore((state) => state.profile);
  const profile = override ?? saved;
  const pattern = useMemo(() => identicon(profile.avatarSeed), [profile.avatarSeed]);
  const radius = Math.round(size * 0.28);

  if (profile.avatarImage) {
    return (
      <Image
        accessibilityIgnoresInvertColors
        source={{ uri: profile.avatarImage }}
        style={[styles.frame, { borderRadius: radius, height: size, width: size }]}
      />
    );
  }

  // Like GitHub, the grid sits inside a margin of half a cell.
  const margin = size / (IDENTICON_GRID + 1) / 2;
  return (
    <View
      style={[
        styles.frame,
        styles.tile,
        { borderRadius: radius, height: size, padding: margin, width: size },
      ]}
    >
      {Array.from({ length: IDENTICON_GRID }, (_, row) => (
        <View key={row} style={styles.row}>
          {pattern.cells
            .slice(row * IDENTICON_GRID, (row + 1) * IDENTICON_GRID)
            .map((filled, column) => (
              <View
                key={column}
                style={[styles.cell, filled && { backgroundColor: pattern.color }]}
              />
            ))}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  frame: {
    borderColor: color.borderSubtle,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  tile: {
    backgroundColor: color.avatarTile,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
  },
});

export default Avatar;
