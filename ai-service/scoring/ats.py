import re

# Action verbs standard to high-quality resume scoring
IMPACT_VERBS = [
  "architected", "designed", "developed", "implemented", "optimized", "engineered", 
  "scaled", "led", "managed", "created", "built", "automated", "refactored", 
  "reduced", "increased", "maximized", "deployed", "spearheaded", "mentored",
  "integrated", "migrated", "resolved", "delivered", "facilitated", "supervised"
]

def calculate_precision_recall_f1(resume_skills, jd_skills):
  """Computes mathematical Precision, Recall, and F1 score for two sets of skills."""
  res_set = set(clean_string(s) for s in resume_skills)
  jd_set = set(clean_string(s) for s in jd_skills)
  
  if not jd_set:
    return 1.0, 1.0, 1.0, [], []
    
  matched_set = res_set.intersection(jd_set)
  matched_skills = [s for s in jd_skills if clean_string(s) in matched_set]
  missing_skills = [s for s in jd_skills if clean_string(s) not in matched_set]
  
  precision = len(matched_set) / len(res_set) if res_set else 0.0
  recall = len(matched_set) / len(jd_set)
  
  if precision + recall > 0:
    f1 = 2 * (precision * recall) / (precision + recall)
  else:
    f1 = 0.0
    
  return precision, recall, f1, matched_skills, missing_skills

def clean_string(s):
  """Cleans up a skill string for uniform comparison."""
  return re.sub(r'[^a-z0-9]', '', s.lower())

def calculate_standalone_ats(parsed_resume):
  """
  Calculates a rigorous standalone ATS quality score for a parsed resume structure.
  Weights:
  - Skill Match / Diversity (40%)
  - Keyword / Impact Verbs Density (25%)
  - Experience Depth (15%)
  - Formatting & Structural Checklist (10%)
  - Project Quality Density (10%)
  """
  raw_text = parsed_resume.get("raw_text", "").lower()
  
  # 1. Skill Diversity Score (Max 40 points)
  # Rationale: Having a solid depth in skills. If they have at least 10 skills or cover multiple domains.
  skills = parsed_resume.get("skills", [])
  skills_by_domain = parsed_resume.get("skills_by_domain", {})
  
  skill_count = len(skills)
  domain_count = len(skills_by_domain.keys())
  
  if skill_count >= 12:
    skill_score = 100
  elif skill_count >= 6:
    skill_score = 80
  elif skill_count >= 3:
    skill_score = 50
  else:
    skill_score = 20
    
  # Domain bonus (diversified portfolio)
  if domain_count >= 4:
    skill_score = min(100, skill_score + 10)
  elif domain_count == 1:
    skill_score = max(20, skill_score - 10)  # Too hyperfocused
    
  # 2. Keyword & Impact Verb Density (Max 25 points)
  # Rationale: ATS parses action verbs to see if candidate describes metrics/results.
  verb_matches = 0
  matched_verbs = []
  for verb in IMPACT_VERBS:
    matches = len(re.findall(r'\b' + re.escape(verb) + r's?\b', raw_text))
    if matches > 0:
      verb_matches += matches
      matched_verbs.append(verb)
      
  # Metric check: contains numbers/percentages (shows quantifiable results)
  metrics_found = len(re.findall(r'\b(\d+%\s*|\$\d+|\d+\s*x\b|\d+\s*(?:percent|million|billion|users))\b', raw_text))
  
  keyword_score = 0
  if verb_matches >= 10:
    keyword_score += 70
  elif verb_matches >= 5:
    keyword_score += 50
  else:
    keyword_score += 20
    
  if metrics_found >= 3:
    keyword_score += 30
  elif metrics_found >= 1:
    keyword_score += 15
    
  # 3. Experience Depth (Max 15 points)
  years = parsed_resume.get("years_of_experience", 0)
  if years >= 5:
    experience_score = 100
  elif years >= 3:
    experience_score = 85
  elif years >= 1:
    experience_score = 70
  else:
    experience_score = 40
    
  # 4. Formatting & Structural Checklist (Max 10 points)
  # Rationale: Ensures required ATS sections exist and are readable, and contact details are set.
  formatting_points = 0
  strengths = []
  improvements = []
  
  # Contact details completeness
  has_name = parsed_resume.get("name") != "Candidate Profile"
  has_email = parsed_resume.get("email") != "Not Found"
  has_phone = parsed_resume.get("phone") != "Not Found"
  
  if has_name and has_email and has_phone:
    formatting_points += 40
    strengths.append("Complete contact details provided (Name, Email, Phone).")
  else:
    formatting_points += 20
    improvements.append("Complete contact credentials: check name, email, or phone formatting.")
    
  # Core Section check
  has_edu = parsed_resume.get("education") != "Not explicit"
  has_exp = parsed_resume.get("experience") != "Not explicit"
  has_proj = parsed_resume.get("projects") != "Not explicit"
  
  section_count = sum([has_edu, has_exp, has_proj])
  formatting_points += (section_count * 20)  # max 60
  
  if section_count == 3:
    strengths.append("Standard ATS section structure detected (Education, Experience, Projects present).")
  else:
    improvements.append("Ensure distinct section headers exist for Education, Experience, and Projects.")
    
  # 5. Project Quality Density (Max 10 points)
  proj_text = parsed_resume.get("projects", "").lower()
  proj_len = len(proj_text)
  
  if proj_len > 400:
    project_score = 100
    strengths.append("Rich project descriptions demonstrating practical work.")
  elif proj_len > 100:
    project_score = 75
  else:
    project_score = 30
    improvements.append("Add more comprehensive project details listing core technologies.")
    
  # Domain tagging diagnostics
  if len(skills) > 0:
    strengths.append(f"Strong taxonomic profile matching {len(skills)} professional skills.")
  else:
    improvements.append("Inject standard technological keywords and programming languages.")
    
  # Weighted compilation
  final_score = int(
    (skill_score * 0.40) +
    (keyword_score * 0.25) +
    (experience_score * 0.15) +
    (formatting_points * 0.10) +
    (project_score * 0.10)
  )
  
  return {
    "ats_score": final_score,
    "breakdown": {
      "skill_match": skill_score,
      "keyword_density": keyword_score,
      "experience_depth": experience_score,
      "formatting_quality": formatting_points,
      "project_score": project_score
    },
    "strengths": strengths,
    "improvements": improvements,
    "quantifiable_metrics_count": metrics_found,
    "impact_verbs_count": verb_matches
  }
