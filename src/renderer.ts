import { ipcRenderer } from 'electron';
import * as path from 'path';
import { state, constants } from './state';
import { initRoot } from './fs';
import {
  moveDown, moveUp, openDir, closeDir,
  toggleSelection, promptDelete, confirmDelete, ensureCursorVisible,
  promptMove, confirmMove
} from './actions';

// UI Elements
const headerPathEl = document.getElementById('root-path')!;
const entriesEl = document.getElementById('entries')!;
const footerEl = document.getElementById('footer')!;
const pdfViewer = document.getElementById('pdf-viewer') as HTMLIFrameElement;
const emptyState = document.getElementById('empty-state')!;

// --- Render Logic ---

export function renderHeader() {
  const selectedCount = state.flatList.filter(e => e.selected).length;
  const selText = selectedCount > 0 ? `<span style="color: var(--color-selected)"> (${selectedCount} selected)</span>` : '';
  headerPathEl.innerHTML = `${state.rootPath}${selText}`;
}

export function renderEntries() {
  entriesEl.innerHTML = '';
  
  // We don't need VISIBLE_ROWS in the DOM, we can render all and scroll, 
  // but let's stick to the windowing logic or just render all since the DOM handles scrolling natively.
  // Actually, rendering all flatList is much better in DOM!
  // Let's render all items and just scroll the active element into view.
  
  state.flatList.forEach((entry, i) => {
    const isSelectedCursor = i === state.cursor;
    const isMarked = entry.selected;
    
    const row = document.createElement('div');
    row.className = `entry-row ${isSelectedCursor ? 'cursor' : ''} ${isMarked ? 'selected' : ''}`;
    row.style.paddingLeft = `${16 + entry.depth * 20}px`;
    
    // Icon
    const iconSpan = document.createElement('span');
    iconSpan.className = 'entry-icon';
    let iconStr = '';
    
    if (entry.depth === 0) {
      iconStr = '◉';
      iconSpan.classList.add('color-root');
    } else if (entry.isDir) {
      iconStr = entry.expanded ? '▾' : '▸';
      iconSpan.classList.add('color-dir');
    } else {
      const ext = path.extname(entry.name).toLowerCase();
      if (ext === '.pdf') {
        iconStr = '📄';
        iconSpan.classList.add('color-pdf');
      } else {
        iconStr = '📄';
        iconSpan.classList.add('color-file');
      }
    }
    
    if (isMarked) {
      iconStr = '* ' + iconStr;
      iconSpan.classList.add('color-selected');
    }
    
    iconSpan.innerText = iconStr;
    row.appendChild(iconSpan);
    
    // Name
    const nameSpan = document.createElement('span');
    nameSpan.className = 'entry-name';
    nameSpan.innerText = entry.name;
    if (isMarked) nameSpan.classList.add('color-selected');
    else if (entry.depth === 0) nameSpan.classList.add('color-root');
    else if (entry.isDir) nameSpan.classList.add('color-dir');
    else {
      const ext = path.extname(entry.name).toLowerCase();
      if (ext === '.pdf') nameSpan.classList.add('color-pdf');
      else nameSpan.classList.add('color-file');
    }
    row.appendChild(nameSpan);
    
    if (isSelectedCursor) {
      // scroll into view
      setTimeout(() => {
        row.scrollIntoView({ block: 'nearest' });
      }, 0);
    }
    
    entriesEl.appendChild(row);
  });
}

export function renderFooter() {
  if (state.mode === 'delete_confirm') {
    const selectedCount = state.flatList.filter(e => e.selected).length;
    footerEl.innerHTML = `<span class="footer-msg msg-danger">Delete ${selectedCount} selected item(s)? [y/n]</span>`;
  } else if (state.mode === 'move_confirm' && state.moveTarget) {
    const selectedCount = state.flatList.filter(e => e.selected).length;
    const destName = path.basename(state.moveTarget) || '/';
    footerEl.innerHTML = `<span class="footer-msg msg-success">Move ${selectedCount} item(s) to '${destName}'? [y/n]</span>`;
  } else if (state.statusMsg) {
    footerEl.innerHTML = `<span class="footer-msg msg-danger">${state.statusMsg}</span>`;
  } else {
    footerEl.innerHTML = `
      <div class="footer-keys">
        <span><span class="key">j/k</span> <span class="desc">up/down</span></span>
        <span><span class="key">l/h</span> <span class="desc">open/close</span></span>
        <span><span class="key">↵</span> <span class="desc">open file</span></span>
        <span><span class="key">tab</span> <span class="desc">select</span></span>
        <span><span class="key">d</span> <span class="desc">delete</span></span>
        <span><span class="key">mv</span> <span class="desc">move</span></span>
      </div>
    `;
  }
}

export function render() {
  renderHeader();
  renderEntries();
  renderFooter();
}

// Override showStatusMessage globally so actions.ts can call it
// In a clean architecture we'd pass this, but we can just attach it to window
(window as any).showStatusMessage = (msg: string) => {
  state.statusMsg = msg;
  render();
  if (state.statusTimeout) clearTimeout(state.statusTimeout);
  state.statusTimeout = setTimeout(() => {
    state.statusMsg = "";
    render();
  }, 2500);
};

// Init & Welcome Overlay
const welcomeOverlay = document.getElementById('welcome-overlay')!;
const btnSelectLib = document.getElementById('btn-select-lib')!;

// Don't accept keyboard input until initialized
let isInitialized = false;

window.addEventListener('keydown', (e: KeyboardEvent) => {
  if (!isInitialized) return;
  // Prevent scrolling the sidebar with arrows/space
  if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();

  if (state.mode === 'delete_confirm') {
    if (e.key === 'y') confirmDelete(true);
    else if (e.key === 'n' || e.key === 'Escape') confirmDelete(false);
    return;
  }

  if (state.mode === 'move_confirm') {
    if (e.key === 'y') confirmMove(true);
    else if (e.key === 'n' || e.key === 'Escape') confirmMove(false);
    return;
  }

  const entry = state.flatList[state.cursor];
  if (!entry) return;

  if (state.pendingKeys === 'm' && e.key === 'v') {
    state.pendingKeys = '';
    promptMove();
    return;
  }

  if (e.key === 'm') {
    state.pendingKeys = 'm';
    return;
  } else {
    state.pendingKeys = '';
  }

  if (e.key === 'j' || e.key === 'ArrowDown') {
    moveDown();
  } else if (e.key === 'k' || e.key === 'ArrowUp') {
    moveUp();
  } else if (e.key === 'l' || e.key === 'ArrowRight') {
    if (entry.isDir) openDir(entry);
  } else if (e.key === 'h' || e.key === 'ArrowLeft') {
    if (entry.isDir) closeDir(entry);
    else if (entry.parent) {
      const parentIdx = state.flatList.indexOf(entry.parent);
      if (parentIdx !== -1) state.cursor = parentIdx;
      closeDir(entry.parent);
    }
  } else if (e.key === 'Enter') {
    if (!entry.isDir) {
      const ext = path.extname(entry.name).toLowerCase();
      if (ext === ".pdf") {
        try {
          const { spawn } = require('child_process');
          const child = spawn("zathura", [entry.fullPath], {
            detached: true,
            stdio: "ignore",
          });
          child.unref();
          
          emptyState.style.display = 'block';
          emptyState.innerHTML = `
            <div class="icon">🚀</div>
            <h2>Opened in Zathura</h2>
            <p>${entry.name}</p>
          `;
          pdfViewer.style.opacity = '0';
        } catch {
          (window as any).showStatusMessage("ERROR: Failed to open zathura");
        }
      } else {
        (window as any).showStatusMessage("Only PDF files are supported");
      }
    } else {
      if (entry.expanded) closeDir(entry);
      else openDir(entry);
    }
  } else if (e.key === 'Tab') {
    e.preventDefault();
    toggleSelection();
  } else if (e.key === 'd') {
    promptDelete();
  } else if (e.key === 'g') {
    state.cursor = 0;
    render();
  } else if (e.key === 'G') {
    state.cursor = state.flatList.length - 1;
    render();
  }
});

btnSelectLib.addEventListener('click', async () => {
  const dirPath = await ipcRenderer.invoke('dialog:openDirectory');
  if (dirPath) {
    welcomeOverlay.style.display = 'none';
    isInitialized = true;
    initRoot(dirPath);
    render();
  }
});
