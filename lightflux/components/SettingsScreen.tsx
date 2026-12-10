import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { type ComponentType, useMemo, useState } from 'react';
import {
  type DimensionValue,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { translations } from '../content';
import { useDesktopStore } from '../store/desktopStore';
import { useTodoStore } from '../store/todoStore';
import type { OptionalNavigationItemId } from '../types/todo';
import { color } from '../theme';
import IconButton from './ui/IconButton';
import DataPage from './settings/pages/DataPage';
import FeedbackPage from './settings/pages/FeedbackPage';
import DockPage from './settings/pages/DockPage';
import GeneralPage from './settings/pages/GeneralPage';
import ProfilePage from './settings/pages/ProfilePage';
import ShortcutsPage from './settings/pages/ShortcutsPage';
import UpdatesPage from './settings/pages/UpdatesPage';
import { SettingsPageHeader } from './settings/SettingsSection';
import {
  filterSettingsPages,
  SETTINGS_GROUP_ORDER,
  SETTINGS_PAGES,
  type SettingsPageDefinition,
  type SettingsPageId,
  type SettingsPageProps,
} from './settings/settingsPages';

const PAGE_COMPONENTS: Record<SettingsPageId, ComponentType<SettingsPageProps>> = {
  profile: ProfilePage,
  general: GeneralPage,
  data: DataPage,
  feedback: FeedbackPage,
  shortcuts: ShortcutsPage,
  updates: UpdatesPage,
  dock: DockPage,
};

/** Below this width the navigation becomes a list that opens one page at a time. */
const TWO_COLUMN_MIN_WIDTH = 760;

interface SettingsScreenProps {
  hiddenNavigationItems: OptionalNavigationItemId[];
  onNavigationVisibilityChange: (
    id: OptionalNavigationItemId,
    visible: boolean,
  ) => void;
  onClose?: () => void;
  onOpenStatistics: () => void;
}

/**
 * Settings: grouped navigation on the left, one page at a time on the right.
 * Narrow widths and the slide-over panel show the list first and open a page
 * with a back button.
 *
 * Pages are declared in `settings/settingsPages.ts`; this component only owns
 * layout, search and selection, so adding a page does not grow it.
 */
const SettingsScreen = ({
  hiddenNavigationItems,
  onClose,
  onNavigationVisibilityChange,
  onOpenStatistics,
}: SettingsScreenProps) => {
  const { width } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState<number | null>(null);
  const availableWidth = measuredWidth ?? (onClose ? Math.min(width, 420) : width);
  const twoColumn = !onClose && availableWidth >= TWO_COLUMN_MIN_WIDTH;
  // Page metrics follow the width the page actually gets.
  const pageWidth = twoColumn ? availableWidth - NAV_WIDTH : availableWidth;
  const compact = pageWidth < 520;
  const stacked = pageWidth >= 520 && pageWidth < 600;
  const controlWidth: DimensionValue = compact ? 148 : stacked ? '100%' : 260;

  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<SettingsPageId>('profile');
  // Narrow layout only: null shows the list, an id shows that page.
  const [openPage, setOpenPage] = useState<SettingsPageId | null>(null);
  const [hoveredId, setHoveredId] = useState<SettingsPageId | null>(null);
  const language = useTodoStore((state) => state.language);
  const isDesktop = useDesktopStore((state) => state.environment.isDesktop);
  const isMacos = useDesktopStore((state) => state.environment.isMacos);
  const labels = translations[language];
  const settingsLabels = labels.settings;

  const pages = useMemo(
    () => SETTINGS_PAGES.filter((page) => page.available({ isDesktop, isMacos })),
    [isDesktop, isMacos],
  );
  const matches = filterSettingsPages(pages, query, (id) => settingsLabels.pages[id]);
  const groups = SETTINGS_GROUP_ORDER.map((group) => ({
    id: group,
    items: matches.filter((page) => page.group === group),
  })).filter((group) => group.items.length > 0);
  // A page can disappear (e.g. leaving the desktop build); fall back to the first.
  const currentId = pages.some((page) => page.id === selectedId)
    ? selectedId
    : pages[0].id;

  const pageProps: SettingsPageProps = {
    compact,
    controlWidth,
    hiddenNavigationItems,
    language,
    onNavigationVisibilityChange,
    onOpenStatistics,
    stacked,
  };
  const select = (id: SettingsPageId) => {
    setSelectedId(id);
    setOpenPage(id);
  };
  const renderPage = (id: SettingsPageId) => {
    const Page = PAGE_COMPONENTS[id];
    return <Page {...pageProps} />;
  };

  const navItem = (page: SettingsPageDefinition) => {
    const selected = twoColumn && currentId === page.id;
    return (
      <Pressable
        accessibilityRole="tab"
        accessibilityState={{ selected }}
        // React Native Web drops `selected` and only activates Space on
        // role="button", so both are set here for keyboard and screen readers.
        {...({
          'aria-selected': selected,
          onKeyDown: (event: { key: string; preventDefault: () => void }) => {
            if (event.key === ' ') {
              event.preventDefault();
              select(page.id);
            }
          },
        } as object)}
        key={page.id}
        onHoverIn={() => setHoveredId(page.id)}
        onHoverOut={() => setHoveredId(null)}
        onPress={() => select(page.id)}
        style={({ pressed }) => [
          styles.navItem,
          !twoColumn && styles.navItemList,
          hoveredId === page.id && !selected && styles.navItemHovered,
          selected && styles.navItemSelected,
          pressed && !selected && styles.navItemPressed,
        ]}
      >
        <Ionicons
          color={selected ? color.accentText : color.textTertiary}
          name={page.icon}
          size={twoColumn ? 16 : 18}
        />
        <Text
          numberOfLines={1}
          style={[
            styles.navItemLabel,
            !twoColumn && styles.navItemLabelList,
            selected && styles.navItemLabelSelected,
          ]}
        >
          {settingsLabels.pages[page.id]}
        </Text>
        {twoColumn ? null : (
          <Ionicons
            color={color.textQuaternary}
            name="chevron-forward"
            size={15}
          />
        )}
      </Pressable>
    );
  };

  const searchField = (
    <View style={styles.searchField}>
      <Ionicons color={color.textQuaternary} name="search-outline" size={15} />
      <TextInput
        accessibilityLabel={settingsLabels.searchPlaceholder}
        onChangeText={setQuery}
        onKeyPress={(event) => {
          const { key } = event.nativeEvent;
          if (key === 'Escape' && query) {
            setQuery('');
          } else if (key === 'Enter' && matches[0]) {
            select(matches[0].id);
          }
        }}
        placeholder={settingsLabels.searchPlaceholder}
        placeholderTextColor={color.textQuaternary}
        style={styles.searchInput}
        value={query}
      />
      {query ? (
        <Pressable
          accessibilityLabel={labels.search.clear}
          accessibilityRole="button"
          hitSlop={6}
          onPress={() => setQuery('')}
        >
          <Ionicons color={color.textTertiary} name="close-circle" size={15} />
        </Pressable>
      ) : null}
    </View>
  );

  const navigation = (
    <ScrollView
      contentContainerStyle={styles.navScrollContent}
      showsVerticalScrollIndicator={false}
    >
      {groups.length === 0 ? (
        <Text style={styles.navEmpty}>{settingsLabels.searchEmpty}</Text>
      ) : null}
      {groups.map((group) => (
        <View key={group.id} accessibilityRole="tablist">
          <Text style={styles.navGroupLabel}>
            {settingsLabels.groups[group.id]}
          </Text>
          <View style={!twoColumn && styles.navGroupCard}>
            {group.items.map(navItem)}
          </View>
        </View>
      ))}
    </ScrollView>
  );

  const measure = (event: { nativeEvent: { layout: { width: number } } }) =>
    setMeasuredWidth(event.nativeEvent.layout.width);

  if (twoColumn) {
    return (
      <View onLayout={measure} style={styles.screen}>
        <ExpoStatusBar style="auto" />
        <SafeAreaView style={styles.columns}>
          <View style={styles.navColumn}>
            <Text style={styles.navTitle}>{settingsLabels.title}</Text>
            {searchField}
            {navigation}
          </View>
          <ScrollView
            contentContainerStyle={styles.pageContent}
            key={currentId}
            showsVerticalScrollIndicator={false}
            style={styles.pagePane}
          >
            <SettingsPageHeader title={settingsLabels.pages[currentId]} />
            <View style={styles.pageBody}>{renderPage(currentId)}</View>
          </ScrollView>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View onLayout={measure} style={styles.screen}>
      <ExpoStatusBar style="auto" />
      <SafeAreaView style={styles.stack}>
        <View style={styles.narrowHeader}>
          {openPage ? (
            <IconButton
              icon="chevron-back"
              label={settingsLabels.back}
              onPress={() => setOpenPage(null)}
              showTooltip={false}
              size="small"
              variant="transparent"
            />
          ) : null}
          <Text numberOfLines={1} style={styles.narrowTitle}>
            {openPage ? settingsLabels.pages[openPage] : settingsLabels.title}
          </Text>
          {onClose ? (
            <IconButton
              icon="close"
              label={labels.cancel}
              onPress={onClose}
              showTooltip={false}
              size="small"
              variant="transparent"
            />
          ) : null}
        </View>
        {openPage ? (
          <ScrollView
            contentContainerStyle={styles.narrowContent}
            key={openPage}
            showsVerticalScrollIndicator={false}
          >
            {renderPage(openPage)}
          </ScrollView>
        ) : (
          <View style={styles.narrowList}>
            {searchField}
            {navigation}
          </View>
        )}
      </SafeAreaView>
    </View>
  );
};

const NAV_WIDTH = 232;

const styles = StyleSheet.create({
  screen: {
    backgroundColor: color.bgContent,
    flex: 1,
  },
  columns: {
    flex: 1,
    flexDirection: 'row',
  },
  stack: {
    flex: 1,
  },
  navColumn: {
    backgroundColor: color.surfaceSunken,
    borderRightColor: color.borderSubtle,
    borderRightWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 18,
    width: NAV_WIDTH,
  },
  navTitle: {
    color: color.textPrimary,
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
    marginLeft: 6,
  },
  navScrollContent: {
    paddingBottom: 20,
  },
  navGroupLabel: {
    color: color.textTertiary,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
    marginBottom: 4,
    marginLeft: 8,
    marginTop: 16,
  },
  navGroupCard: {
    backgroundColor: color.surfaceCard,
    borderColor: color.borderDefault,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 4,
  },
  navItem: {
    alignItems: 'center',
    borderRadius: 7,
    flexDirection: 'row',
    gap: 9,
    marginBottom: 1,
    minHeight: 32,
    paddingHorizontal: 8,
  },
  navItemList: {
    minHeight: 42,
    paddingHorizontal: 10,
  },
  navItemHovered: {
    backgroundColor: color.surfaceHover,
  },
  navItemSelected: {
    backgroundColor: color.accentSoft,
  },
  navItemPressed: {
    backgroundColor: color.surfacePressed,
  },
  navItemLabel: {
    color: color.textSecondary,
    flex: 1,
    fontSize: 13,
  },
  navItemLabelList: {
    color: color.textPrimary,
    fontSize: 14,
  },
  navItemLabelSelected: {
    color: color.accentText,
    fontWeight: '600',
  },
  navEmpty: {
    color: color.textTertiary,
    fontSize: 12,
    marginLeft: 8,
    marginTop: 18,
  },
  searchField: {
    alignItems: 'center',
    backgroundColor: color.surfaceCard,
    borderColor: color.borderDefault,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
    height: 32,
    paddingHorizontal: 9,
  },
  searchInput: {
    color: color.textPrimary,
    flex: 1,
    fontSize: 13,
    height: '100%',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : null),
  } as object,
  pagePane: {
    flex: 1,
  },
  pageContent: {
    alignSelf: 'center',
    maxWidth: 720,
    paddingBottom: 36,
    paddingHorizontal: 32,
    paddingTop: 24,
    width: '100%',
  },
  pageBody: {
    marginTop: 18,
  },
  narrowHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  narrowTitle: {
    color: color.textPrimary,
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 4,
  },
  narrowList: {
    flex: 1,
    paddingHorizontal: 14,
  },
  narrowContent: {
    paddingBottom: 24,
    paddingHorizontal: 14,
    paddingTop: 4,
  },
});

export default SettingsScreen;
