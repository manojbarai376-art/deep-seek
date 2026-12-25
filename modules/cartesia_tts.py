import re
import requests
from config import CARTESIA_API_KEY, CARTESIA_VOICE_ID, CARTESIA_MODEL_ID

def generate_voice(text):
    clean_text = re.sub(r"```[\s\S]*?```", " Code niche diya gaya hai. ", text).strip()
    if not clean_text:
        return None

    res = requests.post(
        "https://api.cartesia.ai/tts/bytes",
        headers={
            "X-API-Key": CARTESIA_API_KEY,
            "Cartesia-Version": "2024-06-10",
            "Content-Type": "application/json",
        },
        json={
            "model_id": CARTESIA_MODEL_ID,
            "transcript": clean_text,
            "voice": {"mode": "id", "id": CARTESIA_VOICE_ID},
            "language": "hi",
            "output_format": {
                "container": "wav",
                "encoding": "pcm_f32le",
                "sample_rate": 44100,
            },
        },
        timeout=60,
    )
    res.raise_for_status()
    return res.content
