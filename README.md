# BriefReady
### Evidence-First AI Requirement Clarity System

**Know what is requested. Detect what is assumed. Clarify before coding.**

BriefReady transforms unstructured client project requests into structured, editable project briefs. It helps development teams identify confirmed requirements, unclear decisions, missing information, potential assumptions, and future possibilities before development begins.

> **AI extracts. The backend checks evidence. A human decides.**

[Live Application](https://brief-ready-rouge-six.vercel.app) · [Backend API](https://briefready-1fip.onrender.com) · [API Documentation](https://briefready-1fip.onrender.com/docs)

---

## The Problem

Client project requests are often incomplete, ambiguous, or open to interpretation.

For example:

"Build a modern e-commerce website with a good user experience. Payment may be required later."

Before development begins, a team needs to understand:

- What has the client explicitly requested?
- Which requirements are unclear?
- What important decisions are missing?
- Which features are merely assumptions?
- What should be clarified before implementation?

Without a structured process, developers may mistake assumptions for requirements, leading to scope misunderstandings, rework, and wasted time.

## Our Solution

BriefReady uses AI-assisted requirement extraction and backend evidence validation to make uncertainty visible.

Users submit a client request and receive a structured analysis that separates explicit requirements from unresolved decisions and possible interpretations.

## Key Features

### 1. Requirement Evidence Trail
- Extracts individual project requirements.
- Displays supporting quotations from the original client request.
- Allows users to inspect the evidence associated with each finding.

### 2. Uncertainty Classification
Organizes findings into three categories:

- **Confirmed:** A requirement has supporting evidence in the original request.
- **Unclear:** The request contains ambiguity or insufficient detail.
- **Missing:** An important requirement or decision has not been specified.

### 3. Backend Evidence Validation
- Checks whether extracted quotations exist in the original request.
- Uses whitespace-normalized exact quotation matching.
- Downgrades a Confirmed requirement to Unclear when its supporting quotation cannot be found.

**Important:** Exact quotation matching verifies quotation presence, not semantic correctness. Human review remains essential.

### 4. Potential Assumptions
- Separates possible interpretations from confirmed requirements.
- Allows users to approve or reject assumptions independently.

### 5. Future Possibilities
Identifies features mentioned as potential future additions without automatically treating them as current project scope.

### 6. Priority-Based Clarification Questions
- Generates questions to resolve ambiguity and missing decisions.
- Assigns priority levels.
- Explains why each question matters.
- Links questions to related requirements.

### 7. Editable Project Brief
- Generates a structured project brief.
- Allows users to edit the generated content.
- Supports copying the brief for further discussion and planning.

### 8. Human Review
- Supports reviewing and resolving findings.
- Keeps human review separate from client approval.
- Makes human judgement part of the workflow.

---

## How It Works

1. The user submits an unstructured client request.
2. The frontend sends the request to the FastAPI backend.
3. The backend uses Google's Gemini API to generate structured analysis.
4. Pydantic validates the response structure.
5. The evidence validator checks whether extracted quotations appear in the original request.
6. Unsupported Confirmed findings are downgraded to Unclear.
7. The frontend displays requirements, assumptions, future possibilities, and clarification questions.
8. The user reviews the findings and edits the generated project brief.

---

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | Next.js |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Backend | Python |
| API framework | FastAPI |
| Data validation | Pydantic |
| AI integration | Google Gemini API |
| Frontend deployment | Vercel |
| Backend deployment | Render |
| Testing | Pytest and Playwright |

---

## Architecture

```text
             User
               |
               v
       Next.js Frontend
               |
               | POST JSON
               v
        FastAPI Backend
               |
               v
          Gemini API
               |
               v
      Structured AI Output
               |
               v
       Pydantic Validation
               |
               v
      Evidence Validation
               |
               v
       Analysis Response
               |
               v
       Results Dashboard
               |
               v
      Human Review & Editing
```

---

## Run Locally

### Prerequisites

Install the following:

- Python 3.13 or compatible Python version
- Node.js 24 or compatible supported version
- npm
- Git
- A Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/varalakshmi-kanneganti/BriefReady.git
cd BriefReady
```

### 2. Set up the backend

```powershell
cd backend

python -m venv .venv

.\.venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

Create a `.env` file inside the `backend` directory:

```env
GEMINI_API_KEY=your_gemini_api_key
FRONTEND_URL=http://localhost:3000
```

Replace the placeholder with your own API key. Never commit the `.env` file.

Start the backend:

```powershell
uvicorn app.main:app --reload
```

Backend:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

Health check:

`http://127.0.0.1:8000/health`

### 3. Set up the frontend

Open another terminal:

```powershell
cd frontend

npm install
```

Create `.env.local` inside the `frontend` directory:

```env
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

Start the frontend:

```powershell
npm run dev
```

Open:

`http://localhost:3000`

---

## Testing

### Backend tests

From the backend directory, with the virtual environment activated:

```powershell
pytest
```

### Frontend linting

```powershell
npm run lint
```

### Production build check

```powershell
npm run build
```

### End-to-end tests

```powershell
npm run test:e2e
```

### Current test evidence

The development test record includes:

- 13 backend tests passed.
- 6 Playwright end-to-end tests passed.
- 10 realistic client requests tested using the deployed application.
- Empty input and minimum-length validation checked.
- Multiline request handling checked.
- Malformed JSON request rejected with HTTP 422.
- Production deployment and incognito access checked.
- Mobile layout checked.

These results describe the tests performed during development. They do not establish perfect AI accuracy or guarantee that every interpretation is correct.

---

## Known Limitations

BriefReady is an MVP focused on requirement clarity and evidence-backed review.

- Evidence validation checks quotation presence, not complete semantic correctness.
- AI-generated classifications and questions require human review.
- Human review and assumption decisions are held in browser session state and may be lost after refreshing the page.
- No user accounts or persistent database are currently implemented.
- The quality of the generated analysis depends on the clarity of the submitted request and the AI response.
- Internet connectivity and availability of the backend and AI service are required for live analysis.

These limitations are stated deliberately so users understand what the current product does and does not guarantee.

---

## Future Roadmap

Potential improvements include:

1. Stronger semantic evidence-support evaluation.
2. Persistent project briefs and human review decisions.
3. Exporting briefs into downloadable document formats.
4. Improved handling of contradictions and changing requirements.
5. Team collaboration and project-level review workflows.

These are future possibilities, not claims about currently implemented functionality.

---

## Security

- Gemini API credentials are stored on the backend.
- API keys must never be committed to GitHub.
- Frontend configuration contains only the public backend API base URL.
- Never publish private credentials in screenshots, documentation, or source code.

---

## Team

**BriefReady — BuildWithBold Hackathon, Round 2**

- Bharath Vankayala
- Varalakshmi Kanneganti

---

## Our Vision

We believe software development should begin with clarity, not assumptions.

BriefReady helps teams understand what clients have actually requested, identify what remains uncertain, and ask better questions before development begins.

**AI extracts. The backend checks evidence. A human decides.**
