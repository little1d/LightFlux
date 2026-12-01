/**
 * Project rules: the reserved Inbox Project, ordering, colors, and the project
 * mutation state machine.
 */

import { httpError, isCurrentAppState, requireId } from './common.mjs';


export const DEFAULT_PROJECT_COLOR = '#8B7EFF';
export const PROJECT_COLORS = [
  DEFAULT_PROJECT_COLOR,
  '#55B9A5',
  '#EEA45E',
  '#6EA7E8',
  '#DD7C91',
];
const INBOX_PROJECT_ID = 'inbox';
const PROJECT_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
const MAX_PROJECT_NAME_LENGTH = 100;

const findProject = (state, projectId) =>
  state?.projects?.find((project) => project.id === projectId) ?? null;

export const requireProject = (state, projectId) => {
  const project = findProject(state, projectId);
  if (!project) {
    throw httpError(404, 'Project not found.');
  }
  return project;
};

const inboxProject = (state) =>
  state.projects.find((project) => project.kind === 'inbox') ??
  findProject(state, INBOX_PROJECT_ID);

const orderedProjects = (state) =>
  [...state.projects].sort(
    (left, right) =>
      left.sortOrder - right.sortOrder ||
      Number(left.createdAt ?? 0) - Number(right.createdAt ?? 0),
  );

// Reassign dense sortOrder values while keeping the reserved Inbox pinned first.
const normalizeProjectOrder = (projects) =>
  projects.map((project, index) => ({ ...project, sortOrder: index }));

export const publicProject = (project, revision) => ({
  id: project.id,
  name: project.name,
  color: project.color,
  kind: project.kind,
  sortOrder: project.sortOrder,
  createdAt: project.createdAt,
  workspaceRevision: revision,
});

export const mutateProjectState = ({
  action,
  body,
  projectId,
  now,
  state,
}) => {
  if (!isCurrentAppState(state)) {
    throw httpError(409, 'The Workspace state is not a supported V12 state.');
  }
  const timestamp = typeof now === 'function' ? now() : now;

  if (action === 'project.create') {
    const name = requireId(body.name, 'Project name');
    if (name.length > MAX_PROJECT_NAME_LENGTH) {
      throw httpError(400, 'Project name is too long.');
    }
    const id = requireId(body.generatedProjectId, 'Project id');
    if (findProject(state, id)) {
      throw httpError(409, 'Project already exists.');
    }
    const color = body.color ?? PROJECT_COLORS[state.projects.length % PROJECT_COLORS.length];
    if (typeof color !== 'string' || !PROJECT_COLOR_PATTERN.test(color)) {
      throw httpError(400, 'Invalid project color.');
    }
    const project = {
      id,
      name,
      color: color.toUpperCase(),
      createdAt: timestamp,
      kind: 'standard',
      sortOrder:
        Math.max(0, ...state.projects.map((item) => item.sortOrder)) + 1,
    };
    const anchorId =
      typeof body.afterProjectId === 'string' ? body.afterProjectId : null;
    if (anchorId) {
      const anchor = findProject(state, anchorId);
      if (!anchor) {
        throw httpError(400, 'Anchor project not found.');
      }
      const ordered = orderedProjects(state);
      const anchorIndex = ordered.findIndex((item) => item.id === anchorId);
      ordered.splice(anchorIndex + 1, 0, project);
      state.projects = normalizeProjectOrder(ordered);
    } else {
      state.projects = [...state.projects, project];
    }
    state.updatedAt = Math.max(Number(state.updatedAt ?? 0) + 1, timestamp);
    return project;
  }

  const project = requireProject(state, projectId);
  if (project.kind === 'inbox') {
    throw httpError(400, 'The Inbox project is reserved and cannot be changed.');
  }

  if (action === 'project.update') {
    if (body.name !== undefined) {
      const name = requireId(body.name, 'Project name');
      if (name.length > MAX_PROJECT_NAME_LENGTH) {
        throw httpError(400, 'Project name is too long.');
      }
      project.name = name;
    }
    if (body.color !== undefined) {
      if (
        typeof body.color !== 'string' ||
        !PROJECT_COLOR_PATTERN.test(body.color)
      ) {
        throw httpError(400, 'Invalid project color.');
      }
      project.color = body.color.toUpperCase();
    }
  } else if (action === 'project.reorder') {
    const standards = state.projects
      .filter((item) => item.kind !== 'inbox')
      .sort(
        (left, right) =>
          left.sortOrder - right.sortOrder ||
          Number(left.createdAt ?? 0) - Number(right.createdAt ?? 0),
      );
    const from = standards.findIndex((item) => item.id === projectId);
    if (!Number.isInteger(body.position)) {
      throw httpError(400, 'Project position must be an integer.');
    }
    const to = Math.max(0, Math.min(body.position, standards.length - 1));
    if (from !== to) {
      const [moved] = standards.splice(from, 1);
      standards.splice(to, 0, moved);
      const inbox = inboxProject(state);
      state.projects = normalizeProjectOrder(
        inbox ? [inbox, ...standards] : standards,
      );
    }
  } else if (action === 'project.delete') {
    const inbox = inboxProject(state);
    if (!inbox) {
      throw httpError(409, 'Inbox project is missing.');
    }
    // Deleting a project rehomes every task (including its subtasks) to Inbox;
    // the project is removed but no task is silently discarded.
    for (const task of state.todos) {
      if (task.projectId === projectId) {
        task.projectId = inbox.id;
        task.updatedAt = timestamp;
      }
    }
    state.projects = state.projects.filter((item) => item.id !== projectId);
  } else {
    throw httpError(400, 'Unsupported project action.');
  }

  state.updatedAt = Math.max(Number(state.updatedAt ?? 0) + 1, timestamp);
  return project;
};
