# Changelog

Notable user-facing changes are recorded here. Release entries are concise and
written for people using LightFlux rather than for repository maintainers.

## [Unreleased]

## [1.1.10] - 2026-12-17

### Changed

- Board: columns now share the window's width and wrap onto further rows
  instead of living in one long horizontal strip. They are at least 264px wide
  before wrapping, hug their cards instead of stretching into tall empty lanes,
  and still accept a drop in the space below a short column. Projects are all
  visible at once, and a plain mouse wheel scrolls the board normally.
- Board: clicking a card opens a preview beside it — date, priority, notes and
  subtasks — with Complete and "Open task" actions. The full editor only opens
  when asked for, so the columns no longer shift every time you glance at a
  task. A long title opens to its full length while the card is hovered or
  focused.
- Page titles use a lighter medium weight at 20px, so "项目", "已完成" and the
  rest anchor the page without outweighing its content. Small secondary text
  across the app — project percentages, calendar times, board metadata — is a
  step larger and darker.
- Completed: the list grows with the window up to a comfortable line length,
  rows are taller, task titles are easier to read, and each date reads as a
  heading over its group.
- Trash: a wider list on one card per section, with each row's title, dates,
  countdown and actions aligned. Items due to be deleted within three days are
  called out in amber. Restore is a quiet text button and Delete forever is an
  icon that only turns red under the pointer; both still ask for confirmation
  where they did before.
- Calendar: the month reads as one clear heading ("2026年12月") under the page
  title, the week grid uses more of a wide window, the time axis and day
  headers are easier to read, and a clipped event title shows in full on hover.
- Statistics: the four numbers sit on one overview strip instead of four
  cards with colored side bars, insights are a plain list, the trend chart
  labels its bars with their values, and axis and legend text is darker.

### Fixed

- Board: cards lift under the pointer and show a quieter expand affordance, so
  hovering a task reads as interactive instead of dead.
- Quick add: the sheet now sits on an opaque surface with a scrim instead of a
  4% tint, so the tab bar and the floating add button no longer showed through
  it. The floating button hides while the sheet is open, tapping the scrim
  dismisses an empty sheet, and the date picker caps its height so the sheet
  still fits a short window.

## [1.1.9] - 2026-12-11

### Added

- Projects can be shown as a board: one column per project with a card for each
  task, its due date (overdue in red, today in amber), priority and subtask
  count. Click a card to open it, tick it to complete it, drag it to another
  column to move the task there, and add a card at the bottom of any column.
  Switch between List and Board at the top right; the list is still the default.
- Board: drag a card inside its own column to reorder it, with a drop line
  showing where it will land; moving a card to another column now also drops it
  at the position you chose instead of always appending it to the bottom.
- Board: click a column's name to rename the project in place, open its menu
  from the ellipsis next to the count, or right-click the column header.
- Settings → Keyboard shortcuts lists every key the app listens for — new task,
  search, settings, Cmd/Ctrl+1–6 for the main views, Escape, list reordering,
  subtask creation, sidebar resizing and the chat keys — with ⌘ or Ctrl shown
  for your platform.
- Settings → Feedback: pick Bug, Idea or Question, write a subject and details,
  and open a prefilled GitHub issue in your browser. Version, platform and
  language are attached only if you leave "Include app details" on — task
  titles, notes and project names are never included. Paste screenshots into
  the issue once it opens. "Copy issue text" and "Save as file" cover machines
  without a GitHub session, and very long details are copied for you to paste.
- Calendar: press and drag across a day's time grid to pick a span, then add a
  task for exactly those hours; a plain click picks a 30-minute slot. Tasks now
  carry an optional end time, shown as "14:00–15:30" in the calendar, the board
  and the task details, and a block is as tall as its span. The details pane
  gained an end-time chip for adjusting a span after creating it.
- Due reminders: turn on "Task reminders" in Settings → General and LightFlux
  notifies you before a task is due — choose 5, 10, 15, 30 or 60 minutes ahead
  — and at 9:00 for all-day tasks. Tasks that are already inside that window
  notify as soon as the app opens, once. Completed, trashed and past tasks
  never notify, and turning the setting off cancels notifications that were
  already queued.
- Calendar has a week view: a time grid with an all-day row, each task placed
  at its time, overlapping tasks side by side, and a line at the current time.
  It opens on the work week and can show 1, 5 or 7 days; a narrow window starts
  on a single day. Clicking an empty slot adds a task for that day, and
  clicking a task opens it.
- Homebrew install on macOS: `brew install --cask little1d/tap/lightflux`. The
  cask is generated from the release checksums, so it always installs the build
  that shipped.
- The CLI is published on npm as `lightflux`, so `npx lightflux@latest` works
  without a checkout.

### Changed

- Menus open with a short ease-out rather than a bouncy spring. The project
  menu has icons, a divider before Delete, and a roomier rename field; Escape
  in the field returns to the menu instead of closing it. The delete
  confirmation dialog has tighter spacing and typography.

### Fixed

- Board: the whole column title area starts a rename, not just the small name
  pill, so clicking the header blank space no longer does nothing.
- Board: a card can be dragged by any part of it, not only the title, and a
  column's whole height accepts a drop — previously dropping below a short
  column's cards did nothing, which made the board look like it had no
  drag-and-drop at all.

### Removed

- Settings no longer has a CLI & agents page; the CLI is set up outside the app.
- Removed the native iOS/Android code paths and the Expo packages only they
  used. The desktop app and the browser preview are unchanged; Expo Web remains
  the desktop renderer, not a separately deployed product.

## [1.1.8] - 2026-12-06

### Added

- Statistics is now in the sidebar instead of two levels deep in Settings. The
  page opens with a one-line summary — what you finished, what is overdue, and
  which project has the most waiting — and says so plainly when there is not
  enough data yet.
- `Command/Ctrl + 1–6` jump to Today, Projects, Calendar, Milestones, Xiaoguang
  and Statistics.
- On a tall window the sidebar shows each view's name under its icon, so the
  rail no longer relies on hover tooltips alone.

### Changed

- Every page title now sits on the same baseline and size, and stays visible on
  narrow windows instead of disappearing. Calendar gained a title.
- The statistics chart labels its axis with even whole numbers and follows the
  window size; weeks without data show a faint baseline.
- The "more" button on a task row only appears when the row is hovered or
  focused, so a list reads as titles first.
- The empty Today screen offers a way forward: a button to open Projects.
- Switching views fades the new page in briefly, and does nothing if the system
  asks for reduced motion.

### Fixed

- Text that was hard to read is now above WCAG AA contrast in both themes:
  success text on light backgrounds, and secondary metadata on dark cards.
- The task composer and an open task no longer highlight at the same time, and
  opening a task's menu no longer moves the highlight off the open task.

## [1.1.7] - 2026-12-02

### Changed

- Settings has a new layout: a grouped navigation on the left with a search
  field, and one page at a time on the right — Profile, General, Data & backup,
  and on desktop CLI & agents, Software update, and Dock & window. On narrow
  windows and in the slide-over panel the list opens one page at a time, with a
  back button.
- Switches are clearer: when off they show a tinted track instead of a thin
  outline, the thumb slides between states, and keyboard focus draws a ring.
  Space or Enter toggles them, and screen readers now announce on/off.

## [1.1.6] - 2026-12-01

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
- An avatar. Everyone starts with their own GitHub-style pixel pattern; in
  Settings → Profile you can shuffle for a new one or upload a photo, which is
  cropped and shrunk on your device. It syncs with the rest of your data.

### Changed

- A lighter, glass-like look: a soft gradient window background, a frosted
  sidebar, task details pane, menus and dialogs, and translucent cards. Violet
  is reserved for the selected item and the main action.
- Buttons share one look across the app, with a gentle lift, a light sweep on
  hover and a small press. They stay still if your system asks for reduced
  motion.
- Secondary and hint text is easier to read in both light and dark mode.

### Fixed

- The window no longer shows scrollbars along its right and bottom edges, and
  scrollbars inside lists are thin and only appear while you scroll or hover.
- In dark mode, tooltips such as "Today" were unreadable, and the Paper and
  Graphite Dock icon previews showed each other's colors.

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
