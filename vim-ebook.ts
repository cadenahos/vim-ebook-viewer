#!/usr/bin/env node

import * as fs from "fs";
import { spawn, ChildProcess } from "child_process";
import { hideCursor, clearScreen, showCursor, moveTo, RESET, enterAltScreen, exitAltScreen } from "./src/utils";

let syncProcess: ChildProcess | null = null;
import { initRoot } from "./src/actions";
import { loadRecent } from "./src/fs";
import { render, showStatusMessage } from "./src/ui";
import { writeLog } from "./src/logger";
import { setupInput } from "./src/input";

export function cleanup() {
  if (syncProcess) {
    syncProcess.kill();
  }
  showCursor();
  exitAltScreen();
  process.stdout.write(`${RESET}`);
  if (process.stdin.isTTY) process.stdin.setRawMode(false);
}

function main() {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.error("Usage: vim-ebook <path>");
    process.exit(1);
  }

  const dirPath = args[0];
  if (!fs.existsSync(dirPath)) {
    console.error(`Error: path does not exist: ${dirPath}`);
    process.exit(1);
  }

  const stat = fs.statSync(dirPath);
  if (!stat.isDirectory()) {
    console.error(`Error: not a directory: ${dirPath}`);
    process.exit(1);
  }

  if (dirPath.includes("Biblioteca")) {
    const syncScriptPath = "/Users/juanpablocadena/programming-projects/sync-library-google-drive/src/index.js";
    if (fs.existsSync(syncScriptPath)) {
      writeLog("SYSTEM", `Spawning sync service for ${dirPath}`);
      syncProcess = spawn("node", [syncScriptPath, dirPath], {
        stdio: "pipe",
        detached: false
      });
      
      if (syncProcess.stdout) {
        syncProcess.stdout.on("data", (data) => {
          const msg = data.toString().trim().split('\\n')[0];
          if (msg) {
            writeLog("SYNC", msg);
            showStatusMessage(`Sync: ${msg}`);
          }
        });
      }
      if (syncProcess.stderr) {
        syncProcess.stderr.on("data", (data) => {
          const msg = data.toString().trim().split('\\n')[0];
          if (msg) {
            writeLog("ERROR", msg);
            showStatusMessage(`Sync Error: ${msg}`);
          }
        });
      }
    }
  }

  enterAltScreen();
  hideCursor();
  clearScreen();
  loadRecent();
  initRoot(dirPath);
  render();
  setupInput();

  process.on("exit", cleanup);
  process.on("SIGINT", () => { cleanup(); process.exit(0); });
  process.on("SIGTERM", () => { cleanup(); process.exit(0); });
}

main();
