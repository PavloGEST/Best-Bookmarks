import * as vscode from "vscode";
import BookmarkManager from "./BookmarkManager";
import { SearchPanel } from "./SearchPanel";
import Config from "./Config";
import HoverController from "./HoverController";
export const EXTENSIONS_ID = "bkm";

export async function activate(context: vscode.ExtensionContext) {
  const Bookmarks: BookmarkManager = new BookmarkManager(
    vscode.window.activeTextEditor,
  );
  const Hover = new HoverController(context, Bookmarks);
  Hover.refresh();
  const searchPanel = new SearchPanel(Bookmarks);
  await Bookmarks.importBookmarks(context);

  const treeView = vscode.window.createTreeView(
    `${EXTENSIONS_ID}.bookmarkView`,
    {
      treeDataProvider: Bookmarks,
      showCollapseAll: true,
    },
  );

  Bookmarks.update();

  const DeleteBookmark = () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor?.selection) return;
    const line = editor.document.lineAt(editor.selection.active.line);
    const selection = new vscode.Selection(line.range.start, line.range.end);
    Bookmarks.DeleteBookmark(
      { filePath: editor.document.fileName, selection },
      editor,
    );
  };

  const initCommands = (): [string, (...args: any[]) => void][] => {
    const colors = ["Red", "Blue", "Green"] as const;
    const result: [string, (...args: any[]) => void][] = colors.map((color) => [
      `${EXTENSIONS_ID}.Add${color[0].toUpperCase()}${color.slice(1)}Bookmark`,
      () => Bookmarks.addBookmark(color, context),
    ]);

    result.push(
      [`${EXTENSIONS_ID}.DeleteBookmark`, () => DeleteBookmark()],
      [
        `${EXTENSIONS_ID}.DeleteAllBookmarks`,
        () => Bookmarks.DeleteAllBookmarks(),
      ],
      [
        `${EXTENSIONS_ID}.RenameBookmark`,
        () => Bookmarks.requireRenameWithInputBox(),
      ],
      [
        `${EXTENSIONS_ID}.OpenBookmarkItem`,
        (item: vscode.TreeItem) => {
          if ((item as any).uri) {
            const uri = (item as any).uri as vscode.Uri;
            vscode.window.showTextDocument(uri);
            return;
          }
          if ((item as any).open) {
            (item as any).open();
          }
        },
      ],
      [
        `${EXTENSIONS_ID}.DeleteBookmarkItem`,
        (item: any) => {
          if (!item) return;
          Bookmarks.DeleteBookmark({
            filePath: item.filePath,
            selection: item.selection,
          });
        },
      ],
      [
        `${EXTENSIONS_ID}.SearchBookmarks`,
        () => {
          searchPanel.show();
        },
      ],
    );

    return result;
  };

  const commands = initCommands();
  commands.forEach(([command, actionCommand]) => {
    context.subscriptions.push(
      vscode.commands.registerCommand(command, actionCommand),
    );
  });

  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor((editor) =>
      Bookmarks.update(editor),
    ),
    vscode.workspace.onDidChangeTextDocument((e) => {
      const active = vscode.window.activeTextEditor;
      if (active && e.document === active.document) Bookmarks.update(active);
    }),
    treeView,
    treeView.onDidChangeSelection((e) => {
      const selected = e.selection && e.selection.length > 0;
      vscode.commands.executeCommand(
        "setContext",
        `${EXTENSIONS_ID}.hasBookmarkSelected`,
        selected,
      );
    }),
    vscode.window.onDidChangeTextEditorSelection((e) => {
      const line = e.textEditor.document.lineAt(
        e.textEditor.selection.active.line,
      );
      const hasBookmark = !!Bookmarks.findBookmarkBy({
        selection: new vscode.Selection(line.range.start, line.range.end),
      });
      vscode.commands.executeCommand(
        "setContext",
        `${EXTENSIONS_ID}.hasBookmarkSelected`,
        !!hasBookmark,
      );
    }),
    vscode.workspace.onDidChangeConfiguration(() => {
      Config.reload();
      Hover.refresh();
      Bookmarks.treeRefresh();
    }),
  );
}

export function deactivate() {}
