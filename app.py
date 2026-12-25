from flask import Flask, render_template, request, jsonify, Response
from modules.ollama_client import ask_ollama
from modules.cartesia_tts import generate_voice

app = Flask(__name__)
chat_history = []

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json()
    user_text = data.get("message", "").strip()
    if not user_text:
        return jsonify({"error": "Empty message"}), 400

    try:
        reply = ask_ollama(user_text, chat_history)
        chat_history.append(f"User: {user_text}")
        chat_history.append(f"Assistant: {reply}")
        return jsonify({"reply": reply})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/tts", methods=["POST"])
def tts():
    data = request.get_json()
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
