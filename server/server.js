const express = require("express");
const cors = require("cors");
require("dotenv").config();
const OpenAI = require("openai");

const app = express();

app.use(cors());
app.use(express.json());

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

app.post("/api/interview", async (req, res) => {
  try {
    const { mode, topic, questionType, question, answer } = req.body;

    let system = "";
    let prompt = "";

    if (mode === "question") {
      system = `
You are an expert technical interviewer.

Generate ONLY topic-specific interview questions.

Return ONLY JSON:
{
  "question": "...",
  "hint": "...",
  "difficulty": "Easy|Medium|Hard"
}
`;

      prompt = `
Topic: ${topic}
Question type: ${questionType}

Rules:
- Python → only Python interview questions
- Machine Learning → only ML questions
- DSA → only DSA questions
- DBMS → only DBMS questions
- AI & Deep Learning → only AI questions
- HR → only HR questions

Never ask "Tell me about yourself" unless HR.
Generate one realistic question.
`;
    }

    if (mode === "evaluation") {
      system = `
You are a strict technical interviewer.

Evaluate the answer realistically.

Return ONLY JSON:
{
  "score": 1,
  "strengths": ["..."],
  "improvements": ["..."],
  "model_answer": "..."
}
`;

      prompt = `
Question:
${question}

Candidate answer:
${answer}
`;
    }

    const response = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: system },
        { role: "user", content: prompt }
      ],
      temperature: 0.7
    });

    const text = response.choices[0].message.content;
    const clean = text.replace(/```json|```/g, "").trim();

    res.json(JSON.parse(clean));

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "AI request failed" });
  }
});

app.listen(5000, () => {
  console.log("Server running on port 5000");
});