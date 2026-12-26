import * as vscode from "vscode";
import BookmarkManager from "./BookmarkManager";
import Config from "./Config";
import { selectionsOverlap } from "./utils";

export default class HoverController {
  private disposable?: vscode.Disposable;

  constructor(
    private context: vscode.ExtensionContext,
    private bookmarks: BookmarkManager,
  ) {}

  refresh() {
    this.disposable?.dispose();
    this.disposable = undefined;

    if (!Config.isHoverVisible) return;

    this.disposable = vscode.languages.registerHoverProvider(
      { scheme: "file", language: "*" },
      {
        provideHover: (document, position) => {
          const line = document.lineAt(position.line);
          const lineSel = new vscode.Selection(
            line.range.start,
            line.range.end,
          );

          for (const bk of this.bookmarks.getAllBookmarks()) {
            if (
              bk.filePath === document.fileName &&
              selectionsOverlap(bk.selection, lineSel) &&
              bk.comment
            ) {
              return new vscode.Hover(
                new vscode.MarkdownString(String(bk.comment)),
                line.range,
              );
            }
          }
        },
      },
    );

    this.context.subscriptions.push(this.disposable);
  }
}
