# MeGPT

MeGPT is a resume-based AI interview assistant. The idea is simple: instead of giving an AI assistant the same generic questions every time, you give it a resume and let it use that information to answer questions in context.

You can use it to practise interview questions, explain experience and projects, and prepare clearer answers based on the information in your resume.

This project is being built with a React frontend and a Python backend.

## What it does

- Reads resume information from a PDF.
- Uses an AI model through OpenRouter to understand the resume and respond to questions.
- Provides a chat interface for asking questions about the candidate's background.
- Keeps chat conversations in the frontend so you can return to previous chats.
- Supports streamed AI responses when streaming is enabled in both the frontend and backend.

> **Project status:** MeGPT is a work in progress. Features and setup instructions may change as development continues.

## Tech stack

**Frontend**
- React
- Vite
- JavaScript
- CSS

**Backend**
- Python
- FastAPI
- Pydantic
- PDF text extraction
- OpenRouter API

## Project structure

The repository is organised into a frontend and a backend:

```text
MeGPT/
├── frontend/
│   ├── public/
│   ├── src/
│   ├── .env
│   ├── package.json
│   └── vite.config.js
│
├── llm/
│   ├── .venv/
│   ├── .env
│   ├── Ikram_FDE_Resume.pdf
│   └── main.py
│
├── .gitignore
└── package.json
```

Your local `.env` files, Python virtual environment, Node dependencies, and personal resume are intentionally excluded from Git.

## Getting started

You'll need:

- Node.js and npm
- Python 3.10 or newer
- An OpenRouter API key

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd MeGPT
```

### 2. Set up the backend

Open a terminal and move into the backend folder:

```bash
cd llm
```

Create and activate a virtual environment.

**Windows PowerShell:**

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install the Python packages used by `main.py`. If the project has a `requirements.txt`, use:

```bash
pip install -r requirements.txt
```

Create an `.env` file inside `llm/` and add your OpenRouter key:

```env
OPEN_ROUTER_API_KEY=your_openrouter_api_key
```

Keep this key private. Do not commit your `.env` file or paste your API key into source code.

Make sure your resume PDF is available at the path configured in `main.py`. For the current local setup, the file shown in the project is:

```text
llm/Ikram_FDE_Resume.pdf
```

Start the API:

```bash
uvicorn main:app --reload
```

The backend should be available at:

```text
http://127.0.0.1:8000
```

FastAPI's interactive API documentation is usually available at:

```text
http://127.0.0.1:8000/docs
```

### 3. Set up the frontend

Open a second terminal from the project root:

```bash
cd frontend
npm install
```

If the frontend reads the backend URL from an environment variable, create `frontend/.env` and set it to your local API address. Use the variable name expected by the frontend code. For example:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Start the Vite development server:

```bash
npm run dev
```

Open the local URL printed in your terminal, commonly:

```text
http://localhost:5173
```

## How it works

1. The backend extracts text from the selected resume PDF.
2. The resume text is sent to an AI model through OpenRouter so it can be understood in a structured way.
3. You ask a question through the chat interface.
4. The frontend sends the question to the FastAPI backend.
5. The backend uses the resume context to generate an answer and sends it back to the chat.

If streaming is enabled, the answer appears progressively instead of waiting for the complete response.

## A note about privacy

The resume may contain personal information such as an email address, phone number, employment history, and education details. Use a resume you are comfortable processing, keep API keys private, and understand that resume content sent to an AI provider is processed according to that provider's terms and privacy policy.

Do not commit personal resumes or environment files to a public repository.

## Current limitations

- The project is still under active development.
- The backend currently uses a locally configured resume PDF; multi-user resume uploads may be added later.
- Chat history stored in the browser is local to that browser and is not automatically shared across devices.
- AI-generated answers can be inaccurate. Review important details and never treat generated interview answers as a substitute for your own experience.

## Contributing

This is an evolving personal project, and suggestions are welcome. If you find a bug or have an idea that could make the interview experience better, feel free to open an issue or submit a pull request.

## Author

Built by **Ikram** as a hands-on project exploring AI applications, Python, FastAPI, and React.
