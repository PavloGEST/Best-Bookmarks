[🇬🇧 English](README.md) | [🇺🇦 Українська](README.uk.md) | [🇩🇪 Deutsch](README.de.md)

---

<p align="center">
  <img src="media/icon.png" width="128" alt="Best Bookmarks icon">
</p>

<h1 align="center">Best Bookmarks</h1>

**Farbige Code-Lesezeichen für Visual Studio Code** — markieren Sie wichtige Zeilen mit roten, blauen und grünen Lesezeichen, fügen Sie Kommentare hinzu und navigieren Sie mühelos durch Ihre Codebasis.

Die letzten Änderungen stehen in [CHANGELOG.md](CHANGELOG.md).

<p align="center">
  <img src="media/screenshots/demo.gif" alt="Lesezeichen hinzufügen, suchen und durchblättern">
</p>

---

## ✨ Funktionen

- **Drei Lesezeichen-Farben** — Rot 🔴, Blau 🔵, Grün 🟢
- **Eigene Kommentare** — fügen Sie jedem Lesezeichen eine Beschreibung hinzu
- **Auto-Kommentar** — verwendet automatisch den markierten Text als Kommentar
- **Randbereich-Symbole** — Lesezeichen werden im Randbereich des Editors angezeigt
- **Zeilenhervorhebung** — markierte Zeilen werden mit einer dezenten Hintergrundfarbe hervorgehoben
- **Inline-Kommentare** — Lesezeichen-Kommentare erscheinen nach der Zeile
- **Hover-Vorschau** — bewegen Sie den Mauszeiger über ein Lesezeichen für Details
- **Suchpanel** — schnelle Suche nach Kommentar, Datei oder Text (`Alt+S`)
- **Explorer-Baumansicht** — alle Lesezeichen nach Datei organisiert in der Seitenleiste
- **Nächstes / vorheriges** — zwischen Lesezeichen springen, auch über Dateien hinweg (`Alt+N` / `Alt+P`)
- **Lesezeichen folgen dem Code** — beim Bearbeiten von Zeilen und Umbenennen von Dateien
- **Persistente Speicherung** — Lesezeichen werden in `.vscode/bookmarks.json` gespeichert (relative Pfade, getrennt für jeden Workspace-Ordner)

---

## 📦 Installation

1. Öffnen Sie **VS Code**
2. Gehen Sie zu **Erweiterungen** (`Ctrl+Shift+X`)
3. Suchen Sie nach **Best Bookmarks**
4. Klicken Sie auf **Installieren**

---

## ⌨️ Befehle & Tastenkürzel

| Befehl | Tastenkürzel | Beschreibung |
|--------|-------------|--------------|
| Rotes Lesezeichen hinzufügen | `Alt+A` | Rotes Lesezeichen an der Cursorposition |
| Blaues Lesezeichen hinzufügen | `Alt+B` | Blaues Lesezeichen an der Cursorposition |
| Grünes Lesezeichen hinzufügen | `Alt+G` | Grünes Lesezeichen an der Cursorposition |
| Lesezeichen löschen | `Alt+D` | Lesezeichen an der Cursorposition entfernen |
| Lesezeichen suchen | `Alt+S` | Lesezeichen-Suchpanel öffnen |
| Nächstes Lesezeichen | `Alt+N` | Zum nächsten Lesezeichen springen |
| Vorheriges Lesezeichen | `Alt+P` | Zum vorherigen Lesezeichen springen |
| Lesezeichen umbenennen | — | Kommentar des Lesezeichens umbenennen |
| Alle Lesezeichen löschen | — | Alle Lesezeichen entfernen |

---

## ⚙️ Konfiguration

| Einstellung | Typ | Standard | Beschreibung |
|-------------|-----|----------|--------------|
| `bkm.isHoverVisible` | boolean | `true` | Hover-Vorschau für Lesezeichen aktivieren |
| `bkm.isAfterOnLineVisible` | boolean | `true` | Lesezeichen-Kommentar nach der Zeile anzeigen |
| `bkm.isGetterIconVisible` | boolean | `true` | Lesezeichen-Symbol im Randbereich anzeigen |
| `bkm.isBackgroudColorVisible` | boolean | `true` | Markierte Zeilen mit Hintergrundfarbe hervorheben |
| `bkm.isAutoComment` | boolean | `true` | Ausgewählten Text automatisch als Kommentar verwenden |

---

## 📄 Lizenz

[CC BY-NC 4.0](LICENSE) — frei nutzbar und modifizierbar mit Namensnennung, nur für nicht-kommerzielle Zwecke.
