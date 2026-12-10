# LightFlux Agent Guide

## Scope

This file applies to the whole repository. A more specific `AGENTS.md` in a
subdirectory overrides it for that subtree.

## Working Contract

- Read this file, the relevant source, and `git status` before changing code.
- Treat source code and package scripts as authoritative. Generated
  documentation is only an orientation aid and may lag behind implementation.
- Preserve user changes in a dirty worktree. Never revert unrelated edits.
- Continue through implementation and verification when requirements are
  clear. Ask only when a decision is product-significant, destructive,
  irreversible, credential-dependent, or genuinely ambiguous.
- Keep updates and final reports in the user's language.
- Push small, self-contained fixes straight to `main`. Land larger or
  systemic changes on a branch and open a pull request.

## Repository Map

- `lightflux/`: Expo Web interface shared with the Tauri desktop application.
- `lightflux/src-tauri/`: Tauri desktop shell and Rust integrations.
- `shared/`: environment-independent task and Milestone mutation rules.
- `server/`: archived cloud service, retained for data recovery.
- `cli/`: public CLI package.
- `skills/lightflux/`: canonical public Agent Skill.

## Product Boundary

- Keep the product local-only. Desktop startup and task workflows must not
  require accounts, network access, or a hosted server. Expo Web is the desktop
  frontend and local preview, not a separately deployed product.
- The desktop has no sign-in surface: `app/login.tsx` only redirects to Today.
  Do not reintroduce account screens, session markers, or an auth API client;
  the loopback API token is the only credential the app reads.
- Desktop and CLI are the only targets. Expo Web is the Tauri desktop renderer
  and local preview, not a separately deployed product. Native iOS/Android code
  paths and their dependencies were removed; do not reintroduce them.
- Application source, CLI source, and desktop release assets live in the
  `little1d/LightFlux` repository. Desktop updater URLs and release automation
  must not target retired auxiliary repositories.
- Do not delete cloud data or retire servers without a separately verified
  export and explicit approval.

## Architecture Rules

- CLI mutations use the running desktop's loopback API and shared store.
  Never write task files from the CLI. Acknowledge writes only after durable
  persistence; retain entity versions, idempotency, audit and latest-only undo.
- CLI discovers an owner-only, per-launch desktop connection descriptor.
  Bind only to 127.0.0.1 and reject browser Origin and unexpected Host headers.
  Do not restore cloud device authorization or accept remote API overrides.
- AI data mutations follow understand, disambiguate, preview, confirm, execute,
  audit, and undo semantics. The model must not mutate local data directly.
- Keep AI conversation history separate from task state. Desktop API keys
  belong in the system credential vault; Web preview keys are session-only.
  Send only the selected conversation, never implicit task or workspace data.
- Desktop data uses atomic local file replacement and pre-change backups.
  Preserve legacy WebView data during migration; stop writes on corrupt or
  unsupported state.
- Shared business rules belong in domain/store/service code. Put platform
  differences at `.web`, `.native`, Expo, or Tauri boundaries.
- Distribute the Agent Skill with the open `skills` CLI. The LightFlux CLI
  must not own Agent-specific Skill paths, links, updates, or removal.

## Data Invariants

- Historical statistics come from `TaskEvent`; do not infer history from a
  current snapshot. Trash and archived data must not pollute active metrics.
- Persisted schema changes require forward migration, normalization, and tests
  for older data. Never silently discard user data.
- Every task belongs to a Project. The reserved Inbox Project replaces
  unassigned tasks and cannot be deleted. V12 readers reject pre-V12 Group
  data.
- Moving a task between projects moves its non-trashed descendant branch in one
  state update. A subtask moved away from its parent's project becomes a root
  task so cross-project parent links are never created.
- Permanent deletion applies only to trashed tasks and their trashed
  descendants. Restoring a task whose parent stayed in another Project detaches
  it instead of recreating a cross-project link.
- Every desktop release version must have a concise user-facing section in
  `CHANGELOG.md` before tagging. The release workflow publishes that section
  and must fail when it is missing or empty.

## UI Quality

- Today and Projects are active-task surfaces: completed and trashed tasks must
  disappear immediately, while Today summaries may still use the full day's
  task set. Completed owns the completed-task list.
- Global search uses `Command/Ctrl + F` and suppresses the browser default.
  Do not reintroduce a persistent search navigation item.
- Match the existing compact, minimal visual language and reuse local
  components and tokens before adding new primitives.
- Page titles go through `components/ui/PageHeader.tsx` and sizes come from
  `theme/typography.ts`. Do not hand-roll a header row or introduce a new font
  size for a heading; add a role to the scale instead.
- Violet is the functional accent. Do not introduce default blue controls that
  conflict with the established palette.
- Define hover, pressed, focus, disabled, loading, empty, error, and narrow
  layout states when they apply.
- On narrow screens below 360 px, action menus stack. A subtask context-menu
  action must not also open task details.
- Prefer direct inline editing, keyboard support, visible focus rings, concise
  tooltips, immediate feedback, and short transitions over modal-heavy flows.
- Validate the Expo Web build and Tauri desktop behavior when shared UI or
  interaction code changes. A screenshot is evidence of intent, not
  permission to copy another product's branding blindly.

## Desktop Releases

`docs/` is user-facing documentation only. Maintainer procedures live here.

- `.github/workflows/desktop-release.yml` triggers on a pushed `desktop-v*` tag
  or a manual dispatch. The `verify` job fails before building when the tag does
  not equal `desktop-v${version}` from `lightflux/src-tauri/tauri.conf.json`.
- Move `CHANGELOG.md`'s `[Unreleased]` entries into a dated
  `## [x.y.z] - YYYY-MM-DD` section and bump the version in
  `lightflux/package.json`, `lightflux/app.json`,
  `lightflux/src-tauri/Cargo.toml`, and `lightflux/src-tauri/tauri.conf.json`.
  Commit and push all of it together, then tag.
- The workflow publishes that changelog section as the Release body and fails
  when it is missing or empty. Releases are created as drafts and only flipped
  to Latest by the `publish` job after every platform signature validates.
- Updater config lives only in `plugins.updater` in `tauri.conf.json`. Secrets
  `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`, plus
  the variable `LIGHTFLUX_UPDATER_ENABLED`, enable `latest.json`. `.tauri-keys`
  is gitignored; the private key must never be committed.
- macOS builds are ad-hoc signed and Windows builds unsigned, so users may see
  Gatekeeper or SmartScreen warnings. Linux is best effort.

## Verification Baseline

Run the smallest relevant checks first, then broaden according to risk:

```bash
cd lightflux && npm test
cd lightflux && npm run typecheck
cd lightflux && npm run desktop:web
cd cli && npm run check
cargo check --manifest-path lightflux/src-tauri/Cargo.toml
cargo test --manifest-path lightflux/src-tauri/Cargo.toml
```

- For UI work, exercise the changed workflow at relevant breakpoints with
  browser automation when the environment is available.
- Never claim a check passed unless it was run. Separate blocked,
  environmental, and pre-existing failures from regressions.
- `server/` is archived. Its tests are not part of the desktop baseline.

## Local Agent Files

- `.trae/` is developer-local workspace state. Keep it ignored and never
  commit it to the public repository.
- Keep detailed execution evidence in local run records, not in this file.
- Stop retrying the same failed check or root-cause hypothesis after three
  evidence-based attempts.

## Learned Lessons

- Route destructive actions through the shared in-app confirmation provider;
  browser-native `confirm()` is not reliable in WebView builds.
- React Native Web 0.21 does not forward `checked`/`selected` from
  `accessibilityState` to the DOM, and only activates Space on `role="button"`.
  Controls with `switch` or `tab` roles must also set `aria-checked` /
  `aria-selected` and handle Space in `onKeyDown`.
- Web popovers use a `document.body` portal and viewport-fixed positioning
  above modal hosts. Native menus measure their trigger or intentionally use a
  bottom sheet. Composite rows must not nest interactive HTML buttons.
- A popover that handles Escape must claim the key in the capture phase;
  otherwise the shell handler also closes the task details pane.
- Custom pointer drags attach window listeners synchronously and build previews
  from the visible row so nested geometry and fast gestures remain correct.
- Failed persistence must block quit/relaunch rather than silently losing
  changes. Keep the app open and surface the error. Storage reads fail closed:
  never treat an IndexedDB error as an empty state.
- Desktop exports ignore legacy cloud environment variables and dotenv files.
  New task images must persist locally, and update checks must never block
  startup.
- Use `npm run desktop:dev` with a separate app identifier, data directory and
  credential namespace; sharing the stable identifier redirects development
  launches through the single-instance plugin.
- Cache desktop credentials only in process after the first system-vault read,
  and synchronize that cache on store or removal to avoid repeated OS prompts.
- Keep the native tray menu stable after setup. Update retained item handles in
  place instead of replacing the menu while AppKit may be dispatching events.
