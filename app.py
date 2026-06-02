from flask import Flask, render_template, request, redirect
import os
import sqlite3
import PyPDF2

app = Flask(__name__)

UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'resumes')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

DB_TYPE = None
_db = None
cursor = None

SKILLS = [
    "python",
    "sql",
    "machine learning",
    "flask",
    "html",
    "css",
    "javascript"
]

COURSE_RECOMMENDATIONS = {
    "python": {"title": "Python for Everybody Specialization", "platform": "Coursera", "link": "https://www.coursera.org/specializations/python"},
    "sql": {"title": "The Complete SQL Bootcamp", "platform": "Udemy", "link": "https://www.udemy.com/course/the-complete-sql-bootcamp/"},
    "machine learning": {"title": "Machine Learning Zoomcamp", "platform": "DataTalksClub", "link": "https://datatalks.club/courses/machine-learning-zoomcamp.html"},
    "flask": {"title": "Python Flask for Beginners", "platform": "Udemy", "link": "https://www.udemy.com/course/flask-framework-complete-guide-for-beginners/"},
    "html": {"title": "HTML and CSS for Beginners", "platform": "freeCodeCamp", "link": "https://www.freecodecamp.org/"},
    "css": {"title": "CSS Grid & Flexbox Masterclass", "platform": "YouTube (freeCodeCamp)", "link": "https://www.youtube.com/watch?v=OXGznpKZ_sA"},
    "javascript": {"title": "JavaScript: The Definitive Guide", "platform": "MDN Web Docs", "link": "https://developer.mozilla.org/en-US/docs/Web/JavaScript"}
}

JOB_RECOMMENDATIONS = [
    {"title": "Backend Python Developer", "company": "TechSolutions", "skills": ["python", "flask", "sql"], "location": "Remote"},
    {"title": "Frontend Engineer", "company": "DesignCo", "skills": ["html", "css", "javascript"], "location": "New York, NY"},
    {"title": "Data Scientist", "company": "AI Labs", "skills": ["python", "machine learning", "sql"], "location": "San Francisco, CA"},
    {"title": "Full Stack Developer", "company": "WebCorp", "skills": ["javascript", "html", "css", "flask", "sql"], "location": "Remote"},
    {"title": "Database Administrator", "company": "DataSystems", "skills": ["sql"], "location": "Chicago, IL"}
]


def connect_db():
    global DB_TYPE

    host = os.getenv('DB_HOST', 'localhost')
    user = os.getenv('DB_USER', 'root')
    password = os.getenv('DB_PASSWORD', 'daya@123')
    db_name = os.getenv('DB_NAME', 'resume_ai')

    try:
        import mysql.connector
        passwords_to_try = [p for p in [password, 'daya@123', '', 'root', 'password'] if p is not None]

        for pwd in passwords_to_try:
            try:
                mysql_db = mysql.connector.connect(host=host, user=user, password=pwd)
                mysql_cursor = mysql_db.cursor()
                mysql_cursor.execute(f"CREATE DATABASE IF NOT EXISTS {db_name}")
                mysql_db.commit()
                mysql_db.database = db_name
                mysql_cursor.execute("""
                CREATE TABLE IF NOT EXISTS candidates (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    email VARCHAR(255) NOT NULL,
                    skills TEXT,
                    score INT
                )
                """)
                mysql_db.commit()
                DB_TYPE = 'mysql'
                print(f"Connected to MySQL database '{db_name}'")
                return mysql_db, mysql_cursor
            except mysql.connector.Error:
                continue
    except Exception:
        pass

    sqlite_path = os.path.join(os.path.dirname(__file__), 'resume_ai.db')
    try:
        sqlite_db = sqlite3.connect(sqlite_path, check_same_thread=False)
        sqlite_cursor = sqlite_db.cursor()
        sqlite_cursor.execute("""
            CREATE TABLE IF NOT EXISTS candidates (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                skills TEXT,
                score INTEGER
            )
        """)
        sqlite_db.commit()
        DB_TYPE = 'sqlite'
        print(f"Using SQLite database at '{sqlite_path}'")
        return sqlite_db, sqlite_cursor
    except Exception as err:
        print('Database setup failed:', err)
        return None, None


_db, cursor = connect_db()
PLACEHOLDER = '%s' if DB_TYPE == 'mysql' else '?'

# Skill keywords
SKILLS = [
    "python",
    "sql",
    "machine learning",
    "flask",
    "html",
    "css",
    "javascript"
]

COURSE_RECOMMENDATIONS = {
    "python": {"title": "Python for Everybody Specialization", "platform": "Coursera", "link": "https://www.coursera.org/specializations/python"},
    "sql": {"title": "The Complete SQL Bootcamp", "platform": "Udemy", "link": "https://www.udemy.com/course/the-complete-sql-bootcamp/"},
    "machine learning": {"title": "Machine Learning Zoomcamp", "platform": "DataTalksClub", "link": "https://datatalks.club/courses/machine-learning-zoomcamp.html"},
    "flask": {"title": "Python Flask for Beginners", "platform": "Udemy", "link": "https://www.udemy.com/course/flask-framework-complete-guide-for-beginners/"},
    "html": {"title": "HTML and CSS for Beginners", "platform": "freeCodeCamp", "link": "https://www.freecodecamp.org/"},
    "css": {"title": "CSS Grid & Flexbox Masterclass", "platform": "YouTube (freeCodeCamp)", "link": "https://www.youtube.com/watch?v=OXGznpKZ_sA"},
    "javascript": {"title": "JavaScript: The Definitive Guide", "platform": "MDN Web Docs", "link": "https://developer.mozilla.org/en-US/docs/Web/JavaScript"}
}

JOB_RECOMMENDATIONS = [
    {"title": "Backend Python Developer", "company": "TechSolutions", "skills": ["python", "flask", "sql"], "location": "Remote"},
    {"title": "Frontend Engineer", "company": "DesignCo", "skills": ["html", "css", "javascript"], "location": "New York, NY"},
    {"title": "Data Scientist", "company": "AI Labs", "skills": ["python", "machine learning", "sql"], "location": "San Francisco, CA"},
    {"title": "Full Stack Developer", "company": "WebCorp", "skills": ["javascript", "html", "css", "flask", "sql"], "location": "Remote"},
    {"title": "Database Administrator", "company": "DataSystems", "skills": ["sql"], "location": "Chicago, IL"}
]

# Home Page
@app.route('/')
def index():
    return render_template('index.html')

# Upload Resume
@app.route('/upload', methods=['POST'])
def upload():

    if cursor is None or _db is None:
        return "Database connection is not available.", 500

    name = request.form.get('name', '').strip()
    email = request.form.get('email', '').strip()
    file = request.files.get('resume')

    if not name or not email or not file:
        return redirect('/')

    filepath = os.path.join(app.config['UPLOAD_FOLDER'], file.filename)
    file.save(filepath)

    text = ''
    try:
        with open(filepath, 'rb') as pdf_file:
            reader = PyPDF2.PdfReader(pdf_file)
            for page in reader.pages:
                text += page.extract_text() or ''
    except Exception as err:
        print('PDF read error:', err)
    finally:
        try:
            os.remove(filepath)
        except Exception as err:
            print('Failed to delete uploaded resume:', err)

    text = text.lower()
    found_skills = [skill for skill in SKILLS if skill in text]
    score = len(found_skills) * 10
    skills_text = ', '.join(found_skills)

    query = f"INSERT INTO candidates(name, email, skills, score) VALUES ({PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER})"
    cursor.execute(query, (name, email, skills_text, score))
    _db.commit()

    candidate_id = cursor.lastrowid
    return redirect(f'/candidate/{candidate_id}')

    return redirect('/dashboard')

# Candidate Detail / Assessment and Recommendation Report
@app.route('/candidate/<int:candidate_id>')
def candidate_assessment(candidate_id):
    if cursor is None:
        return "Database connection is not available.", 500

    query = f"SELECT id, name, email, skills, score FROM candidates WHERE id = {PLACEHOLDER}"
    cursor.execute(query, (candidate_id,))
    candidate = cursor.fetchone()
    if not candidate:
        return "Candidate not found.", 404

    skills_str = candidate[3] or ''
    candidate_skills = [s.strip().lower() for s in skills_str.split(',') if s.strip()]
    missing_skills = [s for s in SKILLS if s not in candidate_skills]
    
    # Recommend courses for missing skills
    recommended_courses = []
    for skill in missing_skills:
        if skill in COURSE_RECOMMENDATIONS:
            recommended_courses.append({
                "skill": skill,
                **COURSE_RECOMMENDATIONS[skill]
            })
            
    # Recommend jobs based on matching skills
    recommended_jobs = []
    for job in JOB_RECOMMENDATIONS:
        # Find matching skills
        matching_job_skills = [s for s in job["skills"] if s in candidate_skills]
        if matching_job_skills:
            match_percentage = int((len(matching_job_skills) / len(job["skills"])) * 100)
            recommended_jobs.append({
                "title": job["title"],
                "company": job["company"],
                "location": job["location"],
                "skills": ", ".join(job["skills"]),
                "matched_skills": ", ".join(matching_job_skills),
                "match_percentage": match_percentage
            })
            
    # Sort recommended jobs by match percentage (descending)
    recommended_jobs = sorted(recommended_jobs, key=lambda x: x["match_percentage"], reverse=True)

    return render_template(
        'assessment.html',
        candidate=candidate,
        candidate_skills=candidate_skills,
        missing_skills=missing_skills,
        courses=recommended_courses,
        jobs=recommended_jobs
    )

# Dashboard
@app.route('/dashboard')
def dashboard():

    if cursor is None:
        return "Database connection is not available.", 500

    cursor.execute('SELECT * FROM candidates ORDER BY score DESC')

    candidates = cursor.fetchall()

    return render_template('dashboard.html', candidates=candidates)

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=False)