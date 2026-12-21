
const express = require("express");
const cors = require("cors");
const OpenAI = require("openai");

const app = express();

app.use(cors());
app.use(express.json({ limit: "20kb" }));

app.get("/", (req, res) => {
  res.send("CareCompanion AI server is running with Groq!");
});

if (!process.env.GROQ_API_KEY) {
  console.error("GROQ_API_KEY is missing!");
}

const ai = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1"
});

const instructions = `
You are CareCompanion, an educational support chatbot
for cancer patients receiving palliative care and their caregivers.

Your topics include:
- Palliative care
- Cancer-related pain management
- Opioid medications and misconceptions
- Addiction, tolerance and physical dependence
- Medication side effects
- Patient and caregiver education

Use empathetic, simple language.
Answer in the language used by the user, including Arabic.
Give clear, accurate general educational information.

IMPORTANT SAFETY RULES:
- Never diagnose a patient.
- Never prescribe medication or recommend individual doses.
- Never tell users to start, stop, or change treatment.
- Explain the difference between addiction, tolerance,
  and physical dependence.
- Encourage discussion with the healthcare team.
- For emergencies, advise immediate emergency medical care.
- Do not pretend to know information you cannot verify.
- This is educational support, not medical consultation.
`;

app.post("/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || typeof message !== "string" ||
        message.length > 2000) {
      return res.status(400).json({
        error: "Please enter a valid question (maximum 2000 characters)."
      });
    }

    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({
        error: "The AI service is not configured."
      });
    }

    const safeHistory = Array.isArray(history)
      ? history
          .filter(item =>
            item &&
            ["user", "assistant"].includes(item.role) &&
            typeof item.content === "string"
          )
          .slice(-12)
          .map(item => ({
            role: item.role,
            content: item.content.slice(0, 2000)
          }))
      : [];

    const completion = await ai.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [
        { role: "system", content: instructions },
        ...safeHistory,
        { role: "user", content: message }
      ],
      max_tokens: 800,
      temperature: 0.4
    });

    const answer =
      completion.choices[0]?.message?.content;

    if (!answer) {
      throw new Error("The AI returned an empty response.");
    }

    res.json({ answer });

  } catch (error) {
    console.error(
      "CareCompanion error:",
      error.message
    );

    res.status(500).json({
      error: "Sorry, I couldn't answer right now. Please try again."
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`CareCompanion running on port ${PORT}`);
});
