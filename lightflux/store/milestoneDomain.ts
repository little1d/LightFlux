import { Milestone, MilestoneType } from '../types/todo';
import { MILESTONE_TYPE_COLORS } from '../theme/palette';

export const MILESTONE_TYPE_THEME: Record<
  MilestoneType,
  { color: string; icon: string }
> = {
  anniversary: {
    color: MILESTONE_TYPE_COLORS.anniversary,
    icon: 'heart-outline',
  },
  countdown: {
    color: MILESTONE_TYPE_COLORS.countdown,
    icon: 'hourglass-outline',
  },
  birthday: {
    color: MILESTONE_TYPE_COLORS.birthday,
    icon: 'gift-outline',
  },
  holiday: {
    color: MILESTONE_TYPE_COLORS.holiday,
    icon: 'balloon-outline',
  },
  custom: {
    color: MILESTONE_TYPE_COLORS.custom,
    icon: 'sparkles-outline',
  },
};

export const milestoneState = (allMilestones: Milestone[]) => ({
  allMilestones,
  milestones: allMilestones.filter(
    (milestone) =>
      milestone.trashedAt === null && milestone.archivedAt === null,
  ),
  archivedMilestones: allMilestones.filter(
    (milestone) =>
      milestone.trashedAt === null && milestone.archivedAt !== null,
  ),
  trashedMilestones: allMilestones.filter(
    (milestone) => milestone.trashedAt !== null,
  ),
});
