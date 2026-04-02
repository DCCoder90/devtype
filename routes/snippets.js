const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();
const SNIPPETS_DIR = path.join(__dirname, '..', 'snippets');

/**
 * Scan a language directory for snippet entries.
 * Supports two layouts:
 *   - Flat:  snippets/<lang>/01.py  (id = "01")
 *   - Subdir: snippets/<lang>/01/main.go  (id = "01", first file in subdir used)
 */
function getSnippetEntries(lang) {
  const dir = path.join(SNIPPETS_DIR, lang);
  try {
    const entries = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.endsWith('.json')) continue;
      if (entry.isFile()) {
        entries.push({
          id: path.basename(entry.name, path.extname(entry.name)),
          relPath: entry.name,
        });
      } else if (entry.isDirectory()) {
        const subdir = path.join(dir, entry.name);
        const first = fs.readdirSync(subdir, { withFileTypes: true })
          .find(e => e.isFile() && !e.name.endsWith('.json'));
        if (first) {
          entries.push({
            id: entry.name,
            relPath: path.join(entry.name, first.name),
          });
        }
      }
    }
    return entries.sort((a, b) => a.id.localeCompare(b.id));
  } catch {
    return [];
  }
}

function loadSnippet(lang, { id, relPath }) {
  const filepath = path.join(SNIPPETS_DIR, lang, relPath);
  const content = fs.readFileSync(filepath, 'utf8')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
  return { id, content };
}

function pickRandom(entries, excludeId) {
  const pool = excludeId
    ? entries.filter(e => e.id !== excludeId)
    : entries;
  const candidates = pool.length ? pool : entries;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

router.get('/:lang/random', (req, res) => {
  const { lang } = req.params;
  const entries = getSnippetEntries(lang);
  if (!entries.length) return res.status(404).json({ error: `Language "${lang}" not found` });
  res.json(loadSnippet(lang, pickRandom(entries)));
});

router.get('/:lang/next', (req, res) => {
  const { lang } = req.params;
  const { exclude } = req.query;
  const entries = getSnippetEntries(lang);
  if (!entries.length) return res.status(404).json({ error: `Language "${lang}" not found` });
  res.json(loadSnippet(lang, pickRandom(entries, exclude)));
});

module.exports = router;
