# vim-ebook

`vim-ebook` is a terminal-based file explorer and book viewer designed to help you quickly navigate, organize, and open your PDF library using Vim-like keybindings.

## Features

- **Vim-like Navigation**: Navigate your directories rapidly using `j`, `k`, `h`, `l`.
- **Zathura Integration**: Easily open `.pdf` files directly into `zathura` without blocking the terminal.
- **File Organization**: Multi-select files and delete or move them with built-in `y/n` confirmation prompts.
- **Lightweight & Fast**: Built with pure Node.js and TypeScript.

## Installation & Setup

1. Make sure you have [Node.js](https://nodejs.org/) installed.
2. Clone this repository or download the source code.
3. Install the dependencies (if any) and build the project:

```bash
npm install
npm run build
```

4. You can start the tool by running:

```bash
npm start /path/to/your/library
```
*(Optionally, you can use `npm link` to install the `vim-ebook` command globally.)*

## Keybindings

| Key | Action |
| --- | --- |
| `j` / `Down` | Move cursor down |
| `k` / `Up` | Move cursor up |
| `l` / `Right`| Open a directory |
| `h` / `Left` | Close a directory, or go up to parent directory |
| `Enter` / `↵`| Open a `.pdf` file (using `zathura`), or toggle directory expansion |
| `g` | Jump to the top of the list |
| `G` | Jump to the bottom of the list |
| `Tab` | Toggle selection for the current file (auto-advances downwards) |
| `d` | Delete all currently selected items (requires `y/n` confirmation) |
| `m` then `v` | Move all selected files *into the directory currently highlighted by your cursor* (requires `y/n` confirmation) |
| `q` / `Ctrl+C`| Quit the application |

## Workflow Examples

### Deleting Books
1. Press `Tab` on files you wish to delete. You will see a red `*` mark.
2. Press `d`.
3. Press `y` to confirm deletion.

### Moving Books
1. Select the books you want to move by pressing `Tab` on each one.
2. Navigate (`j`/`k`) to the destination **folder** where you want to move them.
3. Your cursor must be resting exactly on the target folder.
4. Type `mv` (press `m` then `v`).
5. Press `y` to confirm the move.

## Requirements

- Designed to work on Unix-like systems (macOS, Linux).
- Requires `zathura` to be installed on your system if you want to open PDF files.
