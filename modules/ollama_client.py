import os
import requests

GROQ_API_KEY = os.environ.get("GROQ_API_KEY")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODELS_URL = "https://api.groq.com/openai/v1/models"

BAD_KEYWORDS = (
    "whisper",
    "guard",
    "tts",
    "orpheus",
    "canopylabs",
    "playai",
    "audio",
    "speech",
    "distil-whisper",
    "embed",
    "safeguard",
)


def get_active_model(needs_vision=False):
    headers = {"Authorization": f"Bearer {GROQ_API_KEY}"}
    try:
        r = requests.get(GROQ_MODELS_URL, headers=headers, timeout=10)
        if r.ok:
            models = [m["id"] for m in r.json().get("data", [])]
            if needs_vision:
                vision_preferred = [
                    "meta-llama/llama-4-scout-17b-16e-instruct",
                    "meta-llama/llama-4-maverick-17b-128e-instruct",
                    "llama-3.2-11b-vision-preview",
                    "llama-3.2-90b-vision-preview",
                ]
                for vp in vision_preferred:
                    if vp in models:
                        return vp
                for m in models:
                    low = m.lower()
                    if ("vision" in low or "scout" in low or "maverick" in low) and not any(b in low for b in BAD_KEYWORDS):
                        return m
            else:
                preferred = [
                    "llama-3.3-70b-versatile",
                    "llama-3.1-8b-instant",
                    "meta-llama/llama-4-scout-17b-16e-instruct",
                    "openai/gpt-oss-120b",
                    "openai/gpt-oss-20b",
                    "qwen/qwen3-32b",
                    "llama3-8b-8192",
                    "llama3-70b-8192",
                    "gemma2-9b-it",
                ]
                for p in preferred:
                    if p in models:
                        return p
                for m in models:
                    low = m.lower()
                    if not any(b in low for b in BAD_KEYWORDS):
                        return m
    except Exception:
        pass
    return "meta-llama/llama-4-scout-17b-16e-instruct" if needs_vision else "llama-3.1-8b-instant"


def ask_ollama(user_text, history=None, image_data_url=None):
    if not GROQ_API_KEY:
        return "Error: GROQ_API_KEY set nahi hai. Vercel Environment Variables mein add karo."

    if history is None:
        history = []

    needs_vision = bool(image_data_url)
    model_name = os.environ.get("GROQ_MODEL") if not needs_vision else None
    if not model_name:
        model_name = get_active_model(needs_vision=needs_vision)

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

    if needs_vision:
        messages.append({
            "role": "user",
            "content": [
                {"type": "text", "text": user_text or "Is photo mein kya hai? Simple Hinglish mein batao."},
                {"type": "image_url", "image_url": {"url": image_data_url}},
            ],
        })
    else:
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

    resp = requests.post(GROQ_URL, headers=headers, json=payload, timeout=30)
    if not resp.ok:
        return f"Groq Error ({resp.status_code}) [model={model_name}]: {resp.text}"

    data = resp.json()
    return data["choices"][0]["message"]["content"]
