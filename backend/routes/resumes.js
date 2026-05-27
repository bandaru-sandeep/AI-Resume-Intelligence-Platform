const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Ensure upload directory exists
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF resume files are supported.'));
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB Limit
});

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

// Upload and Parse Resume PDF
router.post('/upload-resume', authenticateToken, upload.single('resume'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Please upload a PDF resume file.' });
  }

  const filePath = req.file.path;
  const fileName = req.file.originalname;

  try {
    // 1. Prepare Multipart Form Data to send to FastAPI
    const form = new FormData();
    const fileBuffer = fs.readFileSync(filePath);
    const blob = new Blob([fileBuffer], { type: 'application/pdf' });
    form.append('file', blob, req.file.filename);

    // 2. Fetch parsed details from FastAPI AI Microservice
    console.log(`Sending resume ${fileName} to FastAPI Parser...`);
    const parseResponse = await fetch(`${AI_SERVICE_URL}/parse`, {
      method: 'POST',
      body: form
    });

    if (!parseResponse.ok) {
      const errorText = await parseResponse.text();
      throw new Error(`FastAPI parser returned error: ${errorText}`);
    }

    const parsedJson = await parseResponse.json();

    // 3. Save parsed details into SQLite Database
    const insertResume = db.prepare(`
      INSERT INTO resumes (user_id, file_name, file_path, extracted_text, parsed_json)
      VALUES (?, ?, ?, ?, ?)
    `);
    const resumeResult = insertResume.run(
      req.user.id,
      fileName,
      filePath,
      parsedJson.raw_text,
      JSON.stringify({
        name: parsedJson.name,
        email: parsedJson.email,
        phone: parsedJson.phone,
        skills: parsedJson.skills,
        skills_by_domain: parsedJson.skills_by_domain,
        education: parsedJson.education,
        experience: parsedJson.experience,
        projects: parsedJson.projects,
        certifications: parsedJson.certifications,
        years_of_experience: parsedJson.years_of_experience
      })
    );

    const resumeId = resumeResult.lastInsertRowid;

    // 4. Calculate Standalone ATS score
    console.log('Requesting ATS scoring assessment...');
    const atsResponse = await fetch(`${AI_SERVICE_URL}/ats-score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ parsed_resume: parsedJson })
    });

    if (!atsResponse.ok) {
      const errorText = await atsResponse.text();
      throw new Error(`FastAPI ATS score engine returned error: ${errorText}`);
    }

    const atsJson = await atsResponse.json();

    // 5. Store ATS results in SQLite Database
    const insertATS = db.prepare(`
      INSERT INTO ats_results (user_id, resume_id, score, breakdown, missing_skills, strengths)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertATS.run(
      req.user.id,
      resumeId,
      atsJson.ats_score,
      JSON.stringify(atsJson.breakdown),
      JSON.stringify(atsJson.improvements), // standalone "missing" recommendations
      JSON.stringify(atsJson.strengths)
    );

    res.status(201).json({
      message: 'Resume uploaded and analyzed successfully',
      resume: {
        id: resumeId,
        fileName,
        parsed_profile: parsedJson
      },
      ats_evaluation: atsJson
    });

  } catch (error) {
    console.error('Upload/Analysis Pipeline Error:', error);
    // Cleanup physical file on upload pipeline failure
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    res.status(500).json({ error: 'An error occurred during resume uploading and NLP analysis.' });
  }
});

// Fetch user's latest analyzed resume
router.get('/latest', authenticateToken, (req, res) => {
  try {
    const resume = db.prepare(`
      SELECT * FROM resumes WHERE user_id = ? ORDER BY created_at DESC LIMIT 1
    `).get(req.user.id);

    if (!resume) {
      return res.status(404).json({ message: 'No resumes uploaded yet.' });
    }

    const ats = db.prepare(`
      SELECT * FROM ats_results WHERE resume_id = ? LIMIT 1
    `).get(resume.id);

    res.json({
      resume: {
        id: resume.id,
        file_name: resume.file_name,
        parsed_profile: JSON.parse(resume.parsed_json),
        created_at: resume.created_at
      },
      ats_evaluation: ats ? {
        id: ats.id,
        ats_score: ats.score,
        breakdown: JSON.parse(ats.breakdown),
        improvements: JSON.parse(ats.missing_skills),
        strengths: JSON.parse(ats.strengths),
        created_at: ats.created_at
      } : null
    });
  } catch (error) {
    console.error('Fetch latest resume error:', error);
    res.status(500).json({ error: 'An error occurred fetching the resume data.' });
  }
});

module.exports = router;
