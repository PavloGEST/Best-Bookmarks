import * as vscode from "vscode";

export const hexToRgba = (hex: string, alpha: number) =>
  `rgba(${((m) => m.map((v) => parseInt(v, 16)))(hex.replace("#", "").match(/.{1,2}/g)!)},${alpha})`;

export const selectionsOverlap = (
  a: vscode.Selection,
  b: vscode.Selection,
): boolean => {
  return a.start.line <= b.end.line && b.start.line <= a.end.line;
};
