/**
 * Milestone rules: solar and lunar date validation, reminders, and the
 * milestone mutation state machine.
 */

import { Lunar, LunarYear } from 'lunar-typescript';

import { httpError, isCurrentAppState } from './common.mjs';

const MILESTONE_TYPES = new Set([
  'anniversary',
  'countdown',
  'birthday',
  'holiday',
  'custom',
]);
const MILESTONE_THEMES = {
  anniversary: { color: '#F28B82', icon: 'heart-outline' },
  countdown: { color: '#6D8DF5', icon: 'hourglass-outline' },
  birthday: { color: '#F2A65A', icon: 'gift-outline' },
  holiday: { color: '#55B9A5', icon: 'balloon-outline' },
  custom: { color: '#8B7EFF', icon: 'sparkles-outline' },
};

const findMilestone = (state, milestoneId) =>
  state?.milestones?.find((milestone) => milestone.id === milestoneId) ?? null;

export const requireMilestone = (state, milestoneId) => {
  const milestone = findMilestone(state, milestoneId);
  if (!milestone) {
    throw httpError(404, 'Milestone not found.');
  }
  return milestone;
};

export const publicMilestone = (milestone, workspaceRevision) => ({
  ...milestone,
  version: Number(milestone.revision),
  workspaceRevision,
});

const requireMilestoneVersion = (milestone, value) => {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw httpError(400, 'expectedVersion must be a positive integer.');
  }
  if (Number(milestone.revision) !== value) {
    throw httpError(409, 'The milestone has changed.', {
      code: 'version_conflict',
      currentMilestone: publicMilestone(milestone, null),
    });
  }
};

const validYear = (value) =>
  value === null ||
  (Number.isInteger(value) && value >= 1900 && value <= 2100);

const normalizeMilestoneDateRule = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw httpError(400, 'Milestone dateRule is required.');
  }
  const year = value.year === null ? null : Number(value.year);
  const month = Number(value.month);
  const day = Number(value.day);
  if (
    !validYear(year) ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    !Number.isInteger(day) ||
    day < 1 ||
    day > (value.calendar === 'lunar' ? 30 : 31)
  ) {
    throw httpError(400, 'Milestone dateRule is invalid.');
  }
  if (value.calendar === 'solar') {
    const validationYear = year ?? 2000;
    const date = new Date(Date.UTC(validationYear, month - 1, day));
    const exactDate =
      date.getUTCFullYear() === validationYear &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day;
    const leapDayFallback = month === 2 && day === 29;
    if (
      (!exactDate && !leapDayFallback) ||
      !['feb-28', 'mar-1'].includes(value.leapDayPolicy)
    ) {
      throw httpError(400, 'Milestone solar dateRule is invalid.');
    }
    return {
      calendar: 'solar',
      year,
      month,
      day,
      leapDayPolicy: value.leapDayPolicy,
    };
  }
  if (
    value.calendar !== 'lunar' ||
    typeof value.isLeapMonth !== 'boolean' ||
    !['regular-month', 'skip-year'].includes(value.missingLeapMonthPolicy)
  ) {
    throw httpError(400, 'Milestone lunar dateRule is invalid.');
  }
  const firstYear = year ?? 1900;
  const lastYear = year ?? 2100;
  let hasOccurrence = false;
  try {
    for (let candidateYear = firstYear; candidateYear <= lastYear; candidateYear += 1) {
      const lunarYear = LunarYear.fromYear(candidateYear);
      let candidateMonth = month;
      if (value.isLeapMonth) {
        if (lunarYear.getLeapMonth() === month) {
          candidateMonth = -month;
        } else if (value.missingLeapMonthPolicy === 'skip-year') {
          continue;
        }
      }
      const lunarMonth = lunarYear.getMonth(candidateMonth);
      if (!lunarMonth || day > lunarMonth.getDayCount()) {
        continue;
      }
      Lunar.fromYmd(candidateYear, candidateMonth, day);
      hasOccurrence = true;
      break;
    }
  } catch {
    hasOccurrence = false;
  }
  if (!hasOccurrence) {
    throw httpError(400, 'Milestone lunar dateRule has no valid occurrence.');
  }
  return {
    calendar: 'lunar',
    year,
    month,
    day,
    isLeapMonth: value.isLeapMonth,
    missingLeapMonthPolicy: value.missingLeapMonthPolicy,
  };
};

const normalizeReminderOffsets = (value) => {
  if (!Array.isArray(value)) {
    throw httpError(400, 'Milestone reminderOffsets must be an array.');
  }
  if (
    value.some(
      (offset) =>
        !Number.isInteger(offset) || offset < 0 || offset > 365,
    )
  ) {
    throw httpError(400, 'Milestone reminder offset is invalid.');
  }
  return [...new Set(value)].sort((left, right) => left - right);
};

export const mutateMilestoneState = ({
  action,
  body,
  milestoneId,
  now,
  state,
}) => {
  if (!isCurrentAppState(state)) {
    throw httpError(409, 'The Workspace state is not a supported V12 state.');
  }
  state.milestones = Array.isArray(state.milestones)
    ? state.milestones
    : [];
  const stateTimestamp = Math.max(
    now,
    Number(state.updatedAt ?? 0) + 1,
  );

  if (action === 'milestone.create') {
    const title = String(body.title ?? '').trim();
    const type = String(body.type ?? 'custom');
    if (!title || title.length > 120) {
      throw httpError(400, 'Milestone title must contain 1 to 120 characters.');
    }
    if (!MILESTONE_TYPES.has(type)) {
      throw httpError(400, 'Milestone type is invalid.');
    }
    const startYear =
      body.startYear === undefined || body.startYear === null
        ? null
        : Number(body.startYear);
    if (!validYear(startYear)) {
      throw httpError(400, 'Milestone startYear is invalid.');
    }
    const notes = String(body.notes ?? '').trim();
    if (notes.length > 500) {
      throw httpError(400, 'Milestone notes cannot exceed 500 characters.');
    }
    const theme = MILESTONE_THEMES[type];
    const color = String(body.color ?? theme.color);
    if (!/^#[0-9A-F]{6}$/i.test(color)) {
      throw httpError(400, 'Milestone color must use #RRGGBB.');
    }
    const icon = String(body.icon ?? theme.icon).trim();
    if (!icon || icon.length > 80) {
      throw httpError(400, 'Milestone icon is invalid.');
    }
    if (body.pinned !== undefined && typeof body.pinned !== 'boolean') {
      throw httpError(400, 'Milestone pinned must be boolean.');
    }
    const milestone = {
      id: body.generatedMilestoneId,
      title,
      type,
      dateRule: normalizeMilestoneDateRule(body.dateRule),
      startYear,
      reminderOffsets: normalizeReminderOffsets(
        body.reminderOffsets ?? [],
      ),
      notes,
      icon,
      color,
      pinned: body.pinned === true,
      archivedAt: null,
      trashedAt: null,
      createdAt: stateTimestamp,
      updatedAt: stateTimestamp,
      revision: 1,
    };
    state.milestones.push(milestone);
    state.updatedAt = stateTimestamp;
    return milestone;
  }

  const milestone = requireMilestone(state, milestoneId);
  requireMilestoneVersion(milestone, body.expectedVersion);
  if (milestone.trashedAt !== null && action !== 'milestone.restore') {
    throw httpError(409, 'Restore the milestone before changing it.');
  }
  const timestamp = Math.max(
    stateTimestamp,
    Number(milestone.updatedAt ?? 0) + 1,
  );

  if (action === 'milestone.update') {
    const changes = body.changes;
    if (!changes || typeof changes !== 'object' || Array.isArray(changes)) {
      throw httpError(400, 'Milestone changes are required.');
    }
    const allowedChanges = new Set([
      'color',
      'dateRule',
      'icon',
      'notes',
      'pinned',
      'reminderOffsets',
      'startYear',
      'title',
      'type',
    ]);
    if (
      Object.keys(changes).length === 0 ||
      Object.keys(changes).some((key) => !allowedChanges.has(key))
    ) {
      throw httpError(400, 'Milestone changes contain unsupported fields.');
    }
    if (changes.title !== undefined) {
      const title = String(changes.title).trim();
      if (!title || title.length > 120) {
        throw httpError(
          400,
          'Milestone title must contain 1 to 120 characters.',
        );
      }
      milestone.title = title;
    }
    if (changes.type !== undefined) {
      if (!MILESTONE_TYPES.has(changes.type)) {
        throw httpError(400, 'Milestone type is invalid.');
      }
      milestone.type = changes.type;
    }
    if (changes.dateRule !== undefined) {
      milestone.dateRule = normalizeMilestoneDateRule(changes.dateRule);
    }
    if (changes.startYear !== undefined) {
      const startYear =
        changes.startYear === null ? null : Number(changes.startYear);
      if (!validYear(startYear)) {
        throw httpError(400, 'Milestone startYear is invalid.');
      }
      milestone.startYear = startYear;
    }
    if (changes.reminderOffsets !== undefined) {
      milestone.reminderOffsets = normalizeReminderOffsets(
        changes.reminderOffsets,
      );
    }
    if (changes.notes !== undefined) {
      const notes = String(changes.notes).trim();
      if (notes.length > 500) {
        throw httpError(400, 'Milestone notes cannot exceed 500 characters.');
      }
      milestone.notes = notes;
    }
    if (changes.icon !== undefined) {
      const icon = String(changes.icon).trim();
      if (!icon || icon.length > 80) {
        throw httpError(400, 'Milestone icon is invalid.');
      }
      milestone.icon = icon;
    }
    if (changes.color !== undefined) {
      if (!/^#[0-9A-F]{6}$/i.test(changes.color)) {
        throw httpError(400, 'Milestone color must use #RRGGBB.');
      }
      milestone.color = changes.color;
    }
    if (changes.pinned !== undefined) {
      if (typeof changes.pinned !== 'boolean') {
        throw httpError(400, 'Milestone pinned must be boolean.');
      }
      milestone.pinned = changes.pinned;
    }
  } else if (action === 'milestone.archive') {
    milestone.archivedAt = timestamp;
  } else if (action === 'milestone.unarchive') {
    milestone.archivedAt = null;
  } else if (action === 'milestone.trash') {
    milestone.trashedAt = timestamp;
  } else if (action === 'milestone.restore') {
    milestone.trashedAt = null;
  } else {
    throw httpError(400, 'Unsupported milestone action.');
  }

  milestone.updatedAt = timestamp;
  milestone.revision = Number(milestone.revision) + 1;
  state.updatedAt = Math.max(Number(state.updatedAt ?? 0) + 1, timestamp);
  return milestone;
};
