require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const pdfParse = require('pdf-parse');
const QUESTIONS = require('./questions');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const PORT = process.env.PORT || 5000;
const UPLOAD_FOLDER = path.join(__dirname, 'resumes');
const DB_PATH = path.join(__dirname, 'resume_ai.db');

fs.mkdirSync(UPLOAD_FOLDER, { recursive: true });

const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Failed to open SQLite database:', err);
    process.exit(1);
  }
});

// Initialize Gemini if key is provided
const geminiApiKey = process.env.GEMINI_API_KEY;
let genAI = null;
if (geminiApiKey) {
  genAI = new GoogleGenerativeAI(geminiApiKey);
  console.log('Google Gemini AI SDK initialized successfully.');
} else {
  console.warn('GEMINI_API_KEY environment variable not found. Fallback offline rules will evaluate candidates.');
}

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS candidates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      skills TEXT,
      score INTEGER,
      status TEXT DEFAULT 'Applied',
      interview_score INTEGER DEFAULT 0,
      interview_questions TEXT
    )
  `);
  
  // Retroactively add missing columns if table already existed
  db.run("ALTER TABLE candidates ADD COLUMN status TEXT DEFAULT 'Applied'", (err) => {
    // Ignore error if column already exists
  });
  db.run("ALTER TABLE candidates ADD COLUMN interview_score INTEGER DEFAULT 0", (err) => {
    // Ignore error if column already exists
  });
  db.run("ALTER TABLE candidates ADD COLUMN interview_questions TEXT", (err) => {
    // Ignore error if column already exists
  });
});

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use('/static', express.static(path.join(__dirname, 'static')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_FOLDER),
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      return cb(new Error('Only PDF files are supported'));
    }
    cb(null, true);
  }
});

const SKILLS = [
  'python',
  'sql',
  'machine learning',
  'flask',
  'html',
  'css',
  'javascript'
];

const COURSE_RECOMMENDATIONS = {
  python: { title: 'Python for Everybody Specialization', platform: 'Coursera', link: 'https://www.coursera.org/specializations/python' },
  sql: { title: 'The Complete SQL Bootcamp', platform: 'Udemy', link: 'https://www.udemy.com/course/the-complete-sql-bootcamp/' },
  'machine learning': { title: 'Machine Learning Zoomcamp', platform: 'DataTalksClub', link: 'https://datatalks.club/courses/machine-learning-zoomcamp.html' },
  flask: { title: 'Python Flask for Beginners', platform: 'Udemy', link: 'https://www.udemy.com/course/flask-framework-complete-guide-for-beginners/' },
  html: { title: 'HTML and CSS for Beginners', platform: 'freeCodeCamp', link: 'https://www.freecodecamp.org/' },
  css: { title: 'CSS Grid & Flexbox Masterclass', platform: 'YouTube (freeCodeCamp)', link: 'https://www.youtube.com/watch?v=OXGznpKZ_sA' },
  javascript: { title: 'JavaScript: The Definitive Guide', platform: 'MDN Web Docs', link: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript' }
};

const JOB_RECOMMENDATIONS = [
  { title: 'Backend Python Developer', company: 'TechSolutions', skills: ['python', 'flask', 'sql'], location: 'Remote' },
  { title: 'Frontend Engineer', company: 'DesignCo', skills: ['html', 'css', 'javascript'], location: 'New York, NY' },
  { title: 'Data Scientist', company: 'AI Labs', skills: ['python', 'machine learning', 'sql'], location: 'San Francisco, CA' },
  { title: 'Full Stack Developer', company: 'WebCorp', skills: ['javascript', 'html', 'css', 'flask', 'sql'], location: 'Remote' },
  { title: 'Database Administrator', company: 'DataSystems', skills: ['sql'], location: 'Chicago, IL' }
];

app.get('/', (req, res) => {
  res.render('index');
});

app.post('/upload', upload.single('resume'), async (req, res) => {
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim();
  const file = req.file;

  if (!name || !email || !file) {
    return res.redirect('/');
  }

  let text = '';
  try {
    const dataBuffer = fs.readFileSync(file.path);
    const data = await pdfParse(dataBuffer);
    text = (data.text || '').toLowerCase();
  } catch (err) {
    console.warn('PDF parse failed:', err.message);
  } finally {
    fs.unlink(file.path, (err) => {
      if (err) console.error('Failed to delete uploaded resume:', err);
    });
  }

  const foundSkills = SKILLS.filter((skill) => text.includes(skill));
  const score = foundSkills.length * 10;
  const skillsText = foundSkills.join(', ');

  db.run(
    'INSERT INTO candidates(name, email, skills, score) VALUES (?, ?, ?, ?)',
    [name, email, skillsText, score],
    function (err) {
      if (err) {
        console.error('Database insert error:', err);
        return res.status(500).send('Could not save candidate.');
      }
      res.redirect(`/candidate/${this.lastID}`);
    }
  );
});

app.get('/dashboard', (req, res) => {
  db.all('SELECT * FROM candidates ORDER BY score DESC', [], (err, rows) => {
    if (err) {
      console.error('Database read error:', err);
      return res.status(500).send('Unable to load dashboard');
    }
    res.render('dashboard', { candidates: rows });
  });
});

app.get('/candidate/:id', (req, res) => {
  const candidateId = parseInt(req.params.id, 10);
  db.get('SELECT * FROM candidates WHERE id = ?', [candidateId], (err, row) => {
    if (err) {
      console.error('Database read error:', err);
      return res.status(500).send('Unable to load candidate');
    }
    if (!row) {
      return res.status(404).send('Candidate not found');
    }

    const candidateSkills = (row.skills || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    const missingSkills = SKILLS.filter((skill) => !candidateSkills.includes(skill));

    const courses = missingSkills
      .filter((skill) => COURSE_RECOMMENDATIONS[skill])
      .map((skill) => ({ skill, ...COURSE_RECOMMENDATIONS[skill] }));

    const jobs = JOB_RECOMMENDATIONS.map((job) => {
      const matched = job.skills.filter((skill) => candidateSkills.includes(skill));
      return {
        ...job,
        matchedSkills: matched,
        matchPercentage: matched.length > 0 ? Math.round((matched.length / job.skills.length) * 100) : 0
      };
    })
      .filter((job) => job.matchedSkills.length > 0)
      .sort((a, b) => b.matchPercentage - a.matchPercentage);

    res.render('assessment', {
      candidate: row,
      candidateSkills,
      missingSkills,
      courses,
      jobs
    });
  });
});

// Update candidate status
app.post('/api/candidate/:id/status', (req, res) => {
  const candidateId = parseInt(req.params.id, 10);
  const { status } = req.body;
  if (!status) {
    return res.status(400).json({ error: 'Status is required' });
  }
  
  db.run(
    'UPDATE candidates SET status = ? WHERE id = ?',
    [status, candidateId],
    function (err) {
      if (err) {
        console.error('Failed to update status:', err);
        return res.status(500).json({ error: 'Database update failed' });
      }
      res.json({ success: true, status });
    }
  );
});

// Fetch customized technical interview questions (powered by Google Gemini)
app.get('/api/candidate/:id/interview-questions', (req, res) => {
  const candidateId = parseInt(req.params.id, 10);
  const regenerate = req.query.regenerate === 'true';

  db.get('SELECT name, skills, interview_questions FROM candidates WHERE id = ?', [candidateId], async (err, row) => {
    if (err || !row) {
      return res.status(404).json({ error: 'Candidate not found' });
    }
    
    // If questions are already generated and no regeneration is requested, return them
    if (row.interview_questions && !regenerate) {
      try {
        const parsed = JSON.parse(row.interview_questions);
        return res.json({ questions: parsed });
      } catch (e) {
        console.warn('Failed to parse saved interview questions, re-generating...', e);
      }
    }
    
    const candidateSkills = (row.skills || '')
      .split(',')
      .map(s => s.trim().toLowerCase())
      .filter(Boolean);
      
    // ------------------ GEMINI AI GENERATION MODE ------------------
    if (genAI) {
      try {
        console.log(`Generating custom Gemini questions for candidate ${row.name}...`);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const skillsListText = candidateSkills.length > 0 ? candidateSkills.join(', ') : 'general coding';
        
        const prompt = `You are an expert technical interviewer assessing a candidate named "${row.name}".
        Generate exactly 3 technical interview questions to evaluate their proficiency in their matched skills: ${skillsListText}.
        Make the questions conceptual and practical. If they have fewer than 3 matched skills, ask general software engineering or logic questions.
        
        Return your response in JSON format matching this array structure:
        [
          {
            "id": "gemini_q1",
            "text": "Write the technical question here...",
            "skill": "name of skill tested"
          },
          {
            "id": "gemini_q2",
            "text": "Write the second question...",
            "skill": "name of skill tested"
          },
          {
            "id": "gemini_q3",
            "text": "Write the third question...",
            "skill": "name of skill tested"
          }
        ]
        Do not include any Markdown blocks, comments, or extra text in your output outside of the valid JSON structure.`;
        
        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" }
        });
        
        const questionsJsonText = result.response.text().trim();
        const generatedQuestions = JSON.parse(questionsJsonText);
        
        // Save to DB
        db.run(
          'UPDATE candidates SET interview_questions = ? WHERE id = ?',
          [JSON.stringify(generatedQuestions), candidateId],
          (updateErr) => {
            if (updateErr) console.error('Failed to save generated questions:', updateErr);
          }
        );
        
        return res.json({ questions: generatedQuestions });
      } catch (geminiErr) {
        console.error('Gemini question generation failed, falling back to offline questions:', geminiErr);
      }
    }
    
    // ------------------ OFFLINE RULE-BASED FALLBACK MODE ------------------
    let selectedQuestions = [];
    const matchedSkills = candidateSkills.filter(skill => QUESTIONS[skill]);
    
    if (matchedSkills.length > 0) {
      let pool = [];
      matchedSkills.forEach(skill => {
        const skillQs = QUESTIONS[skill] || [];
        skillQs.forEach(q => {
          pool.push({ ...q, skill });
        });
      });
      
      pool = pool.sort(() => 0.5 - Math.random());
      selectedQuestions = pool.slice(0, 3);
    }
    
    if (selectedQuestions.length < 3) {
      const generalQs = QUESTIONS.general || [];
      const shuffledGen = generalQs.map(q => ({ ...q, skill: 'general' })).sort(() => 0.5 - Math.random());
      for (const q of shuffledGen) {
        if (selectedQuestions.length >= 3) break;
        if (!selectedQuestions.some(existing => existing.id === q.id)) {
          selectedQuestions.push(q);
        }
      }
    }
    
    const clientQuestions = selectedQuestions.map(q => ({
      id: q.id,
      text: q.text,
      skill: q.skill
    }));
    
    // Save to DB
    db.run(
      'UPDATE candidates SET interview_questions = ? WHERE id = ?',
      [JSON.stringify(clientQuestions), candidateId],
      (updateErr) => {
        if (updateErr) console.error('Failed to save offline questions:', updateErr);
      }
    );
    
    res.json({ questions: clientQuestions });
  });
});

// Evaluate candidates interview responses (using Google Gemini AI)
app.post('/api/candidate/:id/evaluate-interview', (req, res) => {
  const candidateId = parseInt(req.params.id, 10);
  const { answers } = req.body;
  
  if (!answers || typeof answers !== 'object') {
    return res.status(400).json({ error: 'Answers are required' });
  }
  
  db.get('SELECT name, interview_questions FROM candidates WHERE id = ?', [candidateId], async (err, row) => {
    if (err || !row) {
      return res.status(404).json({ error: 'Candidate not found' });
    }
    
    let savedQuestions = [];
    if (row.interview_questions) {
      try {
        savedQuestions = JSON.parse(row.interview_questions);
      } catch (e) {
        console.error('Failed to parse candidate saved questions', e);
      }
    }
    
    // ------------------ GEMINI AI EVALUATION MODE ------------------
    if (genAI && savedQuestions.length > 0) {
      try {
        console.log(`Evaluating answers using Gemini AI for candidate ${row.name}...`);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        
        // Construct Q&A context block for prompt
        let qaBlock = '';
        savedQuestions.forEach((q, idx) => {
          const candAnswer = answers[q.id] || 'No answer provided.';
          qaBlock += `Question ${idx + 1}: ${q.text}\nCandidate Answer: ${candAnswer}\n---\n`;
        });
        
        const prompt = `You are an expert technical interviewer evaluating the candidate "${row.name}" on their answers to the questions below.
        Grade their answers constructively. Be fair but professional.
        
        Questions and Answers:
        ${qaBlock}
        
        Return your evaluation in JSON format matching this structure:
        {
          "interviewScore": 85, // Integer overall average score from 0 to 100
          "feedback": [
            {
              "id": "Original Question ID (e.g. gemini_q1 or py_1)",
              "text": "The original question text",
              "skill": "Tested skill name",
              "score": 80, // Integer score from 0 to 100
              "grade": "Good", // "Excellent", "Good", or "Needs Improvement"
              "feedback": "Constructive evaluation of their response, highlighting what was good and what was incorrect.",
              "matchedKeywords": ["array", "list"], // Key technical terms they correctly used
              "missingKeywords": ["pointer", "performance"], // related technical terms they missed or could have mentioned
              "sampleAnswer": "A high-quality model answer to show the candidate for reference."
            }
          ]
        }
        Do not write any Markdown fences, comments, or extra text in your output outside of the valid JSON object.`;
        
        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" }
        });
        
        const evaluationJsonText = result.response.text().trim();
        const evaluation = JSON.parse(evaluationJsonText);
        
        // Save overall interview score to candidate record
        db.run(
          'UPDATE candidates SET interview_score = ? WHERE id = ?',
          [evaluation.interviewScore, candidateId],
          (updateErr) => {
            if (updateErr) console.error('Failed to save Gemini interview score:', updateErr);
          }
        );
        
        return res.json({
          success: true,
          interviewScore: evaluation.interviewScore,
          feedback: evaluation.feedback
        });
      } catch (geminiErr) {
        console.error('Gemini answer evaluation failed, falling back to offline checker:', geminiErr);
      }
    }
    
    // ------------------ OFFLINE RULE-BASED CHECKER FALLBACK ------------------
    // Aggregate static questions
    const allStaticQuestions = [];
    Object.keys(QUESTIONS).forEach(skill => {
      QUESTIONS[skill].forEach(q => {
        allStaticQuestions.push({ ...q, skill });
      });
    });
    
    let totalScore = 0;
    let count = 0;
    const feedback = [];
    
    // If no questions were saved, look up in static QUESTIONS directly (backwards compatibility)
    const questionsToGrade = savedQuestions.length > 0 ? savedQuestions : Object.keys(answers).map(id => ({ id }));
    
    questionsToGrade.forEach(q => {
      // Find full question details from static pool if possible
      const staticQ = allStaticQuestions.find(sq => sq.id === q.id) || {
        id: q.id,
        text: q.text || 'Technical Question',
        skill: q.skill || 'general',
        keywords: ['programming', 'code', 'logic'],
        sampleAnswer: 'A detailed explanation of standard engineering concepts.'
      };
      
      const candidateAnswer = (answers[q.id] || '').trim().toLowerCase();
      
      if (!candidateAnswer) {
        feedback.push({
          id: staticQ.id,
          text: staticQ.text,
          skill: staticQ.skill,
          score: 0,
          grade: 'Needs Improvement',
          feedback: 'No answer was provided.',
          matchedKeywords: [],
          missingKeywords: staticQ.keywords || ['logic'],
          sampleAnswer: staticQ.sampleAnswer
        });
        count++;
        return;
      }
      
      const keywords = staticQ.keywords || ['programming', 'code', 'logic'];
      const matched = keywords.filter(kw => candidateAnswer.includes(kw.toLowerCase()));
      const missing = keywords.filter(kw => !candidateAnswer.includes(kw.toLowerCase()));
      
      let score = Math.round((matched.length / keywords.length) * 100);
      if (matched.length > 0 && candidateAnswer.split(/\s+/).length > 15) {
        score = Math.min(100, score + 10);
      }
      
      let grade = 'Needs Improvement';
      let feedbackExplanation = '';
      
      if (score >= 80) {
        grade = 'Excellent';
        feedbackExplanation = 'Excellent response! You clearly covered the primary terms and concepts required.';
      } else if (score >= 40) {
        grade = 'Good';
        feedbackExplanation = 'Good answer. You covered some main concepts, but you can expand with more technical detail.';
      } else {
        grade = 'Needs Improvement';
        feedbackExplanation = 'This response did not cover enough relevant keywords or key concepts. Review the materials below.';
      }
      
      feedback.push({
        id: staticQ.id,
        text: staticQ.text,
        skill: staticQ.skill,
        score,
        grade,
        feedback: feedbackExplanation,
        matchedKeywords: matched,
        missingKeywords: missing,
        sampleAnswer: staticQ.sampleAnswer
      });
      
      totalScore += score;
      count++;
    });
    
    const finalOfflineScore = count > 0 ? Math.round(totalScore / count) : 0;
    
    db.run(
      'UPDATE candidates SET interview_score = ? WHERE id = ?',
      [finalOfflineScore, candidateId],
      (updateErr) => {
        if (updateErr) console.error('Failed to save offline interview score:', updateErr);
      }
    );
    
    res.json({
      success: true,
      interviewScore: finalOfflineScore,
      feedback
    });
  });
});

app.use((req, res) => {
  res.status(404).send('Page not found');
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
