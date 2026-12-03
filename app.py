
from flask import Flask, request, jsonify
from flask_cors import CORS
from pypdf import PdfReader
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from io import BytesIO

app = Flask(__name__)
CORS(app)

app.config["MAX_CONTENT_LENGTH"] = 20 * 1024 * 1024


# HOME PAGE
@app.route("/")
def home():
    return jsonify({
        "message": "Resume Screening API is running successfully!",
        "status": "Running"
    })


# EXTRACT TEXT FROM PDF
def extract_resume_text(pdf_file):
    try:
        reader = PdfReader(BytesIO(pdf_file.read()))
        text = ""

        for page in reader.pages:
            text += (page.extract_text() or "") + " "

        return text.strip()

    except Exception as error:
        print("PDF Error:", error)
        return ""


# CALCULATE MATCHING SCORES
def calculate_matching(job_description, resumes):

    documents = [job_description]

    for resume in resumes:
        documents.append(resume["text"])

    vectorizer = TfidfVectorizer(
        stop_words="english",
        ngram_range=(1, 2)
    )

    matrix = vectorizer.fit_transform(documents)

    job_vector = matrix[0:1]
    resume_vectors = matrix[1:]

    similarities = cosine_similarity(
        job_vector,
        resume_vectors
    )[0]

    results = []

    for resume, score in zip(resumes, similarities):
        results.append({
            "name": resume["name"],
            "score": round(float(score) * 100, 2)
        })

    results.sort(
        key=lambda item: item["score"],
        reverse=True
    )

    for index, result in enumerate(results):
        result["rank"] = index + 1

    return results


# ANALYZE RESUMES
@app.route("/api/analyze", methods=["POST"])
def analyze_resumes():

    try:
        job_description = request.form.get(
            "job_description", ""
        ).strip()

        uploaded_files = request.files.getlist("resumes")

        if not job_description:
            return jsonify({
                "error": "Please enter a job description."
            }), 400

        if not uploaded_files:
            return jsonify({
                "error": "Please upload resumes."
            }), 400

        resumes = []

        for file in uploaded_files:

            if not file.filename.lower().endswith(".pdf"):
                continue

            text = extract_resume_text(file)

            if text:
                resumes.append({
                    "name": file.filename,
                    "text": text
                })

        if not resumes:
            return jsonify({
                "error": "No readable text found in PDF files."
            }), 400

        results = calculate_matching(
            job_description,
            resumes
        )

        return jsonify({
            "message": "Analysis completed successfully!",
            "total_candidates": len(results),
            "results": results
        })

    except Exception as error:

        print("Analysis Error:", error)

        return jsonify({
            "error": str(error)
        }), 500


# START SERVER
if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False,
        use_reloader=False
    )
