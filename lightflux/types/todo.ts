export type Language = 'zh' | 'en';

export type TodoFilter = 'all' | 'active' | 'completed';

export type TodoPriority = 'none' | 'high' | 'medium' | 'low';

export const NAVIGATION_ITEM_IDS = [
  'today',
  'completed',
  'calendar',
  'milestones',
  'projects',
  'trash',
  'chat',
] as const;

export type NavigationItemId = (typeof NAVIGATION_ITEM_IDS)[number];

export const OPTIONAL_NAVIGATION_ITEM_IDS = [
  'completed',
  'calendar',
  'milestones',
  'trash',
] as const;

export type OptionalNavigationItemId =
  (typeof OPTIONAL_NAVIGATION_ITEM_IDS)[number];

export const DEFAULT_HIDDEN_NAVIGATION_ITEM_IDS = [
  ...OPTIONAL_NAVIGATION_ITEM_IDS,
] as const;

export interface RichTextMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface RichTextNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: RichTextNode[];
  marks?: RichTextMark[];
  text?: string;
}

export interface RichTextDocument extends RichTextNode {
  type: 'doc';
  content: RichTextNode[];
}

export interface Todo {
  id: string;
  title: string;
  completed: boolean;
  completedAt: number | null;
  createdAt: number;
  updatedAt: number;
  scheduledDate: string;
  scheduledTime: string | null;
  /** Optional end of a time range; null means a point in time. */
  scheduledEndTime: string | null;
  projectId: string;
  milestoneId: string | null;
  parentId: string | null;
  priority: TodoPriority;
  sortOrder: number;
  trashedAt: number | null;
  content: RichTextDocument;
}

export const INBOX_PROJECT_ID = 'inbox';

export interface Project {
  id: string;
  name: string;
  color: string;
  createdAt: number;
  kind: 'inbox' | 'standard';
  sortOrder: number;
}

export type TaskEventType =
  | 'created'
  | 'completed'
  | 'reopened'
  | 'rescheduled'
  | 'trashed'
  | 'restored';

export interface TaskEventMetadata {
  scheduledDate?: string;
  previousScheduledDate?: string;
  scheduledTime?: string | null;
  previousScheduledTime?: string | null;
  migrated?: boolean;
}

export interface TaskEvent {
  id: string;
  taskId: string;
  type: TaskEventType;
  occurredAt: number;
  metadata?: TaskEventMetadata;
}

export type MilestoneType =
  | 'anniversary'
  | 'countdown'
  | 'birthday'
  | 'holiday'
  | 'custom';

export interface SolarMilestoneDateRule {
  calendar: 'solar';
  year: number | null;
  month: number;
  day: number;
  leapDayPolicy: 'feb-28' | 'mar-1';
}

export interface LunarMilestoneDateRule {
  calendar: 'lunar';
  year: number | null;
  month: number;
  day: number;
  isLeapMonth: boolean;
  missingLeapMonthPolicy: 'regular-month' | 'skip-year';
}

export type MilestoneDateRule =
  | SolarMilestoneDateRule
  | LunarMilestoneDateRule;

export interface Milestone {
  id: string;
  title: string;
  type: MilestoneType;
  dateRule: MilestoneDateRule;
  startYear: number | null;
  reminderOffsets: number[];
  notes: string;
  icon: string;
  color: string;
  pinned: boolean;
  archivedAt: number | null;
  trashedAt: number | null;
  createdAt: number;
  updatedAt: number;
  revision: number;
}

// 垃圾桶自动清理的保留天数；null 表示永不自动删除。
export const TRASH_RETENTION_DAY_OPTIONS = [7, 30, 90] as const;
export type TrashRetentionDays = (typeof TRASH_RETENTION_DAY_OPTIONS)[number] | null;
export const DEFAULT_TRASH_RETENTION_DAYS: TrashRetentionDays = 30;
export const normalizeTrashRetentionDays = (value: unknown): TrashRetentionDays =>
  value === null ||
  (TRASH_RETENTION_DAY_OPTIONS as readonly unknown[]).includes(value)
    ? (value as TrashRetentionDays)
    : DEFAULT_TRASH_RETENTION_DAYS;

/**
 * The user's avatar. Without a photo, `avatarSeed` draws a GitHub-style pixel
 * pattern (services/identicon.ts); "shuffle" just picks a new seed. A photo is
 * stored inline as a small square JPEG data URL so backups carry it too.
 */
export interface Profile {
  avatarSeed: string;
  avatarImage: string | null;
}

export const AVATAR_IMAGE_MAX_LENGTH = 400_000;
const AVATAR_IMAGE_PATTERN = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;

/** A stable seed for workspaces created before avatars existed. */
export const defaultAvatarSeed = (analyticsStartedAt: number): string =>
  `lightflux-${analyticsStartedAt}`;

export const isAvatarImage = (value: unknown): value is string =>
  typeof value === 'string' &&
  value.length <= AVATAR_IMAGE_MAX_LENGTH &&
  AVATAR_IMAGE_PATTERN.test(value);

export const normalizeProfile = (value: unknown, analyticsStartedAt: number): Profile => {
  const raw = (value && typeof value === 'object' ? value : {}) as Partial<Profile>;
  const seed = typeof raw.avatarSeed === 'string' ? raw.avatarSeed.trim() : '';
  return {
    avatarSeed:
      seed.length > 0 && seed.length <= 64 ? seed : defaultAvatarSeed(analyticsStartedAt),
    avatarImage: isAvatarImage(raw.avatarImage) ? raw.avatarImage : null,
  };
};

export interface PersistedAppState {
  localAutomation?: import('../services/localWorkspace').LocalAutomation;
  schemaVersion: 12;
  updatedAt: number;
  analyticsStartedAt: number;
  language: Language;
  navigationOrder: NavigationItemId[];
  hiddenNavigationItems: OptionalNavigationItemId[];
  trashRetentionDays: TrashRetentionDays;
  profile: Profile;
  todos: Todo[];
  projects: Project[];
  milestones: Milestone[];
  taskEvents: TaskEvent[];
}

export interface ProjectPlacement {
  anchorProjectId: string;
  position: 'before' | 'after';
}

export interface NewTodo {
  title: string;
  scheduledDate: string;
  scheduledTime?: string | null;
  scheduledEndTime?: string | null;
  projectId?: string;
  milestoneId?: string | null;
  parentId?: string | null;
  priority?: TodoPriority;
  insertAfterId?: string;
  content?: RichTextDocument;
}

export interface NewMilestone {
  title: string;
  type: MilestoneType;
  dateRule: MilestoneDateRule;
  startYear?: number | null;
  reminderOffsets?: number[];
  notes?: string;
  icon?: string;
  color?: string;
  pinned?: boolean;
}

export type MilestoneUpdate = Partial<
  Pick<
    Milestone,
    | 'title'
    | 'type'
    | 'dateRule'
    | 'startYear'
    | 'reminderOffsets'
    | 'notes'
    | 'icon'
    | 'color'
    | 'pinned'
  >
>;

export type TodoUpdate = Partial<
  Pick<
    Todo,
    | 'title'
    | 'scheduledDate'
    | 'scheduledTime'
    | 'scheduledEndTime'
    | 'projectId'
    | 'milestoneId'
    | 'parentId'
    | 'priority'
    | 'sortOrder'
    | 'content'
  >
>;
