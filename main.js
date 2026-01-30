const { Plugin, Notice, MarkdownView } = require('obsidian');

/**
 * Outline Selection Copier
 *
 * How it works:
 * - Click a heading in the Outline pane (Obsidian will jump the editor to that heading).
 * - Run the command: "Copy section for current Outline heading".
 * - The plugin copies that heading + everything under it (until the next same-or-higher-level heading).
 *
 * If there is no heading above the cursor, the plugin copies the whole note.
 */
class OutlineSelectionCopier extends Plugin {
  onload() {
    this.addCommand({
      id: 'copy-outline-section',
      name: 'Copy section for current Outline heading',
      callback: async () => {
        const editor = this._getEditorForActiveFile();
        if (!editor) {
          new Notice('No active editor found. Open a markdown note first.');
          return;
        }

        const text = this._getSectionText(editor);

        if (!text || !text.trim()) {
          new Notice('Nothing to copy.');
          return;
        }

        const ok = await this._copyToClipboard(text);
        if (ok) new Notice('Copied section to clipboard.');
        else new Notice('Failed to copy to clipboard.');
      }
    });
  }

  /**
   * Try to find the right editor even if focus is currently in the Outline pane.
   * We:
   * 1) Get the active file
   * 2) Find a markdown leaf whose view is showing that file
   * 3) Fall back to the active markdown view
   */
  _getEditorForActiveFile() {
    const file = this.app.workspace.getActiveFile?.();
    if (file) {
      const mdLeaves = this.app.workspace.getLeavesOfType('markdown');
      for (const leaf of mdLeaves) {
        const view = leaf.view;
        if (view instanceof MarkdownView && view.file && view.file.path === file.path) {
          return view.editor;
        }
      }
    }

    const activeMdView = this.app.workspace.getActiveViewOfType?.(MarkdownView);
    if (activeMdView) return activeMdView.editor;

    // Last-resort: try any markdown leaf
    const anyLeaf = this.app.workspace.getLeavesOfType('markdown')?.[0];
    if (anyLeaf && anyLeaf.view instanceof MarkdownView) return anyLeaf.view.editor;

    return null;
  }

  /**
   * Returns the Markdown section that contains the cursor, where the "section"
   * is defined by the nearest heading at/above the cursor and ends at the next
   * heading of the same or higher level.
   *
   * Headings inside fenced code blocks are ignored.
   */
  _getSectionText(editor) {
    const lineCount = editor.lineCount();
    if (!lineCount || lineCount <= 0) return '';

    const lines = new Array(lineCount);
    for (let i = 0; i < lineCount; i++) lines[i] = editor.getLine(i);

    // Track fenced code blocks so we don't treat "# ..." inside code fences as headings
    const inCode = new Array(lineCount).fill(false);
    let inside = false;
    const fenceRe = /^\s*(```|~~~)/;

    for (let i = 0; i < lineCount; i++) {
      const line = lines[i];
      inCode[i] = inside;
      if (fenceRe.test(line)) inside = !inside;
    }

    const getHeadingLevel = (line) => {
      const m = line.match(/^\s*(#{1,6})\s+(\S.*)$/);
      if (!m) return null;
      return m[1].length;
    };

    const cursor = editor.getCursor();
    const cursorLine = Math.min(Math.max(cursor.line, 0), lineCount - 1);

    // Find the nearest heading at/above the cursor
    let start = -1;
    let level = 0;

    for (let i = cursorLine; i >= 0; i--) {
      if (inCode[i]) continue;
      const lvl = getHeadingLevel(lines[i]);
      if (lvl != null) {
        start = i;
        level = lvl;
        break;
      }
    }

    // If no heading is found, copy the whole note
    if (start === -1) return lines.join('\n');

    // Find the end of the section
    let end = lineCount - 1;
    for (let i = start + 1; i < lineCount; i++) {
      if (inCode[i]) continue;
      const lvl = getHeadingLevel(lines[i]);
      if (lvl != null && lvl <= level) {
        end = i - 1;
        break;
      }
    }

    return lines.slice(start, end + 1).join('\n');
  }

  async _copyToClipboard(text) {
    // 1) Standard clipboard API (works on desktop; may fail depending on context)
    try {
      if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {
      // fall through
    }

    // 2) Obsidian app clipboard (exists in some versions)
    try {
      if (this.app && this.app.clipboard && this.app.clipboard.writeText) {
        this.app.clipboard.writeText(text);
        return true;
      }
    } catch (e) {
      // fall through
    }

    // 3) Electron clipboard (desktop only)
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { clipboard } = require('electron');
      clipboard.writeText(text);
      return true;
    } catch (e) {
      // fall through
    }

    return false;
  }
}

module.exports = OutlineSelectionCopier;
module.exports.default = OutlineSelectionCopier;
