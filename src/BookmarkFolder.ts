import * as vscode from "vscode";
import Bookmark from "./Bookmark";
import { selectionsOverlap } from "./utils";

export class BookmarkFolder extends vscode.TreeItem {
  public Bookmarks: Bookmark[] = [];
  public readonly filePath: string;

  constructor(filePath: string) {
    const label = filePath.split(/[\\/]/).pop() || filePath;
    super(label, vscode.TreeItemCollapsibleState.Expanded);
    this.filePath = filePath;
    this.contextValue = "bookmarkFolder";
    this.tooltip = filePath;
  }

  public addBookmark(bk: Bookmark) {
    this.Bookmarks = this.Bookmarks.filter(
      (x) => !selectionsOverlap(x.selection, bk.selection),
    );
    this.Bookmarks.push(bk);
  }

  public removeBookmark(target: { selection: vscode.Selection }) {
    this.Bookmarks = this.Bookmarks.filter(
      (bk) => !selectionsOverlap(bk.selection, target.selection),
    );
  }

  public findBookmarkBy(props: {
    comment?: string;
    selection?: vscode.Selection;
  }) {
    if (props.comment) {
      return this.Bookmarks.find((bk) => bk.comment === props.comment);
    }
    if (props.selection) {
      return this.Bookmarks.find((bk) =>
        selectionsOverlap(bk.selection, props.selection!),
      );
    }
    return undefined;
  }

  public getBookmarks(): Bookmark[] {
    return this.Bookmarks;
  }
}
