import { AppState } from './types';

export const state: AppState = {
  flatList: [],
  cursor: 0,
  scrollOffset: 0,
  termRows: process.stdout.rows || 24,
  termCols: process.stdout.columns || 80,
  rootPath: "",
  rootEntries: [],
  statusMsg: "",
  statusTimeout: null,
  mode: 'normal',
  pendingKeys: "",
  moveTarget: null,
};

export const constants = {
  HEADER_LINES: 3,
  FOOTER_LINES: 2,
  get VISIBLE_ROWS() {
    return state.termRows - this.HEADER_LINES - this.FOOTER_LINES;
  }
};
