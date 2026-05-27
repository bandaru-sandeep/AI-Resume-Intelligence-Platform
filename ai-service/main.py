import os
import shutil
import re
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

from nlp.parser import parse_resume_to_json, get_spacy_model
from scoring.ats import calculate_standalone_ats
from embeddings.matcher import match_resume_to_jd
from embeddings.rag import index_resume_for_rag, query_resume_assistant

# Initialize FastAPI application
app = FastAPI(
  title="AI Resume Platform Intelligence Service",
  description="Python NLP, Vector Embedding, and RAG Microservice",
  version="1.0.0"
)

# Enable CORS for cross-service communication
app.add_middleware(
  CORSMiddleware,
  allow_origins=["*"],
  allow_credentials=True,
  allow_methods=["*"],
  allow_headers=["*"],
)

# Ensure temp directory exists for parsing uploads
TEMP_DIR = os.path.join(os.path.dirname(__file__), "temp_uploads")
os.makedirs(TEMP_DIR, exist_ok=True)

# Ensure models are cached and downloaded on startup
@app.on_event("startup")
def startup_event():
  print("Pre-loading spaCy model...")
  get_spacy_model()
  print("AI Service fully initialized and ready.")

@app.get("/health")
def health_check():
  return {"status": "healthy", "service": "ai-intelligence-microservice"}

# Pydantic schemas for requests
class ATSRequest(BaseModel):
  parsed_resume: Dict[str, Any]

class JobMatchRequest(BaseModel):
  parsed_resume: Dict[str, Any]
  job_description: str

class RAGChatRequest(BaseModel):
  resume_id: int
  query: str
  parsed_resume: Dict[str, Any]
  job_description: Optional[str] = ""
  api_key: Optional[str] = None

class InterviewQuestionsRequest(BaseModel):
  parsed_resume: Dict[str, Any]
  job_title: str
  api_key: Optional[str] = None

class InterviewEvaluationRequest(BaseModel):
  question: str
  answer: str
  api_key: Optional[str] = None


@app.post("/parse")
async def parse_resume(file: UploadFile = File(...)):
  """Parses uploaded PDF resumes and returns domain-mapped structured JSON."""
  if not file.filename.lower().endswith(".pdf"):
    raise HTTPException(status_code=400, detail="Only PDF resumes are supported.")
    
  temp_file_path = os.path.join(TEMP_DIR, file.filename)
  try:
    # Save the file temporarily
    with open(temp_file_path, "wb") as buffer:
      shutil.copyfileobj(file.file, buffer)
      
    # Run parsing pipeline
    parsed_data = parse_resume_to_json(temp_file_path)
    return parsed_data
  except Exception as e:
    print(f"Error parsing resume: {e}")
    raise HTTPException(status_code=500, detail=f"Failed to parse resume: {str(e)}")
  finally:
    # Cleanup temp file
    if os.path.exists(temp_file_path):
      os.remove(temp_file_path)


@app.post("/ats-score")
def get_ats_score(request: ATSRequest):
  """Computes modular standalone ATS quality scores."""
  try:
    score_details = calculate_standalone_ats(request.parsed_resume)
    return score_details
  except Exception as e:
    print(f"Error calculating ATS: {e}")
    raise HTTPException(status_code=500, detail=str(e))


@app.post("/job-match")
def match_resume(request: JobMatchRequest):
  """Compares resume with JD and outputs Precision, Recall, F1, and similarity."""
  try:
    results = match_resume_to_jd(request.parsed_resume, request.job_description)
    return results
  except Exception as e:
    print(f"Error matching job: {e}")
    raise HTTPException(status_code=500, detail=str(e))


@app.post("/rag-chat")
def rag_chat(request: RAGChatRequest):
  """Retrieves relevant text fragments and answers user queries about documents."""
  try:
    resume_id = request.resume_id
    raw_text = request.parsed_resume.get("raw_text", "")
    
    # Pre-index context for RAG if not already loaded in session
    index_resume_for_rag(resume_id, raw_text, request.job_description)
    
    # Query assistant
    response_payload = query_resume_assistant(
      resume_id, 
      request.query, 
      request.parsed_resume, 
      request.api_key
    )
    return response_payload
  except Exception as e:
    print(f"RAG Assist error: {e}")
    raise HTTPException(status_code=500, detail=str(e))


@app.post("/interview/questions")
def generate_questions(request: InterviewQuestionsRequest):
  """Generates structured interview questions customized to the parsed profile."""
  import google.generativeai as genai
  
  used_api_key = request.api_key or os.getenv("GEMINI_API_KEY")
  skills = request.parsed_resume.get("skills", [])
  
  if used_api_key:
    try:
      genai.configure(api_key=used_api_key)
      model = genai.GenerativeModel('gemini-1.5-flash')
      
      prompt = f"""
Generate exactly 5 interview questions for a candidate applying for the role of '{request.job_title}'.
The candidate's parsed skills are: {', '.join(skills[:8])}.

Generate:
- 2 Technical questions testing their core skills.
- 2 Project-related questions challenging them on design and implementation decisions.
- 1 HR/Behavioral question.

Format your response as a strict JSON array of strings, e.g.:
["Question 1", "Question 2", "Question 3", "Question 4", "Question 5"]
Return only valid JSON. No Markdown block wraps (e.g. do not put ```json ... ```, just return the raw string).
"""
      res = model.generate_content(prompt)
      # Clean response if markdown blocks are returned anyway
      res_text = res.text.strip()
      if res_text.startswith("```"):
        res_text = re.sub(r'^```[a-zA-Z]*\n|```$', '', res_text, flags=re.MULTILINE).strip()
        
      import json
      questions = json.loads(res_text)
      return {"questions": questions}
    except Exception as e:
      print(f"Gemini Question Gen Error: {e}, using local fallback.")
      
  # Local fallback questions
  fallback_questions = [
    f"Explain how you would architect a large scale application using your experience in {', '.join(skills[:3]) if skills else 'Frontend/Backend technologies'}.",
    "Tell me about a complex technical challenge you faced in one of your projects and how you refactored the code to optimize performance.",
    f"In your resume, you listed experience in {skills[3] if len(skills) > 3 else 'cloud/databases'}. What are the primary trade-offs when scaling this technology?",
    "How do you handle disagreements on technical design decisions or code reviews within an engineering team?",
    "Why are you interested in this role, and how do you ensure you stay up to date with modern technology frameworks?"
  ]
  return {"questions": fallback_questions}


@app.post("/interview/evaluate")
def evaluate_answer(request: InterviewEvaluationRequest):
  """Grades answers to interview questions and gives bulleted suggestions."""
  import google.generativeai as genai
  
  used_api_key = request.api_key or os.getenv("GEMINI_API_KEY")
  
  if used_api_key:
    try:
      genai.configure(api_key=used_api_key)
      model = genai.GenerativeModel('gemini-1.5-flash')
      
      prompt = f"""
Evaluate the candidate's response to the interview question.
Question: "{request.question}"
Candidate Answer: "{request.answer}"

Provide:
1. A numerical score between 0 and 100 representing technical depth, accuracy, and communication clarity.
2. A brief 1-2 sentence technical review.
3. 2 bullet points of constructive improvements.

Format your response as a strict JSON object with this shape:
{{
  "score": 85,
  "review": "Brief review sentence",
  "improvements": ["Improvement 1", "Improvement 2"]
}}
Return only valid JSON. No Markdown wraps.
"""
      res = model.generate_content(prompt)
      res_text = res.text.strip()
      if res_text.startswith("```"):
        import re
        res_text = re.sub(r'^```[a-zA-Z]*\n|```$', '', res_text, flags=re.MULTILINE).strip()
        
      import json
      eval_data = json.loads(res_text)
      return eval_data
    except Exception as e:
      print(f"Gemini Eval Error: {e}, using local fallback.")
      
  # Local NLP Fallback evaluation
  score = 65
  ans_len = len(request.answer.split())
  
  # Basic length assessment (deeper answers are usually longer)
  if ans_len > 60:
    score = 85
    review = "Solid, comprehensive response with technical description."
    improvements = ["Add more quantitative metrics of project success.", "Ensure you explicitly name your architectural patterns."]
  elif ans_len > 25:
    score = 75
    review = "Good answer, but could benefit from deeper technical specifics."
    improvements = ["Elaborate on database/scaling implications of this approach.", "Use impact verbs (e.g. optimized, spearheaded) to describe your actions."]
  else:
    score = 50
    review = "Answer is too brief to adequately assess candidate's capabilities."
    improvements = ["Expand response with concrete structural details.", "Mention specific tools or libraries you've used to address this problem."]
    
  return {
    "score": score,
    "review": review,
    "improvements": improvements
  }

if __name__ == "__main__":
  import uvicorn
  uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
