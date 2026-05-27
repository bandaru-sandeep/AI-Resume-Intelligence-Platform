import numpy as np
from sentence_transformers import SentenceTransformer
from scoring.ats import calculate_precision_recall_f1
from nlp.parser import extract_skills_taxonomic

# In-memory model cache
model_cache = None

def get_embedding_model():
  global model_cache
  if model_cache is None:
    print("Loading SentenceTransformer model 'all-MiniLM-L6-v2'...")
    # Load model and cache it
    model_cache = SentenceTransformer('all-MiniLM-L6-v2')
  return model_cache

def calculate_cosine_similarity(vec_a, vec_b):
  """Computes mathematical Cosine Similarity between two vector arrays."""
  dot_product = np.dot(vec_a, vec_b)
  norm_a = np.linalg.norm(vec_a)
  norm_b = np.linalg.norm(vec_b)
  
  if norm_a == 0.0 or norm_b == 0.0:
    return 0.0
    
  return float(dot_product / (norm_a * norm_b))

def match_resume_to_jd(resume_data, jd_text):
  """
  Vectorizes and compares resume text against a Job Description.
  Also calculates rigorous Precision, Recall, and F1 skill metrics.
  """
  resume_text = resume_data.get("raw_text", "")
  resume_skills = resume_data.get("skills", [])
  
  # Load model
  model = get_embedding_model()
  
  # 1. Calculate Semantic Similarity
  # Encode both texts to get their dense vector representations
  embeddings = model.encode([resume_text, jd_text])
  emb_resume = embeddings[0]
  emb_jd = embeddings[1]
  
  cosine_sim = calculate_cosine_similarity(emb_resume, emb_jd)
  # Map [-1, 1] similarity to [0, 100] scale
  similarity_percentage = int(max(0.0, cosine_sim) * 100)
  
  # 2. Extract skills from the JD using our taxonomy
  _, jd_skills = extract_skills_taxonomic(jd_text)
  
  # 3. Calculate taxonomic precision/recall/F1 metrics
  precision, recall, f1, matched_skills, missing_skills = calculate_precision_recall_f1(
    resume_skills, jd_skills
  )
  
  # Compile engineering output
  return {
    "match_percentage": similarity_percentage,
    "semantic_similarity": round(cosine_sim, 4),
    "precision": round(precision, 4),
    "recall": round(recall, 4),
    "f1_score": round(f1, 4),
    "matched_skills": matched_skills,
    "missing_skills": missing_skills,
    "total_jd_skills_detected": len(jd_skills)
  }
