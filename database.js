const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'habits.db');
const db = new Database(dbPath);

// Initialize database schema
db.exec(`
  CREATE TABLE IF NOT EXISTS habits (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  
  CREATE TABLE IF NOT EXISTS completions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    habit_id TEXT NOT NULL,
    date TEXT NOT NULL,
    FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE,
    UNIQUE(habit_id, date)
  );
`);

module.exports = {
  /**
   * Get all habits with completion status
   */
  getAllHabits() {
    const habits = db.prepare('SELECT * FROM habits ORDER BY created_at DESC').all();
    
    const today = new Date().toISOString().split('T')[0];
    
    return habits.map(habit => {
      const completions = db.prepare(
        'SELECT date FROM completions WHERE habit_id = ? ORDER BY date DESC'
      ).all(habit.id);
      
      return {
        ...habit,
        completedDates: completions.map(c => c.date),
        isCompletedToday: completions.some(c => c.date === today)
      };
    });
  },

  /**
   * Create a new habit
   */
  createHabit(id, name) {
    const stmt = db.prepare('INSERT INTO habits (id, name, created_at) VALUES (?, ?, ?)');
    stmt.run(id, name, new Date().toISOString());
    return { id, name, completedDates: [], isCompletedToday: false };
  },

  /**
   * Delete a habit
   */
  deleteHabit(id) {
    db.prepare('DELETE FROM completions WHERE habit_id = ?').run(id);
    db.prepare('DELETE FROM habits WHERE id = ?').run(id);
  },

  /**
   * Toggle habit completion for a date
   */
  toggleHabit(id, date) {
    const existing = db.prepare(
      'SELECT * FROM completions WHERE habit_id = ? AND date = ?'
    ).get(id, date);
    
    if (existing) {
      db.prepare('DELETE FROM completions WHERE habit_id = ? AND date = ?').run(id, date);
      return false;
    } else {
      db.prepare('INSERT INTO completions (habit_id, date) VALUES (?, ?)').run(id, date);
      return true;
    }
  },

  /**
   * Get statistics
   */
  getStats() {
    const habits = this.getAllHabits();
    const today = new Date().toISOString().split('T')[0];
    
    const completedToday = habits.filter(h => h.isCompletedToday).length;
    let bestStreak = 0;
    
    habits.forEach(habit => {
      const streak = this.calculateStreak(habit.completedDates);
      if (streak > bestStreak) bestStreak = streak;
    });
    
    return {
      totalHabits: habits.length,
      completedToday,
      completionRate: habits.length > 0 ? Math.round((completedToday / habits.length) * 100) : 0,
      bestStreak
    };
  },

  /**
   * Calculate streak from completed dates
   */
  calculateStreak(dates) {
    if (!dates || dates.length === 0) return 0;
    
    const sortedDates = [...dates].sort().reverse();
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    
    // Check if streak is still active
    if (sortedDates[0] !== today && sortedDates[0] !== yesterday) {
      return 0;
    }
    
    let streak = 1;
    for (let i = 1; i < sortedDates.length; i++) {
      const prev = new Date(sortedDates[i - 1]);
      const curr = new Date(sortedDates[i]);
      const diff = (prev - curr) / 86400000;
      
      if (diff === 1) {
        streak++;
      } else {
        break;
      }
    }
    
    return streak;
  },

  /**
   * Get habit by ID
   */
  getHabit(id) {
    return db.prepare('SELECT * FROM habits WHERE id = ?').get(id);
  }
};
