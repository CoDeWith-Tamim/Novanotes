require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const pool = require("./config/db");

const app = express();

// Render প্রক্সির পেছনে আসল ক্লায়েন্ট IP পেতে (rate limit ঠিকমতো কাজ করার জন্য)
app.set("trust proxy", 1);

async function connectDB() {
  try {
    await pool.query("SELECT NOW()");
    console.log("🚀 Database is ready");
  } catch (err) {
    console.error("❌ Database connection failed:", err.message);
    console.error("⚠️ Continuing without database: /api/notes will fail, /api/ai still works");
  }
}

connectDB();

app.use(helmet());
app.use(cors());

// AI রুটে অপব্যবহার ঠেকাতে: প্রতি IP থেকে ১৫ মিনিটে সর্বোচ্চ ৩০টা অনুরোধ
app.use(
  "/api/ai",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: "Too many requests. Please try again later." },
  })
);
// সব ক্লায়েন্ট মিলিয়ে সর্বমোট সীমা: IP-ভিত্তিক সীমা এড়ানো গেলেও Groq কোটা বাঁচবে
// সীমা বদলাতে Render-এর env-এ GLOBAL_AI_LIMIT_PER_HOUR দিন (ডিফল্ট ১২০)
app.use(
  "/api/ai",
  rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: Number(process.env.GLOBAL_AI_LIMIT_PER_HOUR) || 120,
    keyGenerator: () => "global",
    standardHeaders: false,
    legacyHeaders: false,
    message: { success: false, error: "Demo is busy right now. Please try again later." },
  })
);

app.use(express.json());

app.use("/api/ai", require("./routes/ai"));
app.use("/api/notes", require("./routes/notes"));

app.get("/health", (req, res) => {
  res.json({
    status: "✅ DevNotes Backend Running",
    groq: process.env.GROQ_API_KEY
      ? "🔑 API Key Loaded"
      : "❌ API Key Missing"
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
