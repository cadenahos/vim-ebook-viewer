export interface Entry {
  name: string;
  fullPath: string;
  isDir: boolean;
  depth: number;
  expanded: boolean;
  children: Entry[] | null; // null = not loaded yet
  parent: Entry | null;
  selected?: boolean;
  isRecent?: boolean;
  isHeader?: boolean;
}

export type AppMode = 'normal' | 'delete_confirm' | 'move_confirm';

export interface AppState {
  recentFiles: { name: string; fullPath: string }[];
  recentExpanded: boolean;
  flatList: Entry[];
  cursor: number;
  scrollOffset: number;
  termRows: number;
  termCols: number;
  rootPath: string;
  rootEntries: Entry[];
  statusMsg: string;
  statusTimeout: ReturnType<typeof setTimeout> | null;
  mode: AppMode;
  pendingKeys: string;
  moveTarget: string | null;
}
