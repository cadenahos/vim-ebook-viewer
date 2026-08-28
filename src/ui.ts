import * as path from "path";
import { state, constants } from "./state";
import {
  C_HEADER, BOLD, RESET, C_ROOT, truncate, moveTo, clearLine,
  C_DIM, fg, C_KEY, DIM, C_DIR, C_PDF, C_FILE, C_CURSOR_BG, C_SELECTED
} from "./utils";

export function showStatusMessage(msg: string) {
  state.statusMsg = msg;
  render();
  if (state.statusTimeout) clearTimeout(state.statusTimeout);
  state.statusTimeout = setTimeout(() => {
    state.statusMsg = "";
    render();
  }, 2500);
}

export function renderHeader() {
  moveTo(1, 1);
  clearLine();
  const selectedCount = state.flatList.filter(e => e.selected).length;
  const selectedText = selectedCount > 0 ? `  ${C_SELECTED}(${selectedCount} selected)${RESET}` : "";
  const maxPathLen = Math.max(5, state.termCols - 20 - (selectedCount > 0 ? 15 : 0));
  process.stdout.write(
    `${C_HEADER}${BOLD} 📚 vim-ebook${RESET}  ${C_ROOT}${truncate(state.rootPath, maxPathLen)}${RESET}${selectedText}`
  );
  moveTo(2, 1);
  clearLine();
  process.stdout.write(`${C_DIM}${"─".repeat(Math.max(0, state.termCols - 1))}${RESET}`);
}

export function renderFooter() {
  const row = state.termRows - constants.FOOTER_LINES + 1;
  moveTo(row, 1);
  clearLine();
  process.stdout.write(`${C_DIM}${"─".repeat(Math.max(0, state.termCols - 1))}${RESET}`);
  moveTo(row + 1, 1);
  clearLine();

  if (state.mode === 'delete_confirm') {
    const selectedCount = state.flatList.filter(e => e.selected).length;
    process.stdout.write(`${fg(255, 100, 100)}${BOLD} Delete ${selectedCount} selected item(s)? [y/n]${RESET}`);
  } else if (state.mode === 'move_confirm' && state.moveTarget) {
    const selectedCount = state.flatList.filter(e => e.selected).length;
    const destName = path.basename(state.moveTarget) || '/';
    process.stdout.write(`${fg(100, 255, 100)}${BOLD} Move ${selectedCount} item(s) to '${destName}'? [y/n]${RESET}`);
  } else if (state.statusMsg) {
    process.stdout.write(`${fg(255, 120, 120)} ${truncate(state.statusMsg, state.termCols - 2)}${RESET}`);
  } else {
    const keys = [
      ["j/k", "up/down"],
      ["l/h", "open/close"],
      ["↵", "open file"],
      ["tab", "select"],
      ["d", "delete"],
      ["mv", "move"],
      ["q", "quit"],
    ];
    const parts = keys
      .map(([k, d]) => `${C_KEY}${BOLD}${k}${RESET}${C_DIM} ${d}${RESET}`)
      .join(`  ${C_DIM}·${RESET}  `);
    process.stdout.write(truncate(` ${parts}`, state.termCols - 1));
  }
}

export function renderEntries() {
  const vis = constants.VISIBLE_ROWS;
  const visible = state.flatList.slice(state.scrollOffset, state.scrollOffset + vis);

  for (let i = 0; i < vis; i++) {
    const row = constants.HEADER_LINES + 1 + i;
    moveTo(row, 1);
    clearLine();

    const entry = visible[i];
    if (!entry) continue;

    const isSelected = state.scrollOffset + i === state.cursor;
    const isMarked = entry.selected;

    // indent
    const indent = "  ".repeat(entry.depth);

    // icon + color
    let icon: string;
    let color: string;

    if (entry.isHeader) {
      icon = "★ ";
      color = fg(255, 200, 0); // Gold color for header
    } else if (entry.isRecent) {
      icon = "🕒 ";
      color = C_PDF;
    } else if (entry.depth === 0) {
      icon = "◉ ";
      color = C_ROOT;
    } else if (entry.isDir) {
      icon = entry.expanded ? "▾ " : "▸ ";
      color = C_DIR;
    } else {
      const ext = path.extname(entry.name).toLowerCase();
      if ([".pdf", ".djvu", ".cbz", ".cbr", ".ps", ".eps"].includes(ext)) {
        icon = "  ";
        color = C_PDF;
      } else {
        icon = "  ";
        color = C_FILE;
      }
    }

    if (isMarked) {
      color = C_SELECTED;
      icon = "* " + icon.trim();
      if (icon.length < 2) icon += " ";
    }

    const maxNameLen = Math.max(5, state.termCols - indent.length - icon.length - 4);
    const nameStr = truncate(entry.name, maxNameLen);

    if (isSelected) {
      const printedLen = 1 + indent.length + icon.length + nameStr.length;
      const padLen = Math.max(0, state.termCols - printedLen - 1);
      process.stdout.write(
        `${C_CURSOR_BG} ${indent}${BOLD}${color}${icon}${nameStr}${" ".repeat(padLen)}${RESET}`
      );
    } else {
      process.stdout.write(
        ` ${DIM}${indent}${RESET}${color}${icon}${nameStr}${RESET}`
      );
    }
  }

  // blank out any leftover lines
  for (let i = visible.length; i < vis; i++) {
    moveTo(constants.HEADER_LINES + 1 + i, 1);
    clearLine();
  }
}

export function render() {
  state.termRows = process.stdout.rows || 24;
  state.termCols = process.stdout.columns || 80;
  renderHeader();
  renderEntries();
  renderFooter();
}

