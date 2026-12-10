import * as vscode from "vscode";
import Bookmark from "./Bookmark";
import BookmarkManager from "./BookmarkManager";

type ItemWithBookmark = vscode.QuickPickItem & { bookmark?: Bookmark };

export class SearchPanel {
  private qp: vscode.QuickPick<ItemWithBookmark> | null = null;
  private allItems: {
    bookmark: Bookmark;
    label: string;
    description: string;
    detail: string;
    score: number;
  }[] = [];
  private query = "";
  private readonly maxResults = 200;

  constructor(private readonly bookmarkManager: BookmarkManager) {}

  public show(): void {
    if (this.qp) {
      this.qp.show();
      return;
    }

    this.qp = vscode.window.createQuickPick<ItemWithBookmark>();
    this.qp.placeholder = vscode.l10n.t("Search bookmarks by comment, file or text");
    this.qp.matchOnDescription = true;
    this.qp.matchOnDetail = true;

    this.prepareItems();

    this.qp.items = this.allItems.slice(0, this.maxResults).map((it) => ({
      label: it.label,
      description: it.description,
      detail: it.detail,
      bookmark: it.bookmark,
      iconPath: it.bookmark.icon.uri,
    }));

    this.qp.onDidChangeValue((v) => this.onDidChangeValue(v));
    this.qp.onDidAccept(() => this.onDidAccept());
    this.qp.onDidHide(() => this.dispose());
    this.qp.show();
  }

  public dispose(): void {
    if (this.qp) {
      this.qp.dispose();
      this.qp = null;
    }
  }

  private prepareItems(): void {
    const all = this.bookmarkManager.getAllBookmarks();
    this.allItems = all.map((bk) => ({
      bookmark: bk,
      label:
        bk.comment || bk.text.replace("\t", "").replace("\n", "").slice(0, 100),
      description: bk.filePath.split(/[\\/]/).pop() || bk.filePath,
      detail: bk.text.replace("\t", "").replace("\n", "").slice(0, 200),
      score: 0,
      iconPath: bk.icon.uri,
    }));
  }

  private onDidChangeValue(value: string): void {
    const q = value.trim();
    if (q === this.query) return;
    this.query = q;

    if (!this.qp) return;

    if (!q) {
      this.qp.items = this.allItems.slice(0, this.maxResults).map((it) => ({
        label: it.label,
        description: it.description,
        detail: it.detail,
        bookmark: it.bookmark,
        iconPath: it.bookmark.icon.uri,
      }));
      return;
    }

    for (const it of this.allItems) {
      // const sColor = this.simpleScore(it.bookmark.icon.colorName, q) * 4;
      const sLabel = this.simpleScore(it.label, q) * 3;
      const sDesc = this.simpleScore(it.description, q) * 2;
      const sDetail = this.simpleScore(it.detail, q);
      it.score = Math.max(sLabel, sDesc, sDetail);
    }

    const filtered = this.allItems
      .filter((it) => it.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, this.maxResults)
      .map((it) => ({
        label: it.label,
        description: it.description,
        detail: it.detail,
        bookmark: it.bookmark,
        iconPath: it.bookmark.icon.uri,
      }));

    this.qp.items = filtered;
  }

  private async onDidAccept(): Promise<void> {
    if (!this.qp) return;
    const sel = this.qp.selectedItems[0];
    if (!sel || !sel.bookmark) {
      this.qp.hide();
      return;
    }

    const bk = sel.bookmark;
    try {
      const doc = await vscode.workspace.openTextDocument(bk.filePath);
      const ed = await vscode.window.showTextDocument(doc);
      ed.selection = bk.selection;
      ed.revealRange(bk.selection, vscode.TextEditorRevealType.InCenter);
    } catch (err) {
      vscode.window.showErrorMessage(
        vscode.l10n.t("Cannot open file for bookmark: ") + bk.filePath,
      );
    } finally {
      this.qp.hide();
    }
  }

  private simpleScore(text: string, query: string): number {
    if (!query) return 0;
    const q = query.toLowerCase();
    const t = (text || "").toLowerCase();
    // vscode.window.showInformationMessage(
    //   `bkColor is ${t}===${q} and is ${t === q}`,
    // );
    if (t === q) return 100;
    if (t.includes(q)) return 75;

    let i = 0;
    for (const ch of t) {
      if (ch === q[i]) i++;
      if (i === q.length) return 50;
    }

    return t.split(q).length > 1 ? 25 : 0;
  }
}
