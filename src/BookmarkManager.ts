import Bookmark from "./Bookmark";
import * as vscode from "vscode";
import * as path from "path";
import { BookmarkIcons } from "./BookmarksIcons";
import { BookmarkFolder } from "./BookmarkFolder";
import {
  findMovedSelection,
  insertsLines,
  isInside,
  isRemovedBy,
  selectionsOverlap,
  shiftSelection,
} from "./utils";
import Config from "./Config";

export default class BookmarkManager implements vscode.TreeDataProvider<vscode.TreeItem> {
  private folders: Map<string, BookmarkFolder> = new Map();
  private knownDecorations = new Set<vscode.TextEditorDecorationType>();
  private _onDidChangeTreeData = new vscode.EventEmitter<
    vscode.TreeItem | undefined | null | void
  >();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private saving: Promise<void> = Promise.resolve();
  /** Bookmarks deleted together with their line, kept so Undo can restore them. */
  private removed: { bookmark: Bookmark; at: vscode.Position; lines: number }[] =
    [];

  public async treeRefresh() {
    this.exportBookmarks();
    this._onDidChangeTreeData.fire();
  }

  public getTreeItem(element: vscode.TreeItem): vscode.TreeItem {
    return element;
  }

  public getChildren(
    element?: vscode.TreeItem,
  ): vscode.ProviderResult<vscode.TreeItem[]> {
    if (!element) {
      return Array.from(this.folders.values());
    }

    if (element instanceof BookmarkFolder) {
      return element.getBookmarks();
    }

    return [];
  }
  private findBookmarkAtCursor(): Bookmark | undefined {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return undefined;

    const line = editor.document.lineAt(editor.selection.active.line);
    return this.findBookmarkBy({
      filePath: editor.document.fileName,
      selection: new vscode.Selection(line.range.start, line.range.end),
    });
  }

  public requireRenameWithInputBox = async (
    target?: Bookmark,
  ): Promise<void> => {
    const bookmark = target ?? this.findBookmarkAtCursor();
    if (!bookmark) return;

    const newComment = await vscode.window.showInputBox({
      prompt: vscode.l10n.t("Rename comment for bookmark"),
      placeHolder: vscode.l10n.t("New name for bookmark"),
      value: bookmark.comment,
    });

    if (newComment === undefined) return;

    this.renameBookmark({
      filePath: bookmark.filePath,
      selection: bookmark.selection,
      comment: newComment.replace(/\t/g, " "),
    });
  };

  public findBookmarkBy(props: {
    filePath: string;
    selection: vscode.Selection;
  }): Bookmark | undefined {
    return this.folders
      .get(props.filePath)
      ?.findBookmarkBy({ selection: props.selection });
  }
  public addBookmark = async (
    color: "Red" | "Blue" | "Green",
    context: vscode.ExtensionContext,
  ): Promise<void> => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;

    const filePath = editor.document.fileName;
    const line = editor.document.lineAt(editor.selection.active.line);
    const hasSelection = !editor.selection.isEmpty;
    const text = hasSelection
      ? editor.document.getText(editor.selection)
      : line.text;
    const selection = hasSelection
      ? editor.selection
      : new vscode.Selection(line.range.start, line.range.end);

    const duplicate = this.findBookmarkBy({ filePath, selection });
    if (duplicate && duplicate.icon.colorName === color) {
      await this.requireRenameWithInputBox(duplicate);
      return;
    }

    let comment = await vscode.window.showInputBox({
      prompt: vscode.l10n.t("Comment for bookmark"),
      placeHolder: vscode.l10n.t("My Bookmark"),
      value: undefined,
    });

    // undefined means the input box was cancelled (Escape)
    if (comment === undefined) return;

    if (!comment && Config.isAutoComment) {
      comment = text.replace(/\t/g, " ").split(/\r?\n/)[0];
    }

    const icon = new BookmarkIcons(
      `${color[0].toUpperCase()}${color.slice(1)}`,
      context,
    ).icon;

    const bookmark = new Bookmark(filePath, comment, text, selection, icon);

    this._addBookmark(bookmark);
  };

  private _addBookmark(bookmark: Bookmark) {
    const filePath = bookmark.filePath;
    let folder = this.folders.get(filePath);
    if (!folder) {
      folder = new BookmarkFolder(filePath);
      this.folders.set(filePath, folder);
    }

    folder.removeBookmark({ selection: bookmark.selection });
    folder.addBookmark(bookmark);

    this.update();
    this.treeRefresh();
  }
  public getAllBookmarks(): Bookmark[] {
    const res: Bookmark[] = [];
    for (const folder of this.folders.values()) {
      res.push(...folder.getBookmarks());
    }
    return res;
  }

  public async openBookmark(bookmark: Bookmark): Promise<void> {
    try {
      const editor = await vscode.window.showTextDocument(
        await vscode.workspace.openTextDocument(bookmark.filePath),
      );
      editor.selection = bookmark.selection;
      editor.revealRange(
        bookmark.selection,
        vscode.TextEditorRevealType.InCenterIfOutsideViewport,
      );
    } catch {
      vscode.window.showErrorMessage(
        vscode.l10n.t("Cannot open file for bookmark: ") + bookmark.filePath,
      );
    }
  }

  /** Goes through the bookmarks of the current file, then on to the next file. */
  public async goToBookmark(step: 1 | -1): Promise<void> {
    const all = [...this.folders.values()].flatMap((folder) =>
      [...folder.getBookmarks()].sort(
        (a, b) => a.selection.start.line - b.selection.start.line,
      ),
    );
    if (all.length === 0) return;
    if (step === -1) all.reverse();

    const editor = vscode.window.activeTextEditor;
    const filePath = editor?.document.fileName;
    const line = editor?.selection.active.line ?? 0;
    const isHere = (bk: Bookmark) => bk.filePath === filePath;

    const ahead = all.find(
      (bk) =>
        isHere(bk) &&
        (step === 1
          ? bk.selection.start.line > line
          : bk.selection.end.line < line),
    );
    const afterThisFile = all[all.map(isHere).lastIndexOf(true) + 1];
    await this.openBookmark(ahead ?? afterThisFile ?? all[0]);
  }

  /** Keeps bookmarks when files or folders are renamed or moved in VS Code. */
  public handleRename(
    files: readonly { oldUri: vscode.Uri; newUri: vscode.Uri }[],
  ) {
    const rename = (filePath: string): string => {
      for (const { oldUri, newUri } of files) {
        if (isInside(oldUri.fsPath, filePath)) {
          return newUri.fsPath + filePath.slice(oldUri.fsPath.length);
        }
      }
      return filePath;
    };
    const move = (bk: Bookmark) =>
      new Bookmark(
        rename(bk.filePath),
        bk.comment,
        bk.text,
        bk.selection,
        bk.icon,
      );

    const paths = [...this.folders.keys()];
    if (paths.every((p) => rename(p) === p)) return;

    const next = new Map<string, BookmarkFolder>();
    for (const [filePath, folder] of this.folders) {
      const newPath = rename(filePath);
      // A renamed file replaces the one that used to have this name
      if (newPath === filePath && next.has(newPath)) continue;
      const target = new BookmarkFolder(newPath);
      folder.getBookmarks().forEach((bk) => target.addBookmark(move(bk)));
      next.set(newPath, target);
    }
    this.folders = next;
    this.removed = this.removed.map((r) => ({
      ...r,
      bookmark: move(r.bookmark),
    }));

    this.update();
    this.treeRefresh();
  }

  public async handleWorkspaceFolders(
    e: vscode.WorkspaceFoldersChangeEvent,
    context: vscode.ExtensionContext,
  ): Promise<void> {
    // Bookmarks of a removed folder stay in its own bookmarks.json
    for (const { uri } of e.removed) {
      for (const filePath of [...this.folders.keys()]) {
        const isStillOpen = vscode.workspace.getWorkspaceFolder(
          vscode.Uri.file(filePath),
        );
        if (isInside(uri.fsPath, filePath) && !isStillOpen) {
          this.folders.delete(filePath);
        }
      }
    }
    await this.importBookmarks(context, e.added);
    this.update();
  }

  public renameBookmark(target: {
    filePath: string;
    selection: vscode.Selection;
    comment: string;
  }) {
    const folder = this.folders.get(target.filePath);
    if (!folder) return;

    folder.Bookmarks = folder.Bookmarks.map((bk) => {
      const isSame = selectionsOverlap(bk.selection, target.selection);
      if (!isSame) return bk;
      return new Bookmark(
        bk.filePath,
        target.comment,
        bk.text,
        bk.selection,
        bk.icon,
      );
    });

    this.update();
    this.treeRefresh();
  }

  public DeleteBookmark(target: {
    filePath: string;
    selection: vscode.Selection;
  }) {
    const folder = this.folders.get(target.filePath);
    if (!folder) return;

    folder.removeBookmark({ selection: target.selection });

    if (folder.getBookmarks().length === 0) {
      this.folders.delete(target.filePath);
    }

    this.update();
    this.treeRefresh();
  }

  public async DeleteAllBookmarks(): Promise<void> {
    const count = this.getAllBookmarks().length;
    if (count === 0) return;

    const confirm = vscode.l10n.t("Delete all");
    const answer = await vscode.window.showWarningMessage(
      vscode.l10n.t("Delete all bookmarks ({0})?", count),
      { modal: true, detail: vscode.l10n.t("This cannot be undone.") },
      confirm,
    );
    if (answer !== confirm) return;

    this.folders.clear();
    this.removed = [];
    this.update(vscode.window.activeTextEditor);
    this.treeRefresh();
  }

  /** Moves bookmarks together with the code when the document is edited. */
  public handleDocumentChange(e: vscode.TextDocumentChangeEvent) {
    const filePath = e.document.fileName;
    if (e.contentChanges.length === 0) return;
    const current = this.folders.get(filePath)?.getBookmarks() ?? [];

    // Bottom to top, so that one change does not invalidate the next range
    const changes = [...e.contentChanges].sort(
      (a, b) => b.rangeOffset - a.rangeOffset,
    );

    const restored =
      e.reason === vscode.TextDocumentChangeReason.Undo
        ? this.takeRestored(filePath, changes)
        : [];
    if (current.length === 0 && restored.length === 0) return;

    let linesMoved = restored.length > 0;
    const next: Bookmark[] = [];

    for (const bk of current) {
      const removal = changes.find((c) => isRemovedBy(bk.selection, c));
      const selection = removal
        ? findMovedSelection(bk.selection, removal, changes)
        : changes.reduce(shiftSelection, bk.selection);

      if (removal && !selection) {
        const { start, end } = removal.range;
        this.removed.push({
          bookmark: bk,
          at: start,
          lines: end.line - start.line,
        });
        linesMoved = true;
        continue;
      }
      if (!selection || selection.isEqual(bk.selection)) {
        next.push(bk);
        continue;
      }
      linesMoved ||=
        selection.start.line !== bk.selection.start.line ||
        selection.end.line !== bk.selection.end.line;
      next.push(
        new Bookmark(bk.filePath, bk.comment, bk.text, selection, bk.icon),
      );
    }
    this.removed = this.removed.slice(-100);

    // addBookmark merges bookmarks that ended up on the same line
    const folder = new BookmarkFolder(filePath);
    [...next, ...restored].forEach((bk) => folder.addBookmark(bk));
    if (folder.getBookmarks().length > 0) this.folders.set(filePath, folder);
    else this.folders.delete(filePath);

    if (linesMoved) this.treeRefresh();
  }

  private takeRestored(
    filePath: string,
    changes: vscode.TextDocumentContentChangeEvent[],
  ): Bookmark[] {
    const matches = this.removed.filter(
      (r) =>
        r.bookmark.filePath === filePath &&
        changes.some(
          (c) => c.range.start.isEqual(r.at) && insertsLines(c, r.lines),
        ),
    );
    this.removed = this.removed.filter((r) => !matches.includes(r));
    return matches.map((r) => r.bookmark);
  }

  public update(editor?: vscode.TextEditor) {
    editor = editor ?? vscode.window.activeTextEditor;
    if (!editor) return;

    const fileName = editor.document.fileName;

    const getterMap = new Map<
      vscode.TextEditorDecorationType,
      vscode.Range[]
    >();
    const lineMap = new Map<vscode.TextEditorDecorationType, vscode.Range[]>();
    const live = new Set<vscode.TextEditorDecorationType>();

    for (const folder of this.folders.values()) {
      for (const bookmark of folder.getBookmarks()) {
        const getterDecoration = bookmark.icon.getGetterDecotarion(
          bookmark.comment,
        );
        const lineDecoration = bookmark.icon.getLineDecoration();

        live.add(getterDecoration);
        live.add(lineDecoration);

        if (bookmark.filePath !== fileName) continue;
        // The file may have become shorter since the bookmark was saved
        if (bookmark.selection.start.line >= editor.document.lineCount) continue;

        const fullLineRange = new vscode.Range(
          bookmark.selection.start.line,
          0,
          bookmark.selection.start.line,
          editor.document.lineAt(bookmark.selection.start.line).text.length,
        );
        const selectionRange =
          bookmark.selection.start.line === bookmark.selection.end.line &&
          bookmark.selection.start.character ===
            bookmark.selection.end.character
            ? new vscode.Range(
                bookmark.selection.active.line,
                0,
                bookmark.selection.active.line,
                editor.document.lineAt(bookmark.selection.active.line).text
                  .length,
              )
            : new vscode.Range(
                bookmark.selection.start,
                bookmark.selection.end,
              );

        if (!getterMap.has(getterDecoration))
          getterMap.set(getterDecoration, []);
        getterMap.get(getterDecoration)!.push(fullLineRange);

        if (!lineMap.has(lineDecoration)) lineMap.set(lineDecoration, []);
        lineMap.get(lineDecoration)!.push(selectionRange);
      }
    }

    for (const decoration of this.knownDecorations) {
      if (!live.has(decoration)) decoration.dispose();
    }
    this.knownDecorations = live;

    for (const decoration of live) {
      if (!getterMap.has(decoration) && !lineMap.has(decoration)) {
        editor.setDecorations(decoration, []);
      }
    }

    for (const [decoration, ranges] of getterMap) {
      editor.setDecorations(decoration, ranges);
    }
    for (const [decoration, ranges] of lineMap) {
      editor.setDecorations(decoration, ranges);
    }
  }

  /** Writes are queued so that an older state never overwrites a newer one. */
  public exportBookmarks(): Promise<void> {
    this.saving = this.saving
      .then(() => this.writeBookmarks())
      .catch((e) => console.error("Failed to save bookmarks", e));
    return this.saving;
  }

  /** Files inside the workspace are stored relative to it, with "/" separators. */
  private toStoredPath(root: vscode.Uri, filePath: string): string {
    return isInside(root.fsPath, filePath)
      ? path.relative(root.fsPath, filePath).split(path.sep).join("/")
      : filePath;
  }

  private fromStoredPath(root: vscode.Uri, stored: string): string {
    return path.isAbsolute(stored)
      ? vscode.Uri.file(stored).fsPath
      : vscode.Uri.joinPath(root, stored).fsPath;
  }

  private bookmarksUri(folder: vscode.WorkspaceFolder): vscode.Uri {
    return vscode.Uri.joinPath(folder.uri, ".vscode", "bookmarks.json");
  }

  /** Every workspace folder keeps its own bookmarks; outside files go to the first. */
  private async writeBookmarks() {
    const workspaces = vscode.workspace.workspaceFolders ?? [];
    if (workspaces.length === 0) return;

    const serial = new Map<string, object[]>();
    for (const bk of this.getAllBookmarks()) {
      const workspace =
        vscode.workspace.getWorkspaceFolder(vscode.Uri.file(bk.filePath)) ??
        workspaces[0];
      const key = workspace.uri.fsPath;
      if (!serial.has(key)) serial.set(key, []);
      serial.get(key)!.push({
        filePath: this.toStoredPath(workspace.uri, bk.filePath),
        startLine: bk.selection.start.line,
        startChar: bk.selection.start.character,
        endLine: bk.selection.end.line,
        endChar: bk.selection.end.character,
        color: bk.icon.colorName,
        comment: bk.comment,
      });
    }

    for (const workspace of workspaces) {
      const items = serial.get(workspace.uri.fsPath) ?? [];
      const fileUri = this.bookmarksUri(workspace);
      // Do not create an empty file in folders that never had bookmarks
      if (items.length === 0 && !(await this.readFile(fileUri))) continue;

      await vscode.workspace.fs.createDirectory(
        vscode.Uri.joinPath(workspace.uri, ".vscode"),
      );
      await vscode.workspace.fs.writeFile(
        fileUri,
        Buffer.from(JSON.stringify(items, null, 2), "utf8"),
      );
    }
  }

  private async readFile(uri: vscode.Uri): Promise<string | undefined> {
    try {
      const raw = await vscode.workspace.fs.readFile(uri);
      return Buffer.from(raw).toString("utf8");
    } catch {
      return undefined;
    }
  }

  public async importBookmarks(
    context: vscode.ExtensionContext,
    workspaces = vscode.workspace.workspaceFolders ?? [],
  ) {
    const sources = new Map<string, string[]>();
    const textOf = async (filePath: string, sel: vscode.Selection) => {
      if (!sources.has(filePath)) {
        const content = await this.readFile(vscode.Uri.file(filePath));
        sources.set(filePath, content?.split(/\r?\n/) ?? []);
      }
      const lines = sources
        .get(filePath)!
        .slice(sel.start.line, sel.end.line + 1);
      if (lines.length === 0) return "";
      // Cut the end first: on a single line it shares the start's offsets
      const last = lines.length - 1;
      if (sel.end.line - sel.start.line === last) {
        lines[last] = lines[last].slice(0, sel.end.character);
      }
      lines[0] = lines[0].slice(sel.start.character);
      return lines.join("\n");
    };

    for (const workspace of workspaces) {
      const fileUri = this.bookmarksUri(workspace);
      const raw = await this.readFile(fileUri);
      if (!raw) continue;

      try {
        const loaded: Bookmark[] = [];
        for (const item of JSON.parse(raw)) {
          const selection = new vscode.Selection(
            item.startLine,
            item.startChar,
            item.endLine,
            item.endChar,
          );
          const filePath = this.fromStoredPath(workspace.uri, item.filePath);
          loaded.push(
            new Bookmark(
              filePath,
              item.comment,
              await textOf(filePath, selection),
              selection,
              new BookmarkIcons(item.color, context).icon,
            ),
          );
        }

        for (const bookmark of loaded) {
          let folder = this.folders.get(bookmark.filePath);
          if (!folder) {
            folder = new BookmarkFolder(bookmark.filePath);
            this.folders.set(bookmark.filePath, folder);
          }
          folder.addBookmark(bookmark);
        }
      } catch (e) {
        console.error("Failed to import bookmarks", e);
        // The next save overwrites the file, so keep a copy of the broken one
        await vscode.workspace.fs.writeFile(
          vscode.Uri.joinPath(workspace.uri, ".vscode", "bookmarks.json.bak"),
          Buffer.from(raw, "utf8"),
        );
      }
    }

    this.treeRefresh();
  }
}
