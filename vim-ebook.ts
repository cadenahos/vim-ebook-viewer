#!/usr/bin/env node

import * as fs from "fs";
import { hideCursor, clearScreen, showCursor, moveTo, RESET } from "./src/utils";
import { initRoot } from "./src/fs";
import { render } from "./src/ui";
import { setupInput } from "./src/input";

export function cleanup() {
  showCursor();
  clearScreen();
  moveTo(1, 1);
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

  hideCursor();
  clearScreen();
  initRoot(dirPath);
  render();
  setupInput();

  process.on("exit", cleanup);
  process.on("SIGTERM", () => { cleanup(); process.exit(0); });
}

main();
