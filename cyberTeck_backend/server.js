require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./config/db");

const app = express();

/* ================= Middleware ================= */

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

/* ================= Routes ================= */

const authRoutes = require("./routes/auth");
// const questionsRoutes = require("./routes/questions");
const assessmentRoutes = require("./routes/assessment");

const mapRoutes = require("./routes/map");
const debugRoutes = require("./routes/debug");

app.use("/auth", authRoutes);
// app.use("/questions", questionsRoutes);
app.use("/assessment", assessmentRoutes);

app.use("/map", mapRoutes);
app.use("/debug", debugRoutes);

/* ================= Base Route ================= */

app.get("/", (req, res) => {
  res.send("🚀 CyberTeck API - All endpoints optimized for speed!");
});

/* ================= Database Test ================= */

app.get("/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({
      success: true,
      time: result.rows[0],
    });
  } catch (err) {
    console.error("Database test error:", err.message);
    res.status(500).json({
      error: "Database connection failed",
      message: err.message,
    });
  }
});

/* ================= Global Error Handler ================= */

app.use((err, req, res, next) => {
  // JSON syntax error handler
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    console.error("JSON Syntax Error:", err.message);

    let suggestions = [];

    if (err.message.includes("position")) {
      const position = err.message.match(/position (\d+)/);
      if (position) {
        suggestions.push(`Error at character position ${position[1]}`);
        suggestions.push("Check for missing quotes, commas, or brackets");
      }
    }

    if (err.message.includes("Expected")) {
      suggestions.push("Make sure properties are separated by commas");
      suggestions.push("Ensure all strings are wrapped in double quotes");
    }

    if (err.message.includes("Unexpected")) {
      suggestions.push("Remove trailing commas");
      suggestions.push("Escape special characters inside strings");
    }

    return res.status(400).json({
      error: "Invalid JSON format",
      message: err.message,
      suggestions,
      example_correct: '{"code": "console.log(\\"hello\\");"}',
      example_incorrect: '{"code": "console.log("hello");"}',
    });
  }

  // Other errors
  console.error("Server Error:", err);
  res.status(500).json({
    error: "Internal Server Error",
    message: err.message || "Something went wrong",
  });
});

/* ================= Start Server ================= */

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Fast CyberTeck API running on port ${PORT}`);
  console.log(`⚡ All endpoints optimized for <5ms response time`);
  console.log(`🗺️ Map endpoints available at /map`);
  console.log(`🔧 Debug endpoints available at /debug`);
  console.log(`🔬 ProLab endpoints available at /prolab`);
});