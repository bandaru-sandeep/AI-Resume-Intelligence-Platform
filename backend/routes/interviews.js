const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

// Generate Interview Questions
router.post('/generate', authenticateToken, async (req, res) => {
  const { resume_id, job_title, custom_api_key } = req.body;

  if (!resume_id || !job_title) {
    return res.status(400).json({ error: 'Resume ID and targeted job title are required.' });
  }

  try {
    // 1. Fetch Resume parsed profile
    const resume = db.prepare('SELECT parsed_json FROM resumes WHERE id = ? AND user_id = ?').get(resume_id, req.user.id);
    if (!resume) {
      return res.status(404).json({ error: 'Resume not found.' });
    }
    const parsedResume = JSON.parse(resume.parsed_json);

    // 2. Fetch questions from FastAPI
    const apiKey = custom_api_key || process.env.GEMINI_API_KEY || '';
    console.log(`Generating interview questions for role: ${job_title}...`);
    const qaResponse = await fetch(`${AI_SERVICE_URL}/interview/questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        parsed_resume: parsedResume,
        job_title,
        api_key: apiKey
      })
    });

    if (!qaResponse.ok) {
      const errorText = await qaResponse.text();
      throw new Error(`FastAPI Question Gen returned error: ${errorText}`);
    }

    const { questions } = await qaResponse.json();

    // 3. Create interview entry in database
    const insertInterview = db.prepare(`
      INSERT INTO interviews (user_id, resume_id, job_title, questions, answers, evaluation, score)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = insertInterview.run(
      req.user.id,
      resume_id,
      job_title,
      JSON.stringify(questions),
      JSON.stringify([]), // empty answers
      JSON.stringify({}), // empty evaluation
      0 // initial score
    );

    res.status(201).json({
      interview_id: result.lastInsertRowid,
      job_title,
      questions
    });

  } catch (error) {
    console.error('Interview Generation Error:', error);
    res.status(500).json({ error: 'An error occurred during interview question generation.' });
  }
});

// Submit Mock Answers & Evaluate
router.post('/evaluate', authenticateToken, async (req, res) => {
  const { interview_id, answers, custom_api_key } = req.body;

  if (!interview_id || !answers || !Array.isArray(answers)) {
    return res.status(400).json({ error: 'Interview ID and answers array are required.' });
  }

  try {
    // 1. Retrieve the interview details
    const interview = db.prepare('SELECT * FROM interviews WHERE id = ? AND user_id = ?').get(interview_id, req.user.id);
    if (!interview) {
      return res.status(404).json({ error: 'Interview record not found.' });
    }

    const questions = JSON.parse(interview.questions);
    if (answers.length !== questions.length) {
      return res.status(400).json({ error: 'Answers count does not match questions count.' });
    }

    const apiKey = custom_api_key || process.env.GEMINI_API_KEY || '';
    const evaluations = [];
    let totalScore = 0;

    console.log(`Evaluating ${questions.length} answers for interview ${interview_id}...`);

    // 2. Loop and request grading for each Q/A pair from FastAPI
    for (let i = 0; i < questions.length; i++) {
      const question = questions[i];
      const answer = answers[i] || 'No answer provided.';

      const evalResponse = await fetch(`${AI_SERVICE_URL}/interview/evaluate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          answer,
          api_key: apiKey
        })
      });

      if (!evalResponse.ok) {
        const errorText = await evalResponse.text();
        throw new Error(`FastAPI Interview Evaluator returned error: ${errorText}`);
      }

      const evalData = await evalResponse.json();
      evaluations.push({
        question,
        answer,
        score: evalData.score,
        review: evalData.review,
        improvements: evalData.improvements
      });

      totalScore += evalData.score;
    }

    // 3. Compute final average score
    const finalScore = Math.round(totalScore / questions.length);

    // 4. Update SQLite database
    const updateStmt = db.prepare(`
      UPDATE interviews 
      SET answers = ?, evaluation = ?, score = ?
      WHERE id = ?
    `);
    updateStmt.run(
      JSON.stringify(answers),
      JSON.stringify(evaluations),
      finalScore,
      interview_id
    );

    res.json({
      interview_id,
      score: finalScore,
      evaluation_breakdown: evaluations
    });

  } catch (error) {
    console.error('Interview Evaluation Error:', error);
    res.status(500).json({ error: 'An error occurred during interview evaluation.' });
  }
});

// Fetch past interview history
router.get('/history', authenticateToken, (req, res) => {
  try {
    const history = db.prepare(`
      SELECT * FROM interviews WHERE user_id = ? ORDER BY created_at DESC
    `).all(req.user.id);

    const historyParsed = history.map(item => ({
      ...item,
      questions: JSON.parse(item.questions),
      answers: JSON.parse(item.answers),
      evaluation: JSON.parse(item.evaluation)
    }));

    res.json(historyParsed);
  } catch (error) {
    console.error('Fetch interview history error:', error);
    res.status(500).json({ error: 'An error occurred fetching interview history.' });
  }
});

module.exports = router;
