const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middleware/auth');

// Get random inspiration quote
router.get('/random', authenticateToken, async (req, res) => {
  try {
    const [quotes] = await db.query(
      'SELECT * FROM INSPIRATION ORDER BY RAND() LIMIT 1'
    );
    res.json(quotes[0] || { Quote: 'Stay productive!' });
  } catch (error) {
    res.status(500).json({ error: 'Error fetching inspiration' });
  }
});

// Get user's quotes
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const [quotes] = await db.query(
      'SELECT * FROM INSPIRATION WHERE UserID = ?',
      [userId]
    );
    res.json(quotes);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching quotes' });
  }
});

// Add new quote
router.post('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { quote } = req.body;

    await db.query(
      'INSERT INTO INSPIRATION (UserID, Quote) VALUES (?, ?)',
      [userId, quote]
    );

    res.status(201).json({ message: 'Quote added successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Error adding quote' });
  }
});

module.exports = router;