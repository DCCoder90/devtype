const express = require('express');

const router = express.Router();

// Stub — wire up to a database when user accounts are added
router.post('/', (req, res) => {
  // TODO: validate and persist score
  res.status(201).json({ message: 'Score recorded' });
});

router.get('/', (_req, res) => {
  // TODO: return leaderboard / user scores
  res.json([]);
});

module.exports = router;
