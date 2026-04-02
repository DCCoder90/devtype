# dev.type

A typing test for software engineers. Instead of random words or lorem ipsum, you type actual source code from real programs.

## Languages

- Python
- JavaScript
- Go
- C# (.NET)

## How it works

Pick a language, click Start, then start typing when you're ready. The 60-second timer begins on your first keystroke. When time's up you get your WPM, CPM, SPM (symbols per minute — compiler tokens, not characters), and accuracy.

A few quality of life things are built in: leading indentation on each line is auto-skipped, and if there are multiple spaces between tokens (like alignment padding) you only need to type one space. If you run out of snippet before the timer ends, the next one loads automatically.

## Setup

Requires Node.js.

```bash
npm install
npm start
```

Then open http://localhost:3000.

## Adding content

To add a new snippet, drop a file in `snippets/<language>/`. That's it.

To add a new language, create a folder under `snippets/` and add an entry to `snippets/languages.json` with the language id, display name, file extension, and a hex color.

## Scoring

| Metric | What it measures |
|--------|-----------------|
| WPM | Correct characters ÷ 5 ÷ minutes |
| CPM | Correct characters ÷ minutes |
| SPM | Compiler tokens correctly typed ÷ minutes |
| Accuracy | Correct characters ÷ total characters typed |

SPM counts keywords, identifiers, operators, literals, and punctuation — whitespace and comments don't count.
