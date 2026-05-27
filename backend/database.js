const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = '/tmp/database.sqlite';
const db = new Database(dbPath);

// Enable WAL mode for high concurrency
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = OFF');

// Define database tables initialization
const initDb = () => {
  // 1. Users Table
  db.prepare(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  // 2. Resumes Table
  db.prepare(`
    CREATE TABLE IF NOT EXISTS resumes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      file_name TEXT NOT NULL,
      file_path TEXT NOT NULL,
      extracted_text TEXT,
      parsed_json TEXT, -- JSON string of parsed skills, education, etc.
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `).run();

  // 3. Jobs Table
  db.prepare(`
    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  // 4. ATS Results Table
  db.prepare(`
    CREATE TABLE IF NOT EXISTS ats_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      resume_id INTEGER,
      score INTEGER NOT NULL,
      breakdown TEXT, -- JSON string representing weights score breakdown
      missing_skills TEXT, -- JSON string array
      strengths TEXT, -- JSON string array
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(resume_id) REFERENCES resumes(id) ON DELETE CASCADE
    )
  `).run();

  // 5. Match Results Table
  db.prepare(`
    CREATE TABLE IF NOT EXISTS match_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      resume_id INTEGER,
      job_id INTEGER,
      similarity_score INTEGER NOT NULL,
      matched_skills TEXT, -- JSON string array
      missing_skills TEXT, -- JSON string array
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
      FOREIGN KEY(job_id) REFERENCES jobs(id) ON DELETE CASCADE
    )
  `).run();

  // 6. Interviews Table
  db.prepare(`
    CREATE TABLE IF NOT EXISTS interviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      resume_id INTEGER,
      job_title TEXT NOT NULL,
      questions TEXT, -- JSON string array
      answers TEXT, -- JSON string array
      evaluation TEXT, -- JSON string containing detailed grading
      score INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(resume_id) REFERENCES resumes(id) ON DELETE CASCADE
    )
  `).run();

  console.log('SQLite database tables initialized successfully.');
};

initDb();

module.exports = db;
