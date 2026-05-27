# AI Resume & Interview Intelligence Platform

An enterprise-grade, full-stack career development platform. This platform enables candidates to upload PDF resumes, calculate precise ATS metrics, perform semantic job matching using local vector embeddings, query their documents through a Retrieval-Augmented Generation (RAG) assistant, and attend mock interview sessions featuring client-side speech-to-text dictation.

---

## 🏗️ System Architecture

The platform uses a microservices-based containerized architecture orchestrated via Docker:

```
                  ┌─────────────────────────────────┐
                  │      React SPA Frontend         │
                  │   (Nginx / Vite / Tailwind v4)  │
                  └────────────────┬────────────────┘
                                   │ (HTTP / JWT)
                                   ▼
                  ┌─────────────────────────────────┐
                  │      Express API Gateway        │  ◄───►  [ SQLite Database ]
                  │       (Node.js / Express)       │        (WAL Concurrent Mode)
                  └────────────────┬────────────────┘
                                   │ (REST APIs)
                                   ▼
                  ┌─────────────────────────────────┐
                  │      FastAPI AI Service         │
                  │   (Python / PyMuPDF / spaCy)    │  ◄───►  [ SentenceTransformers ]
                  └─────────────────────────────────┘        (all-MiniLM-L6-v2 cached)
```

---

## 🛠️ Tech Stack & Features

*   **React Frontend**: Tailwind CSS v4 custom glassmorphic styling, Recharts telemetry charts, SVG radial dials, and custom route authorization shields.
*   **Express Gateway**: JWT authentication, hashed SQLite user directories, and multipart middleware resolvers.
*   **FastAPI NLP Engine**: Taxonomic parsing using SpaCy N-grams, math-grounded Precision, Recall, and F1 calculations, SentenceTransformers cosine comparisons, and semantic RAG chunk indexing.
*   **Docker Orchestration**: Complete container files pre-caching neural network dependencies.

---

## ⚙️ Prerequisites

Before running the application, make sure your machine has the following tools installed:
*   [Docker Desktop](https://www.docker.com/products/docker-desktop/) (includes Docker Compose)
*   *Optional for local non-Docker development*: [Node.js (v18+)](https://nodejs.org/), [Python (3.10+)](https://www.python.org/)

---

## 🚀 Running the Project (With Docker)

Running the platform using Docker Compose is the recommended path as it sets up all networks, directories, and pre-caches the AI models automatically.

### 1. Configure Environment Variables
Create a `.env` file in the root directory:

```env
# Google Gemini API Key (Optional: falling back to local NLP synthesizers if empty)
GEMINI_API_KEY=your_gemini_api_key_here

# JWT Authentication secret
JWT_SECRET=ai_platform_super_secret_session_key
```

### 2. Launch the Stack
From the project root directory, run:

```bash
docker-compose up --build
```

### 3. Access the Services
Once container orchestration completes, the stack will be exposed at:
*   **Web Client (React App)**: [http://localhost](http://localhost) (Port `80`)
*   **API Gateway (Express)**: [http://localhost:5000](http://localhost:5000) (Port `5000`)
*   **AI Microservice (FastAPI)**: [http://localhost:8000](http://localhost:8000) (Port `8000`)

---

## 💻 Running the Project (Locally without Docker)

If you prefer to run services individually for debugging, follow these steps:

### 1. Start the FastAPI AI Service
```bash
cd ai-service
# (Optional) Create and activate virtual environment
python -m venv venv
venv\Scripts\activate   # Windows
source venv/bin/activate # macOS/Linux

# Install requirements
pip install -r requirements.txt

# Start the service
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Start the Express Gateway
```bash
cd backend
# Install dependencies
npm install

# Start the gateway
npm start
```

### 3. Start the React Frontend
```bash
cd frontend
# Install dependencies
npm install

# Run the dev server
npm run dev
```
Open your browser to [http://localhost:5173](http://localhost:5173) to access the client.

---

## 🧪 E2E Verification Workflow

Once the application is running, follow this candidate journey path to verify all components:

1.  **Sign Up / Log In**: Register an account on the splash screen to generate your session JWT.
2.  **Upload Resume**: Upload a PDF resume. The system will parse its contact info, group extracted skills by taxonomic domains (Frontend, Cloud, AI/ML, databases), and output a precise standalone ATS score.
3.  **Semantic Job Match**: Navigate to the Job Match screen, paste a targeted Job Description, and evaluate the radial circular dial representing F1, Recall, and Precision scores.
4.  **RAG Chat**: Open the RAG assistant console and ask questions like *"Why is my ATS score low?"* or *"What cloud skills am I missing?"*. The system will fetch raw database fragments and summarize your profile assets.
5.  **Mock Interview**: Generate an interview. Toggle the **Speech-to-Text** button to dictate technical answers in real time and submit the session to generate evaluation scores.
