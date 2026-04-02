import { countCorrectSymbols } from './tokenizer.js';

/**
 * Compute all scoring metrics from the current engine state.
 *
 * @param {object} engine        - TypingEngine instance
 * @param {number} elapsedSecs   - seconds elapsed (use actual elapsed, not integer ticks)
 * @param {string} langId        - language identifier for SPM tokenisation
 * @returns {{ wpm, cpm, spm, accuracy, correctChars, errors }}
 */
export function computeStats(engine, elapsedSecs, langId) {
  const { source, typed, currentIndex } = engine;

  if (currentIndex === 0 || elapsedSecs <= 0) {
    return { wpm: 0, cpm: 0, spm: 0, accuracy: 0, correctChars: 0, errors: 0 };
  }

  let correctChars = 0;
  for (let i = 0; i < currentIndex; i++) {
    if (typed[i]?.correct) correctChars++;
  }

  const errors = currentIndex - correctChars;
  const accuracy = Math.round((correctChars / currentIndex) * 100);
  const minutes = elapsedSecs / 60;
  const cpm = Math.round(correctChars / minutes);
  const wpm = Math.round(cpm / 5);
  const correctSymbols = countCorrectSymbols(source, typed, currentIndex, langId);
  const spm = Math.round(correctSymbols / minutes);

  return { wpm, cpm, spm, accuracy, correctChars, errors };
}
