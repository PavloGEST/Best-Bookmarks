import * as vscode from "vscode";
import { BookmarkIcon } from "./BookmarksIcons";

export default class Bookmark extends vscode.TreeItem {
  public readonly filePath: string;
  public readonly comment: string;
  public readonly text: string;
  public readonly selection: vscode.Selection;
  public readonly id: string;
  public readonly icon: BookmarkIcon;

  constructor(
    filePath: string,
    comment: string,
    text: string,
    selection: vscode.Selection,
    icon: BookmarkIcon,
  ) {
    const collapsibleState: vscode.TreeItemCollapsibleState =
      vscode.TreeItemCollapsibleState.None;
    super(comment, collapsibleState);

    this.filePath = filePath;

    this.comment = comment;
    this.selection = selection;
    this.text = text;
    this.icon = icon;
    this.id = this.makeId(filePath, selection, this.icon.color);
    this.contextValue = "Bookmark";
    this.iconPath = this.icon.uri;
    this.tooltip = this.text;
    this.command = {
      command: "vscode.open",
      title: "Go to File",
      arguments: [
        vscode.Uri.file(this.filePath),
        { selection: this.selection },
      ],
    };
  }
  private makeId(filePath: string, sel: vscode.Selection, color?: string) {
    const f_path = filePath.split(/[\\/]/);
    const len = f_path.length;
    return `${f_path[len - 1]}:${sel.start.line}:${sel.start.character}:${sel.end.line}:${sel.end.character}:${color ?? ""}`;
  }
}
