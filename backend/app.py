from flask import Flask, jsonify, request
from flask_cors import CORS
from google import genai
from google.genai import types
from dotenv import load_dotenv

# load .env file secret code
load_dotenv()

app = Flask(__name__)
CORS(app)

# attempts=1 lagane se agar koi model busy/429 ho toh SDK 2 minute wait nahi karega, turant agle model par jayega
client = genai.Client(http_options={"retry_options": {"attempts": 1}})

# Sabse fast models ko pehle rakhein
MODELS_TO_TRY = ["gemini-2.5-flash-lite", "gemini-3.5-flash-lite", "gemini-3.8-flash"]


@app.route("/translate", methods=["POST"])
def translate():
    data = request.json
    user_text = data.get("text", "").strip()
    target_lang = data.get("target_lang", "Hindi").strip()

    if not user_text:
        return jsonify({"error": "Please enter the text!"}), 400

    # Special Rule for Hinglish
    hinglish_rule = ""
    if target_lang.lower() == "hinglish":
        hinglish_rule = "Note: Hinglish ka matlab hai ki Hindi bhasha ke shabdon ko Roman (English) alphabet mein likhna hai (jaise: 'Main kal ghar jaunga'), Devanagari script ka use bilkul mat karna."

    dynamic_system_prompt = f"""
    You are an extreme expert language scholar proficient in Hindi, English, Hinglish, and Sanskrit.
    The user will provide a sentence in any of these languages.
    Understand its true context (bhav), tense (kaal), and gender (ling),root, singular/plural and translate it naturally into '{target_lang}'.
    {hinglish_rule}

    STRICT RULES:
    1. If target_lang is 'Hindi', write the entire response strictly in pure Hindi using Devanagari script (e.g., 'सत्य की ही जीत होती है'), NOT Hinglish.
    2. If target_lang is 'English', write the entire response in clear, natural English.
    3. Do NOT add any greeting or self-introduction (like 'Namaskar' or 'I am a scholar'). Start directly with point 1.
    4. Keep the explanation concise and clear (under 120 words) for fast response.

    Always follow this exact format:
    1. {target_lang} Translation:
    (Translated text here)

    2. Meaning & Grammar (शब्दार्थ एवं भाव):
    (Brief bullet-point breakdown of key words, sandhi/grammar, and context in {target_lang})
    """

    last_error = ""
    for model_name in MODELS_TO_TRY:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=f"Is vakya ka {target_lang} mein anuvad karo:\n\n{user_text}",
                config=types.GenerateContentConfig(
                    system_instruction=dynamic_system_prompt,
                    temperature=0.3,
                    max_output_tokens=350,
                    thinking_config=types.ThinkingConfig(thinking_budget=256),
                ),
            )
            return jsonify({"result": response.text, "model_used": model_name})

        except Exception as e:
            last_error = str(e)
            # Agar model busy, not found (404), ya rate limit (429) ho toh agla model try karein
            if any(
                code in last_error
                for code in ["503", "UNAVAILABLE", "429", "404", "NOT_FOUND"]
            ):
                continue
            else:
                return jsonify({"error": last_error}), 500

    return (
        jsonify({"error": f"All Models are busy. Last error: {last_error}"}),
        503,
    )


# Yeh ekdam LEFT (0 indentation) par hona chahiye
if __name__ == "__main__":
    app.run(debug=True, port=5000)
