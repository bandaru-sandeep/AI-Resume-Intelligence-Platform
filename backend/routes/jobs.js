const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

// Register a new Job Description
router.post('/', authenticateToken, (req, res) => {
  const { company, title, description } = req.body;

  if (!company || !title || !description) {
    return res.status(400).json({ error: 'Company, job title, and description are required.' });
  }

  try {
    const insertStmt = db.prepare(`
      INSERT INTO jobs (company, title, description) VALUES (?, ?, ?)
    `);
    const result = insertStmt.run(company, title, description);
    
    res.status(201).json({
      message: 'Job registered successfully',
      job: {
        id: result.lastInsertRowid,
        company,
        title,
        description
      }
    });
  } catch (error) {
    console.error('Job registration error:', error);
    res.status(500).json({ error: 'An error occurred registering the job.' });
  }
});

// Fetch all registered jobs
router.get('/', authenticateToken, (req, res) => {
  try {
    const jobs = db.prepare('SELECT * FROM jobs ORDER BY created_at DESC').all();
    res.json(jobs);
  } catch (error) {
    console.error('Fetch jobs error:', error);
    res.status(500).json({ error: 'An error occurred fetching jobs.' });
  }
});

// Compare Resume against a Job Description
router.post('/match', authenticateToken, async (req, res) => {
  const { resume_id, job_description, job_id } = req.body;

  if (!resume_id || (!job_description && !job_id)) {
    return res.status(400).json({ error: 'Resume ID and either job description or job ID are required.' });
  }

  try {
    // 1. Fetch Resume parsed profile
    const resume = db.prepare('SELECT parsed_json FROM resumes WHERE id = ? AND user_id = ?').get(resume_id, req.user.id);
    if (!resume) {
      return res.status(404).json({ error: 'Resume not found.' });
    }
    const parsedResume = JSON.parse(resume.parsed_json);

    // 2. Fetch Job Description text
    let targetJD = job_description;
    let targetJobId = job_id || null;

    if (job_id) {
      const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(job_id);
      if (!job) {
        return res.status(404).json({ error: 'Registered Job Description not found.' });
      }
      targetJD = job.description;
    } else {
      // Create a temporary job record to log this match activity if they pasted text
      const insertJob = db.prepare(`
        INSERT INTO jobs (company, title, description) VALUES (?, ?, ?)
      `);
      const tempJobResult = insertJob.run('Custom Upload', 'Pasted Description', targetJD);
      targetJobId = tempJobResult.lastInsertRowid;
    }

    // 3. Coordinate with FastAPI Match Engine
    console.log('Sending semantic match job request to FastAPI...');
    const matchResponse = await fetch(`${AI_SERVICE_URL}/job-match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        parsed_resume: parsedResume,
        job_description: targetJD
      })
    });

    if (!matchResponse.ok) {
      const errorText = await matchResponse.text();
      throw new Error(`FastAPI Job Matcher returned error: ${errorText}`);
    }

    const matchJson = await matchResponse.json();

    // 4. Save results in match_results SQLite Table
    const insertMatch = db.prepare(`
      INSERT INTO match_results (user_id, resume_id, job_id, similarity_score, matched_skills, missing_skills)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    // Expressing matched metrics and preserving in DB
    const result = insertMatch.run(
      req.user.id,
      resume_id,
      targetJobId,
      matchJson.match_percentage,
      JSON.stringify(matchJson.matched_skills),
      JSON.stringify(matchJson.missing_skills)
    );

    res.json({
      match_id: result.lastInsertRowid,
      match_percentage: matchJson.match_percentage,
      semantic_similarity: matchJson.semantic_similarity,
      precision: matchJson.precision,
      recall: matchJson.recall,
      f1_score: matchJson.f1_score,
      matched_skills: matchJson.matched_skills,
      missing_skills: matchJson.missing_skills
    });

  } catch (error) {
    console.error('Job Matching Pipeline Error:', error);
    res.status(500).json({ error: 'An error occurred during semantic job matching.' });
  }
});

// Get user's match history
router.get('/history', authenticateToken, (req, res) => {
  try {
    const history = db.prepare(`
      SELECT mr.*, j.company, j.title as job_title, r.file_name
      FROM match_results mr
      JOIN jobs j ON mr.job_id = j.id
      JOIN resumes r ON mr.resume_id = r.id
      WHERE mr.user_id = ?
      ORDER BY mr.created_at DESC
    `).all(req.user.id);

    const historyParsed = history.map(item => ({
      ...item,
      matched_skills: JSON.parse(item.matched_skills),
      missing_skills: JSON.parse(item.missing_skills)
    }));

    res.json(historyParsed);
  } catch (error) {
    console.error('Fetch match history error:', error);
    res.status(500).json({ error: 'An error occurred fetching history.' });
  }
});

module.exports = router;
