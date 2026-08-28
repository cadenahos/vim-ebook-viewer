import * as fs from "fs";
import * as path from "path";
import { Entry } from "./types";
import { state } from "./state";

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

const RECENT_FILES_CACHE = path.join(process.env.HOME || process.env.USERPROFILE || ".", ".vim-ebook-recent.json");

export function loadRecent() {
  try {
    if (fs.existsSync(RECENT_FILES_CACHE)) {
      state.recentFiles = JSON.parse(fs.readFileSync(RECENT_FILES_CACHE, "utf8"));
      if (state.recentFiles.length > 5) {
        state.recentFiles = state.recentFiles.slice(0, 5);
      }
    }
  } catch (e) {
    state.recentFiles = [];
  }
}

export function saveRecent() {
  try {
    fs.writeFileSync(RECENT_FILES_CACHE, JSON.stringify(state.recentFiles), "utf8");
  } catch (e) {}
}

export function buildFlat(entries: Entry[]): Entry[] {
  const result: Entry[] = [];

  // Add Latest section if available (only at the top level)
  if (state.recentFiles.length > 0) {
    const latestHeader: Entry = {
      name: "LATEST",
      fullPath: "",
      isDir: true,
      depth: 0,
      expanded: state.recentExpanded,
      children: [], // will be set below
      parent: null,
      isHeader: true,
    };
    latestHeader.children = state.recentFiles.map(rf => ({
      name: rf.name,
      fullPath: rf.fullPath,
      isDir: false,
      depth: 1,
      expanded: false,
      children: null,
      parent: latestHeader,
      isRecent: true,
    }));
    result.push(latestHeader);
    if (latestHeader.expanded) {
      result.push(...latestHeader.children!);
    }
  }

  function flatten(list: Entry[]): Entry[] {
    const flat: Entry[] = [];
    for (const e of list) {
      flat.push(e);
      if (e.isDir && e.expanded && e.children) {
        flat.push(...flatten(e.children));
      }
    }
    return flat;
  }

  result.push(...flatten(entries));
  return result;
}
