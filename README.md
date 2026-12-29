# CareerForge AI

A professional resume builder designed for students, freshers, and job seekers. Build a resume in the browser, choose from 16 single- and two-column templates, review your details, compare job-description keywords, and export an A4 PDF.

## Live demo

**[Open the resume builder](https://harireddyyella.github.io/careerforge-ai/)** (GitHub Pages). No installation required. The hosted demo runs the editor, templates, offline writing helper, keyword checklist and PDF export entirely in the browser. Local Ollama AI requires the Node.js backend described below.

## Features

- Live resume editor and gallery with 16 templates, accent colours and fictional example resumes for each design
- Twelve single-column and four two-column layouts, including fresher, technical, executive, academic and creative designs
- Switch templates without changing your resume content, or explicitly load a sample to start over
- Personal information, skills, education, projects, experience and certifications
- Browser-local draft storage; no sign-up or database
- Offline writing helper for summaries and cover letters
- Optional **real local LLM integration via Ollama** (disabled until configured)
- Resume readiness checklist and illustrative keyword overlap; not a certified ATS score
- Print-to-PDF using your browser's **Save as PDF**
- Docker, Compose, non-root container, health endpoint, GitHub Actions CI and automated tests

## Run locally

Requires Node.js 22 or newer. No third-party npm dependencies.

```bash
git clone https://github.com/harireddyyella/careerforge-ai.git
cd careerforge-ai
npm start
```

Open http://localhost:3000. A fictional example is shown initially. Select **Browse 16 templates** to explore the designs, or load the selected design’s example from the Design tab. Select **New resume** to start from a blank draft.

## Enable local AI (optional)

Install Ollama from its official website, start it, and download a supported model (for example, `llama3.2:3b`). Then start CareerForge with the model configured:

```bash
ollama pull llama3.2:3b
OLLAMA_MODEL=llama3.2:3b npm start
```

Enable **Local AI** in the writing assistant settings. The app asks before sending resume fields and the job description to the configured Ollama instance. Name, email, phone, location and portfolio fields are excluded from model requests; avoid putting private details into free-text fields. By default Ollama is on localhost. Generated content must be checked for accuracy.

Without Ollama the app uses deterministic, template-based writing suggestions, clearly labelled offline. It does not pretend the offline helper is an LLM.

## DevOps workflow

```text
Developer → GitHub → GitHub Actions → Syntax checks + unit/API tests
                                   → Docker build → Health smoke test
                                                    → Deployment-ready image
```

### Docker

```bash
docker compose up --build
```

Open http://localhost:3000. Stop the container with `docker compose down`.

To use Ollama from Docker, configure `OLLAMA_MODEL` and, if required, `OLLAMA_URL`. The Ollama server must be reachable from the container. Do not expose Ollama to the public internet.

### Verification

```bash
npm run check
npm test
curl http://localhost:3000/health
```

GitHub Actions runs validation, tests and container smoke testing on changes to main and pull requests. The separate Pages workflow automatically publishes the browser-only demo from the public directory.

## Architecture

- **Frontend:** dependency-free HTML, CSS, ES modules
- **Backend:** Node.js HTTP server
- **AI:** optional local Ollama generation; deterministic fallback
- **Storage:** browser localStorage; drafts stay with the browser and can be cleared
- **DevOps:** Docker, Compose and GitHub Actions
- **Health:** GET /health returns a JSON status

## Limitations

Single-column templates are usually the safer choice for ATS parsing; two-column layouts are available for visual presentation. There is no authentication or cloud database. The public GitHub Pages demo has no AI backend. Readiness is an editorial heuristic, not a hiring decision or a real ATS test. Job keyword matching is lexical, not semantic. The browser's print dialog handles PDF creation; pagination depends on content length. The local model requires a separate installation and is optional. Don't invent experience or certifications, and review AI-generated drafts before submitting.
