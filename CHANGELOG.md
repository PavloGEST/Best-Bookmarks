# Changelog

## 0.1.0 - 2026-12-26

### Added

- Next / previous bookmark commands (`Alt+N` / `Alt+P`), across files
- Search and delete all buttons in the Bookmarks view, delete button on each bookmark
- Confirmation before deleting all bookmarks
- Each folder in a multi-root workspace has its own `bookmarks.json`

### Changed

- Bookmarks move when lines are added, removed or moved above them
- Deleting a bookmarked line deletes the bookmark, undo restores it
- Bookmarks are kept when a file or folder is renamed in VS Code
- `bookmarks.json` stores paths relative to the workspace folder. Old files are converted on first load
- A `bookmarks.json` that can't be parsed is copied to `bookmarks.json.bak`

### Fixed

- Typed comment was saved as an empty string
- Extension failed to start if a bookmark pointed past the end of the open file
- Adding a bookmark could open the rename box for a bookmark in another file
- Hover showed comments from other files
- Delete and Rename in the tree used the cursor position instead of the clicked bookmark
- Escape in the comment box still added a bookmark
- Tree tooltips and search showed text from the wrong file after a restart
- Changing the background color setting had no effect on existing bookmarks
- Editor decorations piled up while typing
- Bookmark icons did not load on case-sensitive file systems
