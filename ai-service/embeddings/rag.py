import os
import re
import numpy as np
import google.generativeai as genai
from embeddings.matcher import get_embedding_model, calculate_cosine_similarity
from nlp.parser import load_taxonomy

# Local simple database for RAG context storage
# Key: resume_id, Value: list of chunks with their dense embeddings
rag_store = {}

def chunk_text(text, chunk_size=350, overlap=50):
  """Splits text into sliding-window text chunks for dense indexing."""
  # Split by sentences or whitespace to keep readable sections
  words = text.split()
  chunks = []
  i = 0
  while i < len(words):
    chunk = " ".join(words[i:i + chunk_size])
    if chunk:
      chunks.append(chunk)
    i += chunk_size - overlap
  return chunks

def index_resume_for_rag(resume_id, resume_text, jd_text=""):
  """Chunks and indexes the resume + job description for semantic retrieval."""
  model = get_embedding_model()
  
  chunks = []
  # Add resume context
  res_chunks = chunk_text(f"RESUME CONTENT:\n{resume_text}", chunk_size=300, overlap=50)
  chunks.extend([("resume", ch) for ch in res_chunks])
  
  # Add JD context if provided
  if jd_text:
    jd_chunks = chunk_text(f"TARGET JOB DESCRIPTION:\n{jd_text}", chunk_size=300, overlap=50)
    chunks.extend([("jd", ch) for ch in jd_chunks])
    
  if not chunks:
    return
    
  # Compute embeddings for all chunks in a batch
  raw_chunks = [ch[1] for ch in chunks]
  embeddings = model.encode(raw_chunks)
  
  indexed_data = []
  for idx, (source, text_val) in enumerate(chunks):
    indexed_data.append({
      "source": source,
      "text": text_val,
      "vector": embeddings[idx]
    })
    
  rag_store[str(resume_id)] = indexed_data
  print(f"Indexed {len(indexed_data)} chunks for Resume ID {resume_id} into RAG Store.")

def retrieve_top_k(resume_id, query, k=4):
  """Vectorizes the query and retrieves the top K most semantically relevant chunks."""
  resume_id_str = str(resume_id)
  if resume_id_str not in rag_store:
    return []
    
  model = get_embedding_model()
  query_vector = model.encode(query)
  
  scored_chunks = []
  for item in rag_store[resume_id_str]:
    sim = calculate_cosine_similarity(query_vector, item["vector"])
    scored_chunks.append((sim, item["source"], item["text"]))
    
  # Sort descending by similarity
  scored_chunks.sort(key=lambda x: x[0], reverse=True)
  return scored_chunks[:k]

def query_resume_assistant(resume_id, query, parsed_resume_summary, api_key=None):
  """
  Main interface for the Resume Knowledge Assistant.
  Retrieves context chunks and coordinates with Google Gemini (or NLP fallback).
  """
  # Retrieve top matching context
  context_chunks = retrieve_top_k(resume_id, query, k=4)
  context_text = "\n\n".join([f"[{source.upper()} CONTEXT]: {text}" for _, source, text in context_chunks])
  
  # Prepare API configuration
  used_api_key = api_key or os.getenv("GEMINI_API_KEY")
  
  if used_api_key:
    try:
      genai.configure(api_key=used_api_key)
      model = genai.GenerativeModel('gemini-1.5-flash')
      
      system_prompt = f"""
You are the "AI Resume Knowledge Assistant" on a premium Career Intelligence Platform.
Your job is to answer the candidate's questions about their resume, their ATS score, missing skills, or alignment with the job description.

Candidate Profile Summary:
- Name: {parsed_resume_summary.get('name', 'Candidate')}
- Email: {parsed_resume_summary.get('email', 'N/A')}
- Skills Parsed: {', '.join(parsed_resume_summary.get('skills', []))}
- Years of Experience: {parsed_resume_summary.get('years_of_experience', 0)} years

Relevant Context Chunks from Resume and Target JD:
---
{context_text}
---

Instructions:
1. Provide a professional, encouraging, and highly technical response.
2. Be direct and avoid generic career advice. Give concrete suggestions based *only* on the candidate's real data and the provided context.
3. If they ask "Why is my ATS score low?", look at the missing skills and formatting quality, and explain clearly.
4. Format your answer in neat Markdown (bullet points, clear headers).
"""
      response = model.generate_content([system_prompt, f"User Question: {query}"])
      return {
        "response": response.text,
        "source": "Gemini-RAG",
        "retrieved_chunks_count": len(context_chunks)
      }
    except Exception as e:
      print("===== GEMINI ERROR =====")
      print(e)
      print("========================")
      
  # Local NLP Fallback Synthesis
  return generate_local_nlp_response(query, parsed_resume_summary, context_chunks)

def generate_local_nlp_response(query, summary, chunks):
  """Provides a smart local rule-based response using NLP variables if Gemini is not configured."""
  q = query.lower()
  name = summary.get("name", "Candidate")
  skills = summary.get("skills", [])
  years = summary.get("years_of_experience", 0)
  
  # 1. Check if the query asks about weaknesses, gaps, or target roles
  if "weakness" in q or "weaknesses" in q or "gap" in q or "lacking" in q or "role" in q:
    target_domain = None
    if "ai" in q or "ml" in q or "nlp" in q or "machine" in q or "learning" in q or "intelligence" in q:
      target_domain = "AI, Machine Learning & NLP"
    elif "front" in q or "react" in q or "web" in q or "ui" in q:
      target_domain = "Frontend Development"
    elif "back" in q or "node" in q or "express" in q or "python" in q:
      target_domain = "Backend Development"
    elif "cloud" in q or "aws" in q or "gcp" in q or "infra" in q:
      target_domain = "Cloud & Infrastructure"
    elif "devops" in q or "pipeline" in q or "actions" in q:
      target_domain = "DevOps & CI/CD"
    elif "data science" in q or "pandas" in q or "spark" in q:
      target_domain = "Data Science & Engineering"
    elif "database" in q or "sql" in q or "postgres" in q or "redis" in q:
      target_domain = "Databases & Caching"

    # Default fallback target domain if none explicitly matched
    if not target_domain:
      target_domain = "AI, Machine Learning & NLP"

    # Load default taxonomy and check gaps
    taxonomy = load_taxonomy()
    domain_skills = taxonomy.get(target_domain, [])
    
    flat_resume_skills = [s.lower() for s in skills]
    
    matches = []
    gaps = []
    
    for s in domain_skills:
      if s.lower() in flat_resume_skills:
        matches.append(s)
      else:
        gaps.append(s)

    reply = f"""### Hello {name}, here is your local technical gap analysis for **{target_domain}** roles:

Based on your resume, our taxonomic engine mapped your alignment against standard required competencies for this domain:

#### 📈 Mapped Strengths (Competencies you possess):
{", ".join([f"**{m}**" for m in matches]) if matches else "No explicit matching tools mapped in this domain yet."}

#### ⚠️ Critical Gaps & Weaknesses (Recommended skills to add):
Here are the core technical competencies you currently lack relative to the standard *{target_domain}* profile:
"""
    for idx, gap in enumerate(gaps[:6]):
      reply += f"\n{idx+1}. **{gap}**: Consider adding specific projects demonstrating practical experience in this framework."
      
    reply += f"""

#### 🎯 Actionable Next Steps:
1. **Highlight Project Architecture**: Add details about database optimization, scaling, or deployment pipelines using {gaps[0] if gaps else 'modern frameworks'}.
2. **Standardize Taxonomy**: Ensure your skills sections use formal industry tags like *{gaps[1]}* or *{gaps[2]}* if you have experience with them, to ensure high ATS parser matching.
"""
    return {
      "response": reply,
      "source": "Local-Taxonomy-GAP-Analyzer",
      "retrieved_chunks_count": len(chunks)
    }

  # 2. Existing query categories fallbacks
  if "score" in q or "ats" in q or "low" in q or "improvement" in q:
    reply = f"""### Hello {name}, here is your local ATS diagnostic:

Your standalone ATS analysis indicates you have **{len(skills)} parsed skills** with **{years} years of experience**. 

**Primary areas for immediate score improvement:**
1. **Keyword Specifity**: Ensure you inject active action verbs like *Architected*, *Implemented*, and *Optimized* into your bullet points.
2. **Quantifiable Metrics**: Add numeric results (e.g., "reduced latency by 30%", "managed $10k budget", "led team of 4").
3. **Structured Taxonomy**: Expand your skills in domains that are thin. Your resume currently emphasizes: {', '.join(skills[:5]) if skills else 'No explicit skills detected'}.
"""
  elif "skills" in q or "missing" in q or "learn" in q:
    reply = f"""### Hello {name}, here is your Skill Analysis:

Our taxonomic engine mapped your resume against the default technical taxonomy:
- **Detected Skills**: {', '.join(skills) if skills else 'None detected yet. Ensure your resume contains clean, standard technology terminology.'}
- **Suggested Additions**: Depending on your targets, we recommend adding missing tools like **Docker, AWS, and CI/CD pipelines** if you possess these competencies.
"""
  elif "experience" in q or "projects" in q or "summarize" in q:
    reply = f"""### Hello {name}, here is a summary of your profile assets:

- **Work Experience**: {f"{years} parsed years of career history." if years > 0 else "Entry-level or unspecified career history."}
- **Top Competencies**: {', '.join(skills[:6]) if skills else 'None parsed yet.'}

**Context extracted from search results:**
"""
    for idx, (_, src, text) in enumerate(chunks[:2]):
      truncated_text = text[:150] + "..." if len(text) > 150 else text
      reply += f"\n- *From {src.upper()}*: \"{truncated_text}\""
  else:
    # General response
    reply = f"""### Hello {name}, I am your Local Resume Knowledge Assistant:

I analyzed your query: *"{query}"*. 
Since your environment does not have a Google Gemini API Key configured in the environment, I retrieved the most relevant sections of your resume semantically:

"""
    for idx, (score, src, text) in enumerate(chunks[:2]):
      reply += f"**Section {idx+1} (Relevance {int(score*100)}% - {src.upper()}):**\n> \"{text[:200]}...\"\n\n"
      
    reply += "\n*Tip: Add a `GEMINI_API_KEY` to your environment variables to enable full, context-aware conversational RAG dialogues!*"
    
  return {
    "response": reply,
    "source": "Local-NLP-Synthesizer",
    "retrieved_chunks_count": len(chunks)
  }
