// ─── ANSI helpers ─────────────────────────────────────────────────────────────

export const ESC = "\x1b[";
export const RESET = "\x1b[0m";
export const BOLD = "\x1b[1m";
export const DIM = "\x1b[2m";
export const REVERSE = "\x1b[7m";

export const fg = (r: number, g: number, b: number) => `\x1b[38;2;${r};${g};${b}m`;
export const bg = (r: number, g: number, b: number) => `\x1b[48;2;${r};${g};${b}m`;

// Palette
export const C_DIR = fg(100, 180, 255);    // soft blue
export const C_PDF = fg(255, 140, 80);     // warm orange
export const C_FILE = fg(200, 200, 200);   // light grey
export const C_CURSOR_BG = bg(40, 50, 70);
export const C_HEADER = fg(120, 220, 160); // mint green
export const C_DIM = fg(90, 90, 110);
export const C_KEY = fg(255, 200, 80);     // gold
export const C_ROOT = fg(255, 255, 160);   // yellow
export const C_SELECTED = fg(255, 100, 100); // red for selected

export function clearScreen() {
  process.stdout.write("\x1b[2J\x1b[H");
}

export function moveTo(row: number, col: number) {
  process.stdout.write(`${ESC}${row};${col}H`);
}

export function hideCursor() {
  process.stdout.write("\x1b[?25l");
}

export function showCursor() {
  process.stdout.write("\x1b[?25h");
}

export function clearLine() {
  process.stdout.write("\x1b[2K");
}

export function enterAltScreen() {
  process.stdout.write("\x1b[?1049h");
}

export function exitAltScreen() {
  process.stdout.write("\x1b[?1049l");
}

export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 1) + "…";
}
