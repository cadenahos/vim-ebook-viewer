import * as fs from "fs";
import * as path from "path";
import { Entry } from "./types";
import { state } from "./state";
import { rebuildFlat } from "./actions";

export function loadChildren(entry: Entry): Entry[] {
  try {
    const items = fs.readdirSync(entry.fullPath, { withFileTypes: true });
    const dirs: Entry[] = [];
    const files: Entry[] = [];

    for (const item of items) {
      if (item.name.startsWith(".")) continue; // skip hidden
      const child: Entry = {
        name: item.name,
        fullPath: path.join(entry.fullPath, item.name),
        isDir: item.isDirectory(),
        depth: entry.depth + 1,
        expanded: false,
        children: null,
        parent: entry,
        selected: false,
      };
      if (item.isDirectory()) dirs.push(child);
      else files.push(child);
    }

    dirs.sort((a, b) => a.name.localeCompare(b.name));
    files.sort((a, b) => a.name.localeCompare(b.name));
    return [...dirs, ...files];
  } catch {
    return [];
  }
}

export function buildFlat(entries: Entry[]): Entry[] {
  const result: Entry[] = [];
  for (const e of entries) {
    result.push(e);
    if (e.isDir && e.expanded && e.children) {
      result.push(...buildFlat(e.children));
    }
  }
  return result;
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
      fs.rmSync(entry.fullPath, { recursive: true, force: true });
    } catch (e) {
      // Ignore errors for now or log them
    }
  }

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
      entry.selected = false;
      if (entry.parent) {
        parentsToReload.add(entry.parent);
      }
    } catch (e: any) {
      state.statusMsg = `Error moving: ${e.message}`;
      state.statusTimeout = setTimeout(() => { state.statusMsg = ""; rebuildFlat(); }, 4000);
    }
  }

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
