import * as readline from "readline";
import { state } from "./state";
import { cleanup } from "../vim-ebook";
import {
  moveDown, moveUp, openDir, closeDir, openFile,
  toggleSelection, promptDelete, confirmDelete, ensureCursorVisible,
  promptMove, confirmMove
} from "./actions";
import { render } from "./ui";
import { clearScreen } from "./utils";

export function setupInput() {
  readline.emitKeypressEvents(process.stdin);
  if (process.stdin.isTTY) process.stdin.setRawMode(true);

  process.stdin.on("keypress", (_str, key) => {
    if (!key) return;

    // quit
    if (key.name === "q" || (key.ctrl && key.name === "c")) {
      cleanup();
      process.exit(0);
    }

    if (state.mode === 'delete_confirm') {
      if (key.name === 'y') {
        confirmDelete(true);
      } else if (key.name === 'n' || key.name === 'escape') {
        confirmDelete(false);
      }
      return;
    }

    if (state.mode === 'move_confirm') {
      if (key.name === 'y') {
        confirmMove(true);
      } else if (key.name === 'n' || key.name === 'escape') {
        confirmMove(false);
      }
      return;
    }

    const entry = state.flatList[state.cursor];
    if (!entry) return;

    // Handle multi-key sequences like 'mv'
    if (state.pendingKeys === 'm' && key.name === 'v') {
      state.pendingKeys = '';
      promptMove();
      return;
    }

    if (key.name === "m") {
      state.pendingKeys = 'm';
      return; // wait for next key
    } else {
      state.pendingKeys = ''; // reset sequence if any other key is pressed
    }

    if (key.name === "j" || key.name === "down") {
      moveDown();
    } else if (key.name === "k" || key.name === "up") {
      moveUp();
    } else if (key.name === "l" || key.name === "right") {
      if (entry.isDir) openDir(entry);
    } else if (key.name === "h" || key.name === "left") {
      if (entry.isDir) closeDir(entry);
      else if (entry.parent) {
        const parentIdx = state.flatList.indexOf(entry.parent);
        if (parentIdx !== -1) state.cursor = parentIdx;
        closeDir(entry.parent);
      }
    } else if (key.name === "return" || key.name === "enter") {
      if (!entry.isDir) openFile(entry);
      else {
        // toggle
        if (entry.expanded) closeDir(entry);
        else openDir(entry);
      }
    } else if (key.name === "tab") {
      toggleSelection();
    } else if (key.name === "d") {
      promptDelete();
    } else if (key.name === "g") {
      state.cursor = 0;
      ensureCursorVisible();
      render();
    } else if (key.name === "G") {
      state.cursor = state.flatList.length - 1;
      ensureCursorVisible();
      render();
    }
  });

  // resize
  process.stdout.on("resize", () => {
    state.termRows = process.stdout.rows || 24;
    state.termCols = process.stdout.columns || 80;
    ensureCursorVisible();
    clearScreen();
    render();
  });
}
