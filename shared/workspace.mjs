/**
 * Workspace rules shared by the desktop app, the CLI protocol and the archived
 * server. The implementation lives in the modules below; this file stays the
 * stable entry point so consumers and the published package shape do not change.
 */
export { httpError, requireId } from './common.mjs';
export { normalizeRichTextDocument } from './richtext.mjs';
export { mutateTaskState, publicTask, requireTask } from './tasks.mjs';
export {
  mutateMilestoneState,
  publicMilestone,
  requireMilestone,
} from './milestones.mjs';
export {
  DEFAULT_PROJECT_COLOR,
  PROJECT_COLORS,
  mutateProjectState,
  publicProject,
  requireProject,
} from './projects.mjs';
