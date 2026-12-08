# Changelog

## [0.2.0] - 2026-12-08

### Added

- `lightflux task create/update --time` to set or clear (`--no-time`) a task's
  optional time, matching the desktop release.
- `--content-json <path|->` accepts Tiptap JSON from a file or standard input.

### Changed

- Flags are parsed strictly: unknown, repeated or incomplete flags fail with the
  relevant usage line before the CLI connects to the desktop, so a typo never
  launches the app. `--` ends flag parsing.
- `lightflux project` can reorder and recolor projects, and deleting a project
  returns its tasks to Inbox.

### Fixed

- Several paths that could overwrite local data or fail silently now report an
  error instead.
- The installer no longer misreads the installed Node.js version.

## [0.1.0] - 2026-09-16

- First published release.
