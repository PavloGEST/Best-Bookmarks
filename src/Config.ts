import * as vscode from "vscode";
import { EXTENSIONS_ID } from "./extension";

export class Config {
  public config = vscode.workspace.getConfiguration(EXTENSIONS_ID);
  public isHoverVisible: boolean = true;
  public isAfterOnLineVisible: boolean = true;
  public isGetterIconVisible: boolean = true;
  public isBackgroudColorVisible: boolean = true;
  public isAutoComment: boolean = true;

  constructor() {
    this.reload();
  }
  public reload() {
    this.config = vscode.workspace.getConfiguration(EXTENSIONS_ID);
    this.isHoverVisible = this.config.get<boolean>("isHoverVisible", true);
    this.isAfterOnLineVisible = this.config.get<boolean>(
      "isAfterOnLineVisible",
      true,
    );
    this.isGetterIconVisible = this.config.get<boolean>(
      "isGetterIconVisible",
      true,
    );
    this.isBackgroudColorVisible = this.config.get<boolean>(
      "isBackgroudColorVisible",
      true,
    );
    this.isAutoComment = this.config.get<boolean>("isAutoComment", true);
  }
}

export default new Config();
