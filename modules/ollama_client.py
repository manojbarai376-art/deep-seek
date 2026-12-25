import os
import requests

GROQ_API_KEY = os.environ.get("GROQ_API_KEY")
GROQ_MODEL = os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"


def ask_ollama(user_text, history=None):
    if not GROQ_API_KEY:
        return "Error: GROQ_API_KEY set nahi hai. Vercel Environment Variables mein add karo."

    if history is None:
        history = []

    messages = [
        {
            "role": "system",
            "content": (
                "Tumhara naam DeepSeek hai. Tum ek smart, friendly AI voice assistant ho. "
                "CRITICAL: Hamesha SIRF natural Hinglish (English letters) mein hi jawab do. "
                "Code blocks ko chhod kar Devanagari ya Hindi font mat likho. Jawab chhota aur direct rakho."
            ),
        }
    ]

    for msg in history[-10:]:
        if isinstance(msg, dict) and "role" in msg and "content" in msg:
            messages.append({"role": msg["role"], "content": msg["content"]})

    messages.append({"role": "user", "content": user_text})

    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json",
    }

    payload = {
        "model": GROQ_MODEL,
        "messages": messages,
        "temperature": 0.7,
        "max_tokens": 512,
    }

    resp = requests.post(GROQ_URL, headers=headers, json=payload, timeout=25)
    if not resp.ok:
        return f"Groq Error ({resp.status_code}) [model={GROQ_MODEL}]: {resp.text}"

    data = resp.json()
    return data["choices"][0]["message"]["content"]
