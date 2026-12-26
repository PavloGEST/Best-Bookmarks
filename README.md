[🇬🇧 English](README.md) | [🇺🇦 Українська](README.uk.md) | [🇩🇪 Deutsch](README.de.md)

---

<p align="center">
  <img src="media/icon.png" width="128" alt="Best Bookmarks icon">
</p>

<h1 align="center">Best Bookmarks</h1>

**Colored code bookmarks for Visual Studio Code** — mark important lines with Red, Blue, and Green bookmarks, add comments, and navigate your codebase with ease.

Check the latest changes in [CHANGELOG.md](CHANGELOG.md).

<p align="center">
  <img src="media/screenshots/demo.gif" alt="Adding, searching and browsing bookmarks">
</p>

---

## ✨ Features

- **Three bookmark colors** — Red 🔴, Blue 🔵, Green 🟢
- **Custom comments** — add a description to any bookmark
- **Auto-comment** — automatically uses selected text as the comment
- **Gutter icons** — see bookmarks right in the editor margin
- **Line highlighting** — bookmarked lines are highlighted with a subtle background color
- **Inline comments** — bookmark comments appear after the line
- **Hover preview** — hover over a bookmark to see its details
- **Search panel** — quickly find bookmarks by comment, file, or text (`Alt+S`)
- **Explorer tree view** — all bookmarks organized by file in the sidebar
- **Next / previous** — jump between bookmarks, across files (`Alt+N` / `Alt+P`)
- **Bookmarks follow your code** — they move with edited lines and renamed files
- **Persistent storage** — bookmarks are saved to `.vscode/bookmarks.json` with relative paths, separately for each workspace folder

---

## 📦 Installation

1. Open **VS Code**
2. Go to **Extensions** (`Ctrl+Shift+X`)
3. Search for **Best Bookmarks**
4. Click **Install**

---

## ⌨️ Commands & Keybindings

| Command | Keybinding | Description |
|---------|------------|-------------|
| Add Red Bookmark | `Alt+A` | Add a red bookmark at cursor |
| Add Blue Bookmark | `Alt+B` | Add a blue bookmark at cursor |
| Add Green Bookmark | `Alt+G` | Add a green bookmark at cursor |
| Delete Bookmark | `Alt+D` | Remove bookmark at cursor |
| Search Bookmarks | `Alt+S` | Open bookmark search panel |
| Next Bookmark | `Alt+N` | Go to the next bookmark |
| Previous Bookmark | `Alt+P` | Go to the previous bookmark |
| Rename Bookmark | — | Rename the bookmark comment |
| Delete All Bookmarks | — | Remove all bookmarks |

---

## ⚙️ Configuration

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `bkm.isHoverVisible` | boolean | `true` | Enable hover preview for bookmarks |
| `bkm.isAfterOnLineVisible` | boolean | `true` | Show bookmark comment after the line |
| `bkm.isGetterIconVisible` | boolean | `true` | Show bookmark icon in the gutter |
| `bkm.isBackgroudColorVisible` | boolean | `true` | Highlight bookmarked lines with background color |
| `bkm.isAutoComment` | boolean | `true` | Automatically use selected text as bookmark comment |

---

## 📄 License

[CC BY-NC 4.0](LICENSE) — free to use and modify with attribution, non-commercial use only.
