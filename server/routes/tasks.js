const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middleware/auth');

// Get all tasks for a user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const [tasks] = await db.query(
      `SELECT t.*, 
              MAX(d.Duration) as Duration, 
              MAX(d.Time) as Time, 
              GROUP_CONCAT(DISTINCT n.Content SEPARATOR '|') as Notes,
              GROUP_CONCAT(DISTINCT c.ColourName SEPARATOR '|') as Colours,
              MAX(r.ReminderTime) as ReminderTime, 
              MAX(r.Message) as ReminderMessage, 
              MAX(de.Date) as DeadlineDate
       FROM TASK t
       LEFT JOIN DURATION d ON t.TaskID = d.TaskID
       LEFT JOIN NOTES n ON t.TaskID = n.TaskID
       LEFT JOIN COLOUR c ON n.Colour_ID = c.Colour_ID
       LEFT JOIN REMINDER r ON t.TaskID = r.TaskID
       LEFT JOIN DEADLINE de ON r.D_ID = de.D_ID
       WHERE t.UserID = ?
       GROUP BY t.TaskID
       ORDER BY t.TaskID DESC`,
      [userId]
    );
    res.json(tasks);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error fetching tasks' });
  }
});

// Create new task
router.post('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { title, description, priority, category, duration, deadline, reminderTime, notes, colourId } = req.body;

    // Insert task
    const [taskResult] = await db.query(
      'INSERT INTO TASK (UserID, Title, Description, Priority, Task_Category) VALUES (?, ?, ?, ?, ?)',
      [userId, title, description, priority || 'Medium', category]
    );

    const taskId = taskResult.insertId;

    // Insert duration if provided
    if (duration) {
      const hours = Math.floor(duration / 60);
      const minutes = duration % 60;
      const timeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
      await db.query(
        'INSERT INTO DURATION (TaskID, Duration, Time) VALUES (?, ?, ?)',
        [taskId, duration, timeStr]
      );
    }

    // Insert deadline and reminder if provided
    if (deadline) {
      const [deadlineResult] = await db.query(
        'INSERT INTO DEADLINE (Date) VALUES (?)',
        [deadline]
      );
      
      if (reminderTime) {
        await db.query(
          'INSERT INTO REMINDER (TaskID, ReminderTime, Message, D_ID) VALUES (?, ?, ?, ?)',
          [taskId, reminderTime, `Reminder for: ${title}`, deadlineResult.insertId]
        );
      }
    }

    // Insert notes if provided
    if (notes) {
      await db.query(
        'INSERT INTO NOTES (TaskID, Content, Colour_ID) VALUES (?, ?, ?)',
        [taskId, notes, colourId || 1]
      );
    }

    res.status(201).json({ message: 'Task created successfully', taskId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error creating task' });
  }
});

// Update task status
router.patch('/:id/status', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user.userId;

    await db.query(
      'UPDATE TASK SET Status = ? WHERE TaskID = ? AND UserID = ?',
      [status, id, userId]
    );

    res.json({ message: 'Task status updated' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error updating task' });
  }
});

// Update task
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const { title, description, priority, category } = req.body;

    await db.query(
      'UPDATE TASK SET Title = ?, Description = ?, Priority = ?, Task_Category = ? WHERE TaskID = ? AND UserID = ?',
      [title, description, priority, category, id, userId]
    );

    res.json({ message: 'Task updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error updating task' });
  }
});

// Delete task
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    await db.query('DELETE FROM TASK WHERE TaskID = ? AND UserID = ?', [id, userId]);

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error deleting task' });
  }
});

// Get colours for notes
router.get('/colours', authenticateToken, async (req, res) => {
  try {
    const [colours] = await db.query('SELECT * FROM COLOUR');
    res.json(colours);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching colours' });
  }
});

module.exports = router;