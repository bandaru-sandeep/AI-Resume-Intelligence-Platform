const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

router.post('/chat', authenticateToken, async (req, res) => {
  const { resume_id, query, job_id, job_description, custom_api_key } = req.body;

  if (!resume_id || !query) {
    return res.status(400).json({ error: 'Resume ID and query are required.' });
  }

  try {
    // 1. Fetch Resume text
    const resume = db.prepare('SELECT parsed_json FROM resumes WHERE id = ? AND user_id = ?').get(resume_id, req.user.id);
    if (!resume) {
      return res.status(404).json({ error: 'Resume not found.' });
    }
    const parsedResume = JSON.parse(resume.parsed_json);

    // 2. Fetch Job Description if job_id is passed
    let jdText = job_description || '';
    if (job_id) {
      const job = db.prepare('SELECT description FROM jobs WHERE id = ?').get(job_id);
      if (job) {
        jdText = job.description;
      }
    }

    // 3. Check environment or custom supplied keys
    const apiKey = custom_api_key || process.env.GEMINI_API_KEY || '';

    // 4. Request RAG answer from FastAPI AI Service
    console.log(`Sending RAG query for resume ${resume_id} to FastAPI...`);
    const ragResponse = await fetch(`${AI_SERVICE_URL}/rag-chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resume_id: parseInt(resume_id, 10),
        query: query,
        parsed_resume: parsedResume,
        job_description: jdText,
        api_key: apiKey
      })
    });

    if (!ragResponse.ok) {
      const errorText = await ragResponse.text();
      throw new Error(`FastAPI RAG engine returned error: ${errorText}`);
    }

    const ragJson = await ragResponse.json();
    res.json(ragJson);

  } catch (error) {
    console.error('RAG Chat Pipeline Error:', error);
    res.status(500).json({ error: 'An error occurred during the document chat query.' });
  }
});

module.exports = router;
