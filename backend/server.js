require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const pool = require("./config/db");

const app = express();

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
