
const express = require("express");
const cors = require("cors");
const OpenAI = require("openai");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("CareCompanion AI server is running!");
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.post("/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Please enter a question."
      });
    }

    const response = await openai.responses.create({
      model: "gpt-4.1-mini",
      instructions: `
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
Answer in the language used by the user.
Provide accurate general educational information.

Never diagnose, prescribe, recommend individual medication
doses, or tell users to change prescribed treatment.
Do not replace doctors or nurses.
If information is uncertain, say so.
Encourage users to contact their healthcare team.
For emergencies, advise immediate emergency medical care.
This is an educational tool, not a medical consultation.
      `,
      input: [
        ...history,
        { role: "user", content: message }
      ]
    });

    res.json({
      answer: response.output_text
    });

  } catch (error) {
    console.error("CareCompanion error:", error.message);

    res.status(500).json({
      error: "Sorry, I couldn't answer right now. Please try again."
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`CareCompanion running on port ${PORT}`);
});
