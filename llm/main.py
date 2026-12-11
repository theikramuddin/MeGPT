import os
import time
import json
from openrouter import OpenRouter
from dotenv import load_dotenv
from pypdf import PdfReader
from pydantic import BaseModel
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

app=FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


load_dotenv()

client=OpenRouter(api_key=os.getenv("OPEN_ROUTER_API_KEY"))
model="nvidia/nemotron-3.5-super-vl:free"

#parse resume
class Experience(BaseModel):
    company: str | None=None
    role: str | None=None
    duration: str | None=None
    description: str | None=None
    skills_used: list[str]=[]
    
class Resume(BaseModel):
    name: str | None=None
    email: str | None=None
    phone: str | None=None
    
    total_exp_years: float | None=None
    skills: list[str]=[]
    experiences: list[Experience]=[]
    education: list[str]=[]
    projects: list[str]=[]
    certificatoins: list[str]=[]

resume_schema=Resume.model_json_schema()

# class ChatRequest(BaseModel):
#     question: str

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    question: str
    history: list[ChatMessage] = []
    
# def ask_candidate(question: str, resume: Resume):
#     system_prompt=f"""
#     You are an AI assistant representing a job candidate.

# Below is everything you know about the candidate.

# {resume.model_dump_json(indent=2)}

# Rules:

# 1. Answer only using this information.

# 2. Never hallucinate.

# 3. If information is unavailable,
# say

# "I don't have enough information to answer that."

# 4. Be professional.

# 5. Answer as if HR is interviewing this candidate.
#     """
    
#     response=client.chat.send(
#         model=model,
#         messages=[{
#             "role": "system",
#             "content": system_prompt
#         },
#         {
#             "role": "user",
#             "content": question
#         }]
#     )
    
#     return response.choices[0].message.content


def ask_candidate(
    question: str,
    resume: Resume,
    history: list[ChatMessage]
):
    system_prompt = f"""
    You are an AI assistant representing a job candidate.

    Candidate resume:
    {resume.model_dump_json(indent=2)}

    Rules:
    1. Answer only using this information.
    2. Never hallucinate.
    3. If information is unavailable, say:
       "I don't have enough information to answer that."
    4. Be professional.
    """

    messages = [
        {
            "role": "system",
            "content": system_prompt
        }
    ]

    messages.extend([
        {
            "role": msg.role,
            "content": msg.content
        }
        for msg in history
        if msg.role in ["user", "assistant"]
    ])

    messages.append({
        "role": "user",
        "content": question
    })

    response = client.chat.send(
        model=model,
        messages=messages,
        temperature=1,
        stream=True
    )

    for chunk in response:
        if not chunk.choices:
            continue

        content = chunk.choices[0].delta.content

        if content:
            yield content

def parse_resume(resume_text):
    system_prompt=f"""
    You are an expert resume parser.

    Extract information from the resume based on its meaning,
    not only based on exact section headings.

    Different resumes may use different headings.

    For example:
    - Experience
    - Professional Experience
    - Work History
    - Employment
    - Internships

    These may all contain relevant experience.

    Skills may also appear in the skills section, work experience,
    internships or projects.

    Return ONLY valid JSON matching this schema:

    {resume_schema}

    Important rules:

    1. Do not invent information.
    2. If a value is not available, return null.
    3. If a list has no information, return an empty list.
    4. Include internships inside experiences.
    5. Extract skills mentioned across the entire resume.
    """
    
    user_prompt=f"""
    Parse the following resume:

    {resume_text}
    """
    
    message_system={
        "role": "system",
        "content": system_prompt
    }
    
    message_user={
        "role": "user",
        "content": user_prompt
    }
    
    messages=[message_system,message_user]
    response_format={
        "type": "json_object"
    }
    
    response=client.chat.send(model=model, messages=messages, response_format=response_format)
    raw_output=response.choices[0].message.content
    data=json.loads(raw_output)
    resume=Resume(**data)
    return resume

#pdf extraction
from pathlib import Path
def read_pdf(file_path: Path):
    reader=PdfReader(file_path)
    text=""
    for page in reader.pages:
        page_text=page.extract_text()
        if page_text:
            text+=page_text + "\n"
            
    return text


# @app.post("/chat")
# def chat(request: ChatRequest):
#     resume_text=read_pdf(Path("hassan-kazi-resume.pdf"))
#     resume=parse_resume(resume_text)
#     answer=ask_candidate(request.question, resume)
#     return {
#         "answer": answer
#     }
    

@app.post("/chat")
def chat(request: ChatRequest):

    resume_text = read_pdf(
        Path("Ikram_FDE_Resume.pdf")
    )

    resume = parse_resume(resume_text)

    return StreamingResponse(
        ask_candidate(
            request.question,
            resume,
            request.history
        ),
        media_type="text/plain"
    )


# prompt="what is sdlc give me the amswer in 50 words"
# message={
#     "role": "user",
#     "content": prompt
# }
# messages=[message]

# response=client.chat.send(messages=messages, model=model, temperature=1, stream=True)
# answer=response.choices[0].message.content
# for chunk in response:
#     answer=chunk.choices[0].delta.content
#     print(answer, end='', flush=True)
# print(response)


