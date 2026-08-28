import { spawn } from "child_process";
import * as path from "path";
import * as fs from "fs";
import { Entry } from "./types";
import { state, constants } from "./state";
import { buildFlat, loadChildren, saveRecent } from "./fs";
import { render, showStatusMessage } from "./ui";
import { writeLog } from "./logger";

export const SUPPORTED_EXTENSIONS = new Set([".pdf", ".djvu", ".cbz", ".cbr", ".ps", ".eps"]);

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
  if (entry.isHeader) {
    state.recentExpanded = true;
  } else {
    if (entry.children === null) {
      entry.children = loadChildren(entry);
    }
    entry.expanded = true;
  }
  rebuildFlat();
  render();
}

export function closeDir(entry: Entry) {
  if (!entry.isDir) return;

  if (entry.isHeader) {
    state.recentExpanded = false;
  } else {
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
  }

  rebuildFlat();
  render();
}

export function openFile(entry: Entry) {
  if (!fs.existsSync(entry.fullPath)) {
    showStatusMessage(`ERROR: File not found: ${entry.name}`);
    if (entry.isRecent) {
      state.recentFiles = state.recentFiles.filter(f => f.fullPath !== entry.fullPath);
      saveRecent();
      rebuildFlat();
    }
    return;
  }

  const ext = path.extname(entry.name).toLowerCase();
  if (SUPPORTED_EXTENSIONS.has(ext)) {
    try {
      // spawn zathura detached
      const child = spawn("zathura", [entry.fullPath], {
        detached: true,
        stdio: "ignore",
      });
      child.on("error", (err) => {
        writeLog("ERROR", `Failed to launch zathura: ${err.message}`);
        showStatusMessage(`ERROR: Failed to launch zathura (${err.message})`);
      });
      child.unref();
      showStatusMessage(`Opening with zathura: ${entry.name}`);

      // Add to recent files
      state.recentFiles = state.recentFiles.filter(f => f.fullPath !== entry.fullPath);
      state.recentFiles.unshift({ name: entry.name, fullPath: entry.fullPath });
      if (state.recentFiles.length > 5) {
        state.recentFiles = state.recentFiles.slice(0, 5);
      }
      saveRecent();
      rebuildFlat();
    } catch (e: any) {
      writeLog("ERROR", `Exception launching zathura: ${e?.message || e}`);
      showStatusMessage(`ERROR: zathura not found or failed to open file`);
    }
  } else {
    showStatusMessage(`Unsupported format (${ext || "no extension"})`);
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

export function initRoot(dirPath: string) {
  state.rootPath = path.resolve(dirPath);
  const rootEntry: Entry = {
    name: path.basename(state.rootPath),
    fullPath: state.rootPath,
    isDir: true,
    depth: 0,
    expanded: true,
    children: null,
    parent: null,
    selected: false,
  };
  rootEntry.children = loadChildren(rootEntry);
  state.rootEntries = [rootEntry];
  rebuildFlat();
}

export function deleteSelectedEntries() {
  const toDelete = state.flatList.filter(e => e.selected);
  for (const entry of toDelete) {
    try {
      if (entry.fullPath) {
        fs.rmSync(entry.fullPath, { recursive: true, force: true });
        // Also remove from recent
        state.recentFiles = state.recentFiles.filter(f => f.fullPath !== entry.fullPath);
      }
    } catch (e) {
      // Ignore errors for now or log them
    }
  }
  saveRecent();

  // Reload the children of the parents of the deleted items
  const parentsToReload = new Set<Entry>();
  for (const entry of toDelete) {
    if (entry.parent) {
      parentsToReload.add(entry.parent);
    }
  }

  for (const parent of parentsToReload) {
    parent.children = loadChildren(parent);
  }

  rebuildFlat();
}

export function moveSelectedEntries(destPath: string) {
  const toMove = state.flatList.filter(e => e.selected);
  const parentsToReload = new Set<Entry>();

  for (const entry of toMove) {
    try {
      const targetPath = path.join(destPath, entry.name);
      fs.renameSync(entry.fullPath, targetPath);
      
      // Update recent files path
      state.recentFiles = state.recentFiles.map(f => {
        if (f.fullPath === entry.fullPath) {
          return { ...f, fullPath: targetPath };
        }
        return f;
      });

      entry.selected = false;
      if (entry.parent) {
        parentsToReload.add(entry.parent);
      }
    } catch (e: any) {
      state.statusMsg = `Error moving: ${e.message}`;
      state.statusTimeout = setTimeout(() => { state.statusMsg = ""; rebuildFlat(); }, 4000);
    }
  }
  saveRecent();

  for (const parent of parentsToReload) {
    parent.children = loadChildren(parent);
  }

  // Also try to find the destination directory entry and reload it
  const destEntry = state.flatList.find(e => e.fullPath === destPath);
  if (destEntry && destEntry.children !== null) {
    destEntry.children = loadChildren(destEntry);
  }

  rebuildFlat();
}
