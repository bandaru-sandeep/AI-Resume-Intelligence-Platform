const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/stats', authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Get latest resume and ATS score
    const latestResume = db.prepare(`
      SELECT r.id, r.file_name, r.created_at, ar.score as ats_score, ar.breakdown, ar.missing_skills, ar.strengths
      FROM resumes r
      LEFT JOIN ats_results ar ON r.id = ar.resume_id
      WHERE r.user_id = ?
      ORDER BY r.created_at DESC LIMIT 1
    `).get(userId);

    // 2. Get ATS score trends (last 5 uploads)
    const atsTrends = db.prepare(`
      SELECT r.file_name, ar.score, r.created_at
      FROM resumes r
      JOIN ats_results ar ON r.id = ar.resume_id
      WHERE r.user_id = ?
      ORDER BY r.created_at ASC LIMIT 5
    `).all(userId);

    // 3. Get job match history (last 5 matches)
    const matchHistory = db.prepare(`
      SELECT mr.similarity_score, mr.created_at, j.title as job_title, j.company
      FROM match_results mr
      JOIN jobs j ON mr.job_id = j.id
      WHERE mr.user_id = ?
      ORDER BY mr.created_at DESC LIMIT 5
    `).all(userId);

    // 4. Get interview performance (last 5 interviews)
    const interviewHistory = db.prepare(`
      SELECT score, job_title, created_at
      FROM interviews
      WHERE user_id = ? AND score > 0
      ORDER BY created_at ASC LIMIT 5
    `).all(userId);

    // 5. Build consolidated recommendation list
    let parsedProfile = null;
    let missingSkills = [];
    let strengthsList = [];
    let scoreBreakdown = null;

    if (latestResume) {
      const resumeRow = db.prepare('SELECT parsed_json FROM resumes WHERE id = ?').get(latestResume.id);
      if (resumeRow) {
        parsedProfile = JSON.parse(resumeRow.parsed_json);
      }
      
      if (latestResume.missing_skills) {
        missingSkills = JSON.parse(latestResume.missing_skills);
      }
      if (latestResume.strengths) {
        strengthsList = JSON.parse(latestResume.strengths);
      }
      if (latestResume.breakdown) {
        scoreBreakdown = JSON.parse(latestResume.breakdown);
      }
    }

    res.json({
      hasResume: !!latestResume,
      latestResume: latestResume ? {
        id: latestResume.id,
        file_name: latestResume.file_name,
        ats_score: latestResume.ats_score,
        breakdown: scoreBreakdown,
        strengths: strengthsList,
        improvements: missingSkills,
        parsed_profile: parsedProfile
      } : null,
      charts: {
        atsTrends: atsTrends.map(item => ({
          name: item.file_name.length > 15 ? item.file_name.substring(0, 12) + '...' : item.file_name,
          score: item.score,
          date: new Date(item.created_at).toLocaleDateString()
        })),
        matchHistory: matchHistory.map(item => ({
          job: item.job_title + ' (' + item.company + ')',
          score: item.similarity_score
        })),
        interviewHistory: interviewHistory.map((item, index) => ({
          name: `Session ${index + 1} (${item.job_title})`,
          score: item.score
        }))
      }
    });

  } catch (error) {
    console.error('Fetch dashboard stats error:', error);
    res.status(500).json({ error: 'An error occurred compiling dashboard metrics.' });
  }
});

module.exports = router;
