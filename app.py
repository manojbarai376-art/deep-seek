from flask import Flask, render_template, request, jsonify, Response  # type: ignore[import-not-found]
from modules.ollama_client import ask_ollama
from modules.cartesia_tts import generate_voice

app = Flask(__name__)
chat_history = []


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json() or {}
    user_text = data.get("message", "").strip()
    image_data_url = data.get("image", None)
    history = data.get("history", chat_history)

    if not user_text and not image_data_url:
        return jsonify({"error": "Empty message"}), 400

    try:
        reply = ask_ollama(user_text, history=history, image_data_url=image_data_url)
        chat_history.append({"role": "user", "content": user_text or "Sent an image"})
        chat_history.append({"role": "assistant", "content": reply})
        return jsonify({"reply": reply})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/tts", methods=["POST"])
def tts():
    data = request.get_json() or {}
    text = data.get("text", "").strip()
    try:
        audio_bytes = generate_voice(text)
        if not audio_bytes:
            return jsonify({"error": "No speakable text"}), 400
        return Response(audio_bytes, mimetype="audio/wav")
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=True)
