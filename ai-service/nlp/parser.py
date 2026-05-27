import os
import re
import json
import fitz  # PyMuPDF
import spacy

# Global variable to hold spaCy model
nlp = None

def get_spacy_model():
  global nlp
  if nlp is None:
    try:
      nlp = spacy.load("en_core_web_sm")
    except IOError:
      print("Downloading spaCy model 'en_core_web_sm'...")
      spacy.cli.download("en_core_web_sm")
      nlp = spacy.load("en_core_web_sm")
  return nlp

# Load skills taxonomy
TAXONOMY_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'skills_taxonomy.json')

def load_taxonomy():
  try:
    if os.path.exists(TAXONOMY_PATH):
      with open(TAXONOMY_PATH, 'r') as f:
        return json.load(f)
  except Exception as e:
    print(f"Error loading taxonomy: {e}")
  return {}

def extract_text_from_pdf(pdf_path):
  """Extracts clean text from a PDF file using PyMuPDF."""
  doc = fitz.open(pdf_path)
  text_parts = []
  for page in doc:
    text_parts.append(page.get_text())
  
  raw_text = "\n".join(text_parts)
  # Basic cleaning: standardize whitespace and linebreaks
  cleaned_text = re.sub(r'\s+', ' ', raw_text)
  cleaned_text = re.sub(r'\n+', '\n', raw_text)
  return cleaned_text

def clean_token(token):
  """Normalizes a token for matching (lowercase, strip non-alphanumeric)."""
  return re.sub(r'[^a-z0-9]', '', token.lower())

def extract_skills_taxonomic(text):
  """Matches text against the domain-grouped skills taxonomy."""
  taxonomy = load_taxonomy()
  matched_skills = {}  # {domain: [skills]}
  all_flat_matches = []
  
  # Lowercase text and normalize spacing for robust matching
  normalized_text = text.lower()
  # Remove extra spacing and special delimiters to capture skills with minor punctuation differences
  normalized_text_clean = re.sub(r'[^\w\s\.\-\#\+]', ' ', normalized_text)
  
  for domain, skills in taxonomy.items():
    domain_matches = []
    for skill in skills:
      # Prepare regex for skill boundary matching
      # We escape special characters like C++, .NET, C#
      escaped_skill = re.escape(skill.lower())
      
      # Handle C++, C#, .NET specially since word boundaries \b don't work well with punctuation symbols
      if any(char in skill for char in ['+', '#', '.']):
        # Custom boundary check for special characters
        pattern = r'(?:^|\s|[,\/;\(\)])' + escaped_skill + r'(?:$|\s|[,\/;\(\)])'
      else:
        pattern = r'\b' + escaped_skill + r'\b'
        
      if re.search(pattern, normalized_text_clean):
        domain_matches.append(skill)
        all_flat_matches.append(skill)
        
    if domain_matches:
      matched_skills[domain] = domain_matches
      
  return matched_skills, all_flat_matches

def extract_contact_info(text):
  """Extracts email, phone number, and candidate name using regex & spaCy."""
  email = None
  phone = None
  name = None
  
  # 1. Email matching
  email_pattern = r'[\w\.-]+@[\w\.-]+\.\w+'
  email_match = re.search(email_pattern, text)
  if email_match:
    email = email_match.group(0)
    
  # 2. Phone matching
  # Matches formats like: +1-234-567-8900, (123) 456-7890, 123.456.7890
  phone_pattern = r'(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}'
  phone_match = re.search(phone_pattern, text)
  if phone_match:
    phone = phone_match.group(0)
    
  # 3. Name heuristic matching
  # Usually name is at the top of the resume. We analyze the first few lines of text
  lines = [l.strip() for l in text.split('\n') if l.strip()]
  spacy_nlp = get_spacy_model()
  
  # Try to find PERSON entity in the first 3 lines
  for line in lines[:3]:
    # Skip lines that are just emails, links, or generic titles
    if '@' in line or 'linkedin.com' in line or len(line) < 3:
      continue
    if any(keyword in line.lower() for keyword in ['resume', 'curriculum', 'vitae', 'contact', 'summary', 'profile']):
      continue
      
    doc = spacy_nlp(line)
    persons = [ent.text for ent in doc.ents if ent.label_ == "PERSON"]
    if persons:
      name = persons[0]
      break
      
  # Fallback: if no spacy person name found in first lines, take the first line as name if it's short and clean
  if not name and lines:
    for line in lines[:3]:
      if '@' in line or 'http' in line or len(line) > 30 or len(line) < 3:
        continue
      if any(k in line.lower() for k in ['resume', 'curriculum', 'vitae', 'portfolio', 'contact']):
        continue
      name = line
      break
      
  return {
    "name": name or "Candidate Profile",
    "email": email or "Not Found",
    "phone": phone or "Not Found"
  }

def extract_sections(text):
  """Segments the resume text into standard sections."""
  sections = {
    "education": "",
    "experience": "",
    "projects": "",
    "certifications": ""
  }
  
  # Section keywords
  sec_keywords = {
    "education": ['education', 'academic', 'studies', 'degree', 'qualification', 'university', 'college'],
    "experience": ['experience', 'employment', 'work history', 'professional background', 'career history', 'job history'],
    "projects": ['projects', 'personal projects', 'academic projects', 'key projects', 'open source'],
    "certifications": ['certifications', 'licenses', 'credentials', 'courses', 'awards']
  }
  
  lines = text.split('\n')
  current_section = None
  section_content = {k: [] for k in sections.keys()}
  
  for line in lines:
    line_stripped = line.strip()
    if not line_stripped:
      continue
      
    # Check if this line is a section header
    # Headers are usually short and contain section keywords
    is_header = False
    if len(line_stripped) < 40:
      for sec, keywords in sec_keywords.items():
        # Match exact boundaries or prominent start
        for kw in keywords:
          pattern = r'^\s*(' + re.escape(kw) + r's?)\s*$'
          if re.search(pattern, line_stripped.lower()):
            current_section = sec
            is_header = True
            break
        if is_header:
          break
          
    if is_header:
      continue
      
    if current_section:
      section_content[current_section].append(line_stripped)
      
  # Join lines for each section
  for sec in sections.keys():
    sections[sec] = "\n".join(section_content[sec])
    
  return sections

def parse_resume_to_json(pdf_path):
  """High-level function returning a fully structured JSON payload from PDF."""
  if not os.path.exists(pdf_path):
    raise FileNotFoundError(f"PDF file not found at {pdf_path}")
    
  raw_text = extract_text_from_pdf(pdf_path)
  contact = extract_contact_info(raw_text)
  skills_domain, skills_flat = extract_skills_taxonomic(raw_text)
  sections = extract_sections(raw_text)
  
  # Calculate approximate years of experience from text (e.g. 2018 - 2022)
  years_of_experience = 0
  years_found = [int(y) for y in re.findall(r'\b(20\d{2}|19\d{2})\b', raw_text)]
  if len(years_found) >= 2:
    min_y = min(years_found)
    max_y = max(years_found)
    # Check if max year is reasonable and compute range
    if 1980 < min_y <= max_y <= 2030:
      years_of_experience = max_y - min_y
      
  # Ensure spacy model is loaded in process
  get_spacy_model()
  
  return {
    "name": contact["name"],
    "email": contact["email"],
    "phone": contact["phone"],
    "skills": skills_flat,
    "skills_by_domain": skills_domain,
    "education": sections["education"] or "Not explicit",
    "experience": sections["experience"] or "Not explicit",
    "projects": sections["projects"] or "Not explicit",
    "certifications": sections["certifications"] or "Not explicit",
    "years_of_experience": years_of_experience,
    "raw_text": raw_text
  }
