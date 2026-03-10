const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Get all habits
app.get('/api/habits', (req, res) => {
  try {
    const habits = db.getAllHabits();
    res.json(habits);
  } catch (e) {
    console.error('Error getting habits:', e);
    res.status(500).json({ error: 'Failed to get habits' });
  }
});

// Create new habit
app.post('/api/habits', (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }
  
  const id = 'habit_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  
  try {
    const habit = db.createHabit(id, name.trim());
    res.status(201).json(habit);
  } catch (e) {
    console.error('Error creating habit:', e);
    res.status(500).json({ error: 'Failed to create habit' });
  }
});

// Delete habit
app.delete('/api/habits/:id', (req, res) => {
  const { id } = req.params;
  
  try {
    db.deleteHabit(id);
    res.json({ success: true });
  } catch (e) {
    console.error('Error deleting habit:', e);
    res.status(500).json({ error: 'Failed to delete habit' });
  }
});

// Toggle habit for today
app.post('/api/habits/:id/toggle', (req, res) => {
  const { id } = req.params;
  const today = new Date().toISOString().split('T')[0];
  
  try {
    const isCompleted = db.toggleHabit(id, today);
    res.json({ isCompleted });
  } catch (e) {
    console.error('Error toggling habit:', e);
    res.status(500).json({ error: 'Failed to toggle habit' });
  }
});

// Get stats
app.get('/api/stats', (req, res) => {
  try {
    const stats = db.getStats();
    res.json(stats);
  } catch (e) {
    console.error('Error getting stats:', e);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Habit Tracker Backend running on port ${PORT}`);
});