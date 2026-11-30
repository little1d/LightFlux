# Changelog

Notable user-facing changes are recorded here. Release entries are concise and
written for people using LightFlux rather than for repository maintainers.

## [Unreleased]

### Added

- Xiaoguang can create projects. Like other actions, it shows a preview, waits
  for your confirmation, and can be undone.
- Choose how long items stay in the trash (7, 30 or 90 days, or never) in
  Settings. The trash now says when items are deleted, and shows the days left
  for each item.
- Dark mode. LightFlux follows the system appearance by default; choose
  Light or Dark under Settings → General → Appearance.
- On macOS the window is now real glass: the desktop shows softly through the
  sidebar using the system's own material, and the title bar blends into the
  window.

### Changed

- A lighter, glass-like look: a soft gradient window background, a frosted
  sidebar, task details pane, menus and dialogs, and translucent cards. Violet
  is reserved for the selected item and the main action.

### Fixed

- The window no longer shows scrollbars along its right and bottom edges, and
  scrollbars inside lists are thin and only appear while you scroll or hover.

## [1.1.5] - 2026-11-17

### Fixed

- Local data that cannot be read is no longer treated as an empty workspace, so
  a storage error can no longer overwrite real tasks on the next save.
- Deleting a task now requires it to be in the trash first, and subtasks left
  behind by a deleted parent become top-level tasks instead of dangling.
- Restoring a task whose parent has moved to another Project no longer creates
  a parent link that crosses Projects.
- Pressing Escape in a menu no longer also closes the task details pane.
- The CLI installer no longer misreads the installed Node.js version.

## [1.1.4] - 2026-10-08

### Added

- Tasks can include an optional time across details, lists, calendar views,
  AI actions, and the CLI.

### Changed

- Desktop releases remove standalone updater signature files after validating
  that the signatures are embedded in `latest.json`.
- New tasks start as all-day tasks; time can be added later from a half-hour
  selection menu.
- Task rows no longer show a redundant generic icon for ordinary note content.

### Fixed

- Using Quick Add from the macOS menu bar no longer crashes the application.

## [1.1.3] - 2026-10-06

### Added

- Added Xiaoguang, a multi-conversation AI assistant with streaming Markdown
  replies and OpenAI-compatible model configuration.
- Xiaoguang can search and manage local tasks through preview, confirmation,
  durable persistence, audit, and undo flows.

### Changed

- Desktop API keys are stored in the system credential vault and cached only
  for the current process to avoid repeated system prompts.
- Development builds now use an isolated app identity, data directory, and
  credential namespace so they can run beside the installed app.
- Simplified the conversation sidebar by removing search.

### Security

- Only the selected conversation and explicitly approved task results are sent
  to the configured model service.
