import sys
from scoring.ats import calculate_precision_recall_f1, calculate_standalone_ats

def run_tests():
  print("=" * 60)
  print("STARTING MATHEMATICAL NLP EVALUATION METRIC VALIDATION")
  print("=" * 60)

  # Test Case 1: Precision, Recall, and F1-Score calculations
  resume_skills = ["React", "Node.js", "Python", "TypeScript"]
  jd_skills = ["Python", "Docker", "AWS", "TypeScript"]
  
  precision, recall, f1, matched, missing = calculate_precision_recall_f1(resume_skills, jd_skills)
  
  print("\nTest Case 1: Skill Matching Scores")
  print(f"Resume Skills: {resume_skills}")
  print(f"JD Skills: {jd_skills}")
  print(f"Matched: {matched} (Expected: ['Python', 'TypeScript'])")
  print(f"Missing: {missing} (Expected: ['Docker', 'AWS'])")
  
  # Precision = |Matched| / |Resume| = 2 / 4 = 0.50
  # Recall = |Matched| / |JD| = 2 / 4 = 0.50
  # F1 = 2 * (0.50 * 0.50) / (0.50 + 0.50) = 0.50
  print(f"Calculated Precision: {precision:.4f} (Expected: 0.5000)")
  print(f"Calculated Recall: {recall:.4f} (Expected: 0.5000)")
  print(f"Calculated F1-Score: {f1:.4f} (Expected: 0.5000)")
  
  assert abs(precision - 0.50) < 1e-4, "Precision assertion failed!"
  assert abs(recall - 0.50) < 1e-4, "Recall assertion failed!"
  assert abs(f1 - 0.50) < 1e-4, "F1-Score assertion failed!"
  print("-> Test Case 1 PASS [OK]")

  # Test Case 2: Standalone ATS Evaluator Breakdown
  mock_resume = {
    "name": "Sandeep Kumar",
    "email": "sandeep@example.com",
    "phone": "+1234567890",
    "skills": ["Python", "React", "Docker", "FastAPI", "PostgreSQL", "Git"],
    "skills_by_domain": {
      "Frontend Development": ["React"],
      "Backend Development": ["Python", "FastAPI"],
      "Databases & Caching": ["PostgreSQL"],
      "Cloud & Infrastructure": ["Docker"],
      "DevOps & CI/CD": ["Git"]
    },
    "education": "Bachelor of Science in Computer Science",
    "experience": "Software Engineer at Google\nDeveloped microservices and optimized queries.",
    "projects": "AI Resume Platform: Built a robust FastAPI parser and Express gateway.",
    "years_of_experience": 4,
    "raw_text": "Sandeep Kumar. sandeep@example.com. Phone: +1234567890. Experience: Developed microservices and optimized queries. Project: Built a robust FastAPI parser and Express gateway. Skills: Python, React, Docker, FastAPI, PostgreSQL, Git."
  }
  
  ats_results = calculate_standalone_ats(mock_resume)
  score = ats_results["ats_score"]
  breakdown = ats_results["breakdown"]
  
  print("\nTest Case 2: Standalone ATS Score compilation")
  print(f"Mock Resume Years of Experience: {mock_resume['years_of_experience']}")
  print(f"Parsed Skills Count: {len(mock_resume['skills'])}")
  print(f"Calculated Standalone ATS Score: {score}")
  print(f"Score Breakdown: {breakdown}")
  print(f"Action Verbs Discovered: {ats_results['impact_verbs_count']}")
  
  assert 0 <= score <= 100, "ATS Score is out of bounds!"
  assert "skill_match" in breakdown, "Skill Match weight missing from breakdown!"
  assert "keyword_density" in breakdown, "Keyword Density weight missing from breakdown!"
  assert "experience_depth" in breakdown, "Experience Depth weight missing from breakdown!"
  print("-> Test Case 2 PASS [OK]")
  
  print("\n" + "=" * 60)
  print("ALL MATHEMATICAL METRICS VALIDATIONS PASSED SUCCESSFULY!")
  print("=" * 60 + "\n")

if __name__ == "__main__":
  run_tests()
