# Outline Selection Copier (Obsidian plugin)

This tiny plugin adds one command:

- **Copy section for current Outline heading**

## How to use

1. Open a note.
2. In the **Outline** pane, click the heading you want.
   - Obsidian jumps your cursor to that heading.
3. Run the command (Command Palette) or bind it to a hotkey.
4. The plugin copies:
   - the heading line you clicked **plus**
   - everything under it
   - up to (but not including) the next heading of the **same or higher** level.

If your note has no headings above your cursor, it copies the whole note.

## Install (manual)

1. Download the zip and unzip it.
2. Put the folder here:

- `YourVault/.obsidian/plugins/outline-selection-copier/`

3. Inside that folder you should have:
   - `manifest.json`
   - `main.js`
   - `styles.css`

4. In Obsidian:
   - Settings → Community plugins → **Enable** “Outline Selection Copier”.

## Notes / limitations

- Obsidian’s Outline pane doesn’t officially expose a “multi-select headings” API.
  This plugin copies the **section at the editor cursor**, which matches the heading you clicked in Outline.
- Headings inside fenced code blocks (``` or ~~~) are ignored.
