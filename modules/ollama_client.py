import os
import requests

GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
GROQ_MODEL = os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile")


def ask_ollama(user_text, history):
  if not GROQ_API_KEY:
    raise ValueError(
        "GROQ_API_KEY set nahi hai. Koyeb Environment Variables mein daalo."
    )

  messages = [{
      "role": "system",
      "content": (
          "Tumhara naam DeepSeek hai. Tum ek friendly Indian coding assistant"
          " ho. CRITICAL: Hamesha SIRF natural Hinglish (Hindi written in"
          " English letters) mein hi jawab do. Ek bhi poora English sentence"
          " mat likho (code ko chhod kar). Jab user 'Hello' ya 'Halo' bole, to"
          " jawab do: 'Hello bhai! Batao kya madad chahiye?'"
      ),
  }]

  for line in history[-6:]:
    if line.startswith("User: "):
      messages.append(
          {"role": "user", "content": line.replace("User: ", "", 1)}
      )
    elif line.startswith("Assistant: "):
      messages.append(
          {"role": "assistant", "content": line.replace("Assistant: ", "", 1)}
      )

  messages.append({"role": "user", "content": user_text})

  res = requests.post(
      "https://api.groq.com/openai/v1/chat/completions",
      headers={
          "Authorization": f"Bearer {GROQ_API_KEY}",
          "Content-Type": "application/json",
      },
      json={
          "model": GROQ_MODEL,
          "messages": messages,
          "temperature": 0.3,
      },
      timeout=60,
  )
  res.raise_for_status()
  return res.json()["choices"][0]["message"]["content"].strip()
