const Groq = require("groq-sdk");
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

// Temperature map — mode অনুযায়ী variation
const TEMPERATURE = {
  general: 0.4,   // Fast, focused
  thinking: 0.7,  // More reasoning
  deep: 0.8,      // Creative + analytical
  default: 0.4,
};

async function analyzeWithGroq(systemPrompt, userContext, mode = "default", history = [], retries = 3) {
  const temperature = TEMPERATURE[mode] ?? TEMPERATURE.default;

  // History আসে [{role:"user",content:"..."},{role:"assistant",content:"..."}] আকারে
  const safeHistory = Array.isArray(history) ? history.slice(-10) : []; // শেষ ১০টা turn যথেষ্ট, পুরো history পাঠালে token খরচ বাড়ে

  for (let i = 0; i < retries; i++) {
    try {
      const response = await groq.chat.completions.create({
        model: MODEL,
        temperature,
        messages: [
          { role: "system", content: systemPrompt },
          ...safeHistory,
          { role: "user", content: userContext },
        ],
      });
      return response.choices[0].message.content;
    } catch (err) {
      if (i === retries - 1) throw err;
      await new Promise(r => setTimeout(r, 1000 * (i + 1)));
      console.log(`Retry ${i + 1}...`);
    }
  }
}

module.exports = { analyzeWithGroq };
