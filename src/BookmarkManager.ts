import Bookmark from "./Bookmark";
import * as vscode from "vscode";
import { BookmarkIcons } from "./BookmarksIcons";
import { BookmarkFolder } from "./BookmarkFolder";
import { selectionsOverlap } from "./utils";
import Config from "./Config";

export default class BookmarkManager implements vscode.TreeDataProvider<vscode.TreeItem> {
  private folders: Map<string, BookmarkFolder> = new Map();
  private knownDecorations = new Set<vscode.TextEditorDecorationType>();
  private _onDidChangeTreeData = new vscode.EventEmitter<
    vscode.TreeItem | undefined | null | void
  >();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  constructor(private editor: vscode.TextEditor | undefined) {}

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
  public requireRenameWithInputBox = async (): Promise<void> => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;

    const line = editor.document.lineAt(editor.selection.active.line);
    const lineSelection = new vscode.Selection(line.range.start, line.range.end);
    const bookmark = this.findBookmarkBy({
      selection: lineSelection,
    });
    if (!bookmark) return;

    const newComment = await vscode.window.showInputBox({
      prompt: vscode.l10n.t("Rename comment for bookmark"),
      placeHolder: vscode.l10n.t("New name for bookmark"),
      value: bookmark.comment,
    });

    if (newComment === undefined) return;

    this.renameBookmark(
      {
        filePath: bookmark.filePath,
        selection: bookmark.selection,
        comment: (newComment ?? "").replace(/\t/g, " "),
      },
      editor,
    );
  };

  public findBookmarkBy(
    props: { comment?: string } | { selection: vscode.Selection },
  ): Bookmark | undefined {
    for (const folder of this.folders.values()) {
      const found = folder.findBookmarkBy(props as any);
      if (found) return found;
    }
    return undefined;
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

    const duplicate = this.findBookmarkBy({ selection });
    if (duplicate && duplicate.icon.colorName === color) {
      await this.requireRenameWithInputBox();
      return;
    }

    let comment = await vscode.window.showInputBox({
      prompt: vscode.l10n.t("Comment for bookmark"),
      placeHolder: vscode.l10n.t("My Bookmark"),
      value: undefined,
    });

    if (!comment && Config.isAutoComment) {
      comment = text.replace("\t", " ").split("\n").at(0) || "";
    } else {
      comment = "";
    }

    const icon = new BookmarkIcons(
      `${color[0].toUpperCase()}${color.slice(1)}`,
      context,
    ).icon;

    const bookmark = new Bookmark(filePath, comment, text, selection, icon);

    this._addBookmark(bookmark, editor);
  };

  private _addBookmark(
    bookmark: Bookmark,
    editor: vscode.TextEditor | undefined,
  ) {
    const ed = editor ?? this.editor;
    if (!ed) return;

    const filePath = bookmark.filePath;
    let folder = this.folders.get(filePath);
    if (!folder) {
      folder = new BookmarkFolder(filePath);
      this.folders.set(filePath, folder);
    }

    folder.removeBookmark({ selection: bookmark.selection });
    folder.addBookmark(bookmark);

    this.update(ed);
    this.treeRefresh();
  }
  public getAllBookmarks(): Bookmark[] {
    const res: Bookmark[] = [];
    for (const folder of this.folders.values()) {
      res.push(...folder.getBookmarks());
    }
    return res;
  }

  public renameBookmark(
    target: { filePath: string; selection: vscode.Selection; comment: string },
    editor?: vscode.TextEditor,
  ) {
    const ed = editor ?? this.editor ?? vscode.window.activeTextEditor;
    if (!ed) return;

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

    this.update(ed);
    this.treeRefresh();
  }

  public DeleteBookmark(
    target: { filePath: string; selection: vscode.Selection },
    editor?: vscode.TextEditor,
  ) {
    const ed = editor ?? this.editor ?? vscode.window.activeTextEditor;
    if (!ed) return;

    const folder = this.folders.get(target.filePath);
    if (!folder) return;

    folder.removeBookmark({ selection: target.selection });

    if (folder.getBookmarks().length === 0) {
      this.folders.delete(target.filePath);
    }

    this.update(ed);
    this.treeRefresh();
  }

  public DeleteAllBookmarks() {
    this.folders.clear();
    this.update(vscode.window.activeTextEditor);
    this.treeRefresh();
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

    for (const folder of this.folders.values()) {
      for (const bookmark of folder.getBookmarks()) {
        if (bookmark.filePath !== fileName) continue;

        const getterDecoration = bookmark.icon.getGetterDecotarion(
          bookmark.comment,
        );
        const lineDecoration = bookmark.icon.lineDecoration;

        this.knownDecorations.add(getterDecoration);
        this.knownDecorations.add(lineDecoration);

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
      editor.setDecorations(decoration, []);
    }

    for (const [decoration, ranges] of getterMap) {
      editor.setDecorations(decoration, ranges);
    }
    for (const [decoration, ranges] of lineMap) {
      editor.setDecorations(decoration, ranges);
    }
  }

  public async exportBookmarks() {
    const workspace = vscode.workspace.workspaceFolders?.[0];
    if (!workspace) return;

    const vscodeFolderUri = vscode.Uri.joinPath(workspace.uri, ".vscode");
    await vscode.workspace.fs.createDirectory(vscodeFolderUri);

    const fileUri = vscode.Uri.joinPath(vscodeFolderUri, "bookmarks.json");

    const serial: any[] = [];
    for (const folder of this.folders.values()) {
      for (const bk of folder.getBookmarks()) {
        serial.push({
          filePath: bk.filePath,
          startLine: bk.selection.start.line,
          startChar: bk.selection.start.character,
          endLine: bk.selection.end.line,
          endChar: bk.selection.end.character,
          color: bk.icon.colorName,
          comment: bk.comment,
        });
      }
    }

    const json = JSON.stringify(serial, null, 2);
    await vscode.workspace.fs.writeFile(fileUri, Buffer.from(json, "utf8"));
  }

  public async importBookmarks(context: vscode.ExtensionContext) {
    const workspace = vscode.workspace.workspaceFolders?.[0];
    if (!workspace) return;

    const fileUri = vscode.Uri.joinPath(
      workspace.uri,
      ".vscode",
      "bookmarks.json",
    );
    try {
      const raw = await vscode.workspace.fs.readFile(fileUri);
      const parsed = JSON.parse(Buffer.from(raw).toString("utf8"));

      this.folders.clear();

      for (const item of parsed) {
        const selection = new vscode.Selection(
          item.startLine,
          item.startChar,
          item.endLine,
          item.endChar,
        );
        const icon = new BookmarkIcons(item.color, context).icon;
        const text =
          vscode.window.activeTextEditor?.document.getText(selection) ?? "";

        const bookmark = new Bookmark(
          item.filePath,
          item.comment,
          text,
          selection,
          icon,
        );

        let folder = this.folders.get(item.filePath);
        if (!folder) {
          folder = new BookmarkFolder(item.filePath);
          this.folders.set(item.filePath, folder);
        }
        folder.addBookmark(bookmark);
      }

      this.treeRefresh();
    } catch (e) {
      console.error("Failed to import bookmarks", e);
    }
  }
}
