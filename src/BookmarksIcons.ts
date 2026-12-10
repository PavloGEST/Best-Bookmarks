import * as vscode from "vscode";
import Bookmark from "./Bookmark";
import { hexToRgba } from "./utils";
import Config from "./Config";
export class BookmarkIcon {
  protected absolutePath: string;
  public readonly uri: vscode.Uri;
  protected fileName: string;
  public readonly color: string;
  public readonly lineDecoration: vscode.TextEditorDecorationType;
  public readonly colorName: string;

  constructor(
    context: vscode.ExtensionContext,
    fileName: string,
    color: string,
  ) {
    this.absolutePath = context.asAbsolutePath("media/bookmarks/");
    this.fileName = fileName;
    this.color = color;
    this.uri = vscode.Uri.joinPath(
      context.extensionUri,
      "media",
      "bookmarks",
      fileName,
    );
    this.colorName = new.target.name;
    this.lineDecoration = vscode.window.createTextEditorDecorationType({
      ...(Config.isBackgroudColorVisible && {
        backgroundColor: hexToRgba(this.color, 0.2),
      }),
      isWholeLine: true,
      overviewRulerColor: this.color,
      overviewRulerLane: vscode.OverviewRulerLane.Right,
    });
  }
  public getGetterDecotarion(text: string): vscode.TextEditorDecorationType {
    return vscode.window.createTextEditorDecorationType({
      ...(Config.isGetterIconVisible && {
        gutterIconPath: this.uri,
        gutterIconSize: "16px",
      }),

      ...(Config.isAfterOnLineVisible && {
        after: {
          contentText: text,
          color: this.color,
          margin: "0 0 0 16px",
        },
      }),
    });
  }
}

export class Red extends BookmarkIcon {
  constructor(context: vscode.ExtensionContext) {
    const color = "#fa003f";
    super(context, "Red.svg", color);
  }
}
export class Blue extends BookmarkIcon {
  constructor(context: vscode.ExtensionContext) {
    const color = "#01baef";
    super(context, "Blue.svg", color);
  }
}
export class Green extends BookmarkIcon {
  constructor(context: vscode.ExtensionContext) {
    const color = "#84e296";
    super(context, "Green.svg", color);
  }
}

export class BookmarkIcons {
  private readonly Icons: Record<
    string,
    new (context: vscode.ExtensionContext) => BookmarkIcon
  > = {
    red: Red,
    blue: Blue,
    green: Green,
  };
  public readonly icon: BookmarkIcon;

  constructor(color: string, context: vscode.ExtensionContext) {
    const ctor = this.Icons[color.toLowerCase()];
    if (!ctor) {
      throw new Error(vscode.l10n.t('Icon "{0}" not found', color));
    }
    this.icon = new ctor(context);
  }
  public getIcon(): BookmarkIcon {
    return this.icon;
  }
}
