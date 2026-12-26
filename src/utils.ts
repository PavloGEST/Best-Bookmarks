import * as path from "path";
import * as vscode from "vscode";

export const hexToRgba = (hex: string, alpha: number) =>
  `rgba(${((m) => m.map((v) => parseInt(v, 16)))(hex.replace("#", "").match(/.{1,2}/g)!)},${alpha})`;

export const selectionsOverlap = (
  a: vscode.Selection,
  b: vscode.Selection,
): boolean => {
  return a.start.line <= b.end.line && b.start.line <= a.end.line;
};

type TextChange = Pick<
  vscode.TextDocumentContentChangeEvent,
  "range" | "text"
>;

const shiftPosition = (
  pos: vscode.Position,
  { range, text }: TextChange,
  isEnd: boolean,
): vscode.Position => {
  const { start, end } = range;
  const inserted = text.split("\n");
  const addedLines = inserted.length - 1;

  if (pos.isBefore(start)) return pos;
  if (pos.isEqual(start) && start.isEqual(end)) {
    // Text typed at the edge: only a line break above moves the start
    if (isEnd || addedLines === 0) return pos;
  }

  if (pos.isBefore(end)) {
    // The position was inside replaced text: keep the line if it still exists
    const lastLine = start.line + addedLines;
    return pos.line <= lastLine ? pos : new vscode.Position(lastLine, 0);
  }

  const line = pos.line + addedLines - (end.line - start.line);
  if (pos.line !== end.line) return new vscode.Position(line, pos.character);

  const lastLength = inserted[addedLines].length;
  const base = addedLines === 0 ? start.character + lastLength : lastLength;
  return new vscode.Position(line, base + pos.character - end.character);
};

/** Returns the selection as it should be after the text change is applied. */
export const shiftSelection = (
  sel: vscode.Selection,
  change: TextChange,
): vscode.Selection => {
  const start = shiftPosition(sel.start, change, false);
  const end = shiftPosition(sel.end, change, true);
  return new vscode.Selection(start, end.isBefore(start) ? start : end);
};

const lineBreaks = (text: string) => text.split("\n").length - 1;

/** True when the change deletes the whole selection together with its line. */
export const isRemovedBy = (
  sel: vscode.Selection,
  { range, text }: TextChange,
): boolean =>
  text === "" &&
  range.start.line !== range.end.line &&
  !sel.start.isBefore(range.start) &&
  !range.end.isBefore(sel.end) &&
  sel.start.isBefore(range.end);

/** True when the change inserts exactly as many lines as `lines`, replacing nothing. */
export const insertsLines = (
  { range, text }: TextChange,
  lines: number,
): boolean => range.start.isEqual(range.end) && lineBreaks(text) === lines;

/**
 * "Move Line" deletes a line and inserts it elsewhere in a single edit.
 * Returns where the selection ends up, or undefined if it was simply deleted.
 */
export const findMovedSelection = (
  sel: vscode.Selection,
  removal: TextChange,
  changes: readonly TextChange[],
): vscode.Selection | undefined => {
  const { start, end } = removal.range;
  const lines = end.line - start.line;
  const target = changes.find((c) => c !== removal && insertsLines(c, lines));
  if (!target) return undefined;

  const firstRemoved = start.line + (start.character > 0 ? 1 : 0);
  const at = target.range.start;
  const firstInserted =
    at.line +
    (/^\r?\n/.test(target.text) ? 1 : 0) -
    (start.isBefore(at) ? lines : 0);
  const delta = firstInserted - firstRemoved;
  return new vscode.Selection(
    new vscode.Position(sel.start.line + delta, sel.start.character),
    new vscode.Position(sel.end.line + delta, sel.end.character),
  );
};

/** True when `filePath` is `parent` itself or lies somewhere inside it. */
export const isInside = (parent: string, filePath: string): boolean => {
  const relative = path.relative(parent, filePath);
  return (
    relative !== ".." &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
};
