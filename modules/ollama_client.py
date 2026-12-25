import os
import requests

GROQ_API_KEY = os.environ.get("GROQ_API_KEY")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODELS_URL = "https://api.groq.com/openai/v1/models"

def get_active_model():
    """Tumhare Groq account mein jo bhi model available hai, usko auto-select karta hai."""
    headers = {"Authorization": f"Bearer {GROQ_API_KEY}"}
    try:
        r = requests.get(GROQ_MODELS_URL, headers=headers, timeout=10)
        if r.ok:
            models = [m["id"] for m in r.json().get("data", [])]
            # Fast aur acche chat models ko priority
            preferred = [
                "llama-3.1-8b-instant",
                "llama3-8b-8192",
                "llama3-70b-8192",
                "mixtral-8x7b-32768",
                "gemma2-9b-it",
            ]
            for p in preferred:
                if p in models:
                    return p
            # Agar koi bhi text model mile to usko utha lo
            for m in models:
                if "whisper" not in m and "guard" not in m and "tts" not in m:
                    return m
    except Exception:
        pass
    return "llama-3.1-8b-instant"


def ask_ollama(user_text, history=None):
    if not GROQ_API_KEY:
        return "Error: GROQ_API_KEY set nahi hai. Vercel Environment Variables mein add karo."

    if history is None:
        history = []

    model_name = os.environ.get("GROQ_MODEL") or get_active_model()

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
        "model": model_name,
        "messages": messages,
        "temperature": 0.7,
        "max_tokens": 512,
    }

    resp = requests.post(GROQ_URL, headers=headers, json=payload, timeout=25)
    if not resp.ok:
        return f"Groq Error ({resp.status_code}) [model={model_name}]: {resp.text}"

    data = resp.json()
    return data["choices"][0]["message"]["content"]
