const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/languages', (_req, res) => {
  res.json(require('./snippets/languages.json'));
});

app.use('/api/snippets', require('./routes/snippets'));
app.use('/api/scores', require('./routes/scores'));

app.listen(PORT, () => {
  console.log(`Dev Typing Test running at http://localhost:${PORT}`);
});
