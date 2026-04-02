/**
 * TypingEngine
 *
 * Manages the code display and typing state for one test session.
 * Renders source code as individual character <span> elements and
 * updates their CSS classes (pending / correct / incorrect / cursor)
 * as the user types.
 *
 * All DOM interaction is confined to this class; the rest of the app
 * talks to it through the public API below.
 */
export class TypingEngine {
  /**
   * @param {object} opts
   * @param {HTMLElement} opts.displayEl      - <code> element for character spans
   * @param {HTMLElement} opts.lineNumbersEl  - element for line-number divs
   * @param {function}    opts.onNearEnd      - called when within nearEndThreshold chars of end
   * @param {number}     [opts.nearEndThreshold=60]
   */
  constructor({ displayEl, lineNumbersEl, onNearEnd, nearEndThreshold = 60 }) {
    this.displayEl = displayEl;
    this.lineNumbersEl = lineNumbersEl;
    this.onNearEnd = onNearEnd || (() => {});
    this.nearEndThreshold = nearEndThreshold;

    this.source = '';
    this.typed = [];        // Array of { char, correct } | undefined, indexed by source position
    this.currentIndex = 0;
    this._spans = [];       // Parallel array of span elements
    this._cursorSpan = null;
    this._nearEndFired = false;
    this._appendPending = false;
  }

  // ─── Public API ────────────────────────────────────────────────────────────

  /** Load a fresh snippet, resetting all state. */
  loadSource(content) {
    this.source = content;
    this.typed = new Array(content.length);
    this.currentIndex = 0;
    this._spans = [];
    this._cursorSpan = null;
    this._nearEndFired = false;
    this._appendPending = false;
    this._renderAll();
    // Skip any leading indentation on the very first line
    this._autoSkipLineIndent();
    this._refreshCursor();
  }

  /** Append more source content (called when user nears the end). */
  appendSource(content) {
    const prevLen = this.source.length;
    this.source += content;
    this.typed.length = this.source.length; // extend
    this._renderRange(prevLen, this.source.length);
    this._updateLineNumbers();
    this._nearEndFired = false;
    this._appendPending = false;
    // Replace cursor span reference if it moved
    this._refreshCursor();
  }

  /** Handle a typed character (not backspace). */
  type(char) {
    if (this.currentIndex >= this.source.length) return;

    const expected = this.source[this.currentIndex];
    this.typed[this.currentIndex] = { char, correct: char === expected };
    this._applyState(this.currentIndex);
    this.currentIndex++;
    // After a newline, automatically consume any leading indentation on the new line
    if (char === '\n') this._autoSkipLineIndent();
    // After a space, consume any additional consecutive spaces (alignment padding)
    if (char === ' ') this._autoSkipSpaceRun();
    this._refreshCursor();
    this._scrollToCursor();
    this._checkNearEnd();
  }

  /** Handle backspace. */
  backspace() {
    if (this.currentIndex === 0) return;
    this.currentIndex--;
    this.typed[this.currentIndex] = undefined;
    this._resetSpan(this.currentIndex);
    this._refreshCursor();
    this._scrollToCursor();
  }

  /** Return a snapshot of current typing statistics. */
  getStats() {
    let correctChars = 0;
    for (let i = 0; i < this.currentIndex; i++) {
      if (this.typed[i]?.correct) correctChars++;
    }
    return {
      source: this.source,
      typed: this.typed,
      currentIndex: this.currentIndex,
      correctChars,
      errors: this.currentIndex - correctChars,
    };
  }

  /** Clear everything — call before loading a new snippet. */
  reset() {
    this.source = '';
    this.typed = [];
    this.currentIndex = 0;
    this._spans = [];
    this._cursorSpan = null;
    this._nearEndFired = false;
    this._appendPending = false;
    if (this.displayEl)    this.displayEl.innerHTML = '';
    if (this.lineNumbersEl) this.lineNumbersEl.innerHTML = '';
  }

  // ─── Private helpers ───────────────────────────────────────────────────────

  /**
   * Advance past any run of spaces/tabs at the current position.
   * Called after typing '\n' and on initial load, so the cursor always
   * lands on the first typeable (non-whitespace) character of a line.
   * The skipped characters are marked correct automatically.
   */
  _autoSkipLineIndent() {
    while (
      this.currentIndex < this.source.length &&
      (this.source[this.currentIndex] === ' ' || this.source[this.currentIndex] === '\t')
    ) {
      const ch = this.source[this.currentIndex];
      this.typed[this.currentIndex] = { char: ch, correct: true };
      this._applyState(this.currentIndex);
      this.currentIndex++;
    }
  }

  /**
   * After the user types a single space, consume any additional consecutive
   * spaces at the current position (e.g. alignment padding between tokens).
   * Only skips spaces — tabs are handled exclusively by _autoSkipLineIndent.
   */
  _autoSkipSpaceRun() {
    while (
      this.currentIndex < this.source.length &&
      this.source[this.currentIndex] === ' '
    ) {
      this.typed[this.currentIndex] = { char: ' ', correct: true };
      this._applyState(this.currentIndex);
      this.currentIndex++;
    }
  }

  _renderAll() {
    this.displayEl.innerHTML = '';
    this._spans = [];
    this._renderRange(0, this.source.length);
    this._updateLineNumbers();
    this._refreshCursor();
  }

  _renderRange(start, end) {
    const frag = document.createDocumentFragment();
    for (let i = start; i < end; i++) {
      const ch = this.source[i];
      const span = document.createElement('span');
      span.className = 'char';
      span.textContent = ch; // '\n' and '\t' are preserved by white-space:pre
      if (ch === '\n') span.classList.add('newline');
      frag.appendChild(span);
      this._spans.push(span);
    }
    this.displayEl.appendChild(frag);
  }

  _applyState(index) {
    const span = this._spans[index];
    if (!span) return;
    span.classList.remove('cursor', 'correct', 'incorrect');
    span.classList.add(this.typed[index]?.correct ? 'correct' : 'incorrect');
  }

  _resetSpan(index) {
    const span = this._spans[index];
    if (!span) return;
    span.classList.remove('correct', 'incorrect', 'cursor');
  }

  _refreshCursor() {
    // Remove cursor from old position
    if (this._cursorSpan) {
      this._cursorSpan.classList.remove('cursor');
      this._cursorSpan = null;
    }
    // Place cursor at currentIndex
    const span = this._spans[this.currentIndex];
    if (span) {
      span.classList.add('cursor');
      this._cursorSpan = span;
    }
  }

  _scrollToCursor() {
    if (this._cursorSpan) {
      this._cursorSpan.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  _checkNearEnd() {
    const remaining = this.source.length - this.currentIndex;
    if (!this._nearEndFired && !this._appendPending && remaining <= this.nearEndThreshold) {
      this._nearEndFired = true;
      this._appendPending = true;
      this.onNearEnd();
    }
  }

  _updateLineNumbers() {
    if (!this.lineNumbersEl) return;
    const lineCount = (this.source.match(/\n/g) || []).length + 1;
    this.lineNumbersEl.innerHTML = Array.from(
      { length: lineCount },
      (_, i) => `<div class="line-num">${i + 1}</div>`
    ).join('');
  }
}
