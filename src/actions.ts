import { spawn } from "child_process";
import * as path from "path";
import { Entry } from "./types";
import { state, constants } from "./state";
import { buildFlat, loadChildren, deleteSelectedEntries, moveSelectedEntries } from "./fs";
import { render, showStatusMessage } from "./ui";

export function rebuildFlat() {
  state.flatList = buildFlat(state.rootEntries);
  // clamp cursor
  if (state.cursor >= state.flatList.length) {
    state.cursor = Math.max(0, state.flatList.length - 1);
  }
  ensureCursorVisible();
}

export function ensureCursorVisible() {
  const vis = constants.VISIBLE_ROWS;
  if (state.cursor < state.scrollOffset) {
    state.scrollOffset = state.cursor;
  }
  if (state.cursor >= state.scrollOffset + vis) {
    state.scrollOffset = state.cursor - vis + 1;
  }
}

export function moveDown() {
  if (state.cursor < state.flatList.length - 1) {
    state.cursor++;
    ensureCursorVisible();
    render();
  }
}

export function moveUp() {
  if (state.cursor > 0) {
    state.cursor--;
    ensureCursorVisible();
    render();
  }
}

export function openDir(entry: Entry) {
  if (!entry.isDir) return;
  if (entry.children === null) {
    entry.children = loadChildren(entry);
  }
  entry.expanded = true;
  rebuildFlat();
  render();
}

export function closeDir(entry: Entry) {
  if (!entry.isDir) return;

  // If this dir is already closed, go to parent
  if (!entry.expanded) {
    if (entry.parent) {
      // move cursor to parent
      const parentIdx = state.flatList.indexOf(entry.parent);
      if (parentIdx !== -1) state.cursor = parentIdx;
      closeDir(entry.parent);
      return;
    }
  }

  entry.expanded = false;
  rebuildFlat();
  render();
}

export function openFile(entry: Entry) {
  const ext = path.extname(entry.name).toLowerCase();
  if (ext === ".pdf") {
    try {
      // spawn zathura detached
      const child = spawn("zathura", [entry.fullPath], {
        detached: true,
        stdio: "ignore",
      });
      child.unref();
      showStatusMessage(`Opening with zathura: ${entry.name}`);
    } catch {
      showStatusMessage(`ERROR: zathura not found or failed to open file`);
    }
  } else {
    showStatusMessage(`Not a PDF — only .pdf files can be opened`);
  }
}

export function toggleSelection() {
  const entry = state.flatList[state.cursor];
  if (entry && entry.depth > 0 && !entry.isDir) {
    entry.selected = !entry.selected;
    moveDown(); // Auto advance on tab
  }
}

export function promptDelete() {
  const selectedCount = state.flatList.filter(e => e.selected).length;
  if (selectedCount === 0) {
    showStatusMessage("No items selected to delete");
    return;
  }
  state.mode = 'delete_confirm';
  render();
}

export function confirmDelete(confirm: boolean) {
  if (confirm) {
    const selectedCount = state.flatList.filter(e => e.selected).length;
    deleteSelectedEntries();
    showStatusMessage(`Deleted ${selectedCount} item(s)`);
  } else {
    showStatusMessage("Deletion cancelled");
  }
  state.mode = 'normal';
  render();
}

export function promptMove() {
  const selectedCount = state.flatList.filter(e => e.selected).length;
  if (selectedCount === 0) {
    showStatusMessage("No items selected to move");
    return;
  }
  
  const entry = state.flatList[state.cursor];
  if (!entry) return;

  if (!entry.isDir) {
    showStatusMessage("Cursor must be on a directory to move files");
    return;
  }
  
  let destPath = entry.fullPath;
  state.moveTarget = destPath;
  state.mode = 'move_confirm';
  render();
}

export function confirmMove(confirm: boolean) {
  if (confirm && state.moveTarget) {
    const selectedCount = state.flatList.filter(e => e.selected).length;
    moveSelectedEntries(state.moveTarget);
    showStatusMessage(`Moved ${selectedCount} item(s)`);
  } else {
    showStatusMessage("Move cancelled");
  }
  state.mode = 'normal';
  state.moveTarget = null;
  render();
}
