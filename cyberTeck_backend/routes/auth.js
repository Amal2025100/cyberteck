const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const authMiddleware = require("../middleware/authMiddleware");
require("dotenv").config();

// =======================
// REGISTER
// =======================
router.post("/register", async (req, res) => {
  try {
    console.log("Request body:", req.body);
    console.log("Content-Type:", req.headers['content-type']);
    
    const { username, email, password, full_name } = req.body;

    if (!username || !email || !password || !full_name) {
      console.log("Missing fields:", { username, email, password: !!password, full_name });
      return res.status(400).json({ message: "Missing required fields" });
    }

    const exists = await pool.query(
      "SELECT player_id FROM players WHERE email=$1 OR username=$2",
      [email, username]
    );

    if (exists.rows.length > 0) {
      return res.status(409).json({ message: "User already exists" });
    }

    const hash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO players (username, email, password_hash, full_name)
       VALUES ($1, $2, $3, $4)
       RETURNING player_id, username, email, skill_level, total_xp`,
      [username, email, hash, full_name]
    );

    res.status(201).json({
      message: "Registered successfully",
      user: result.rows[0],
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =======================
// LOGIN
// =======================
router.post("/login", async (req, res) => {
  try {
    console.log("Login request body:", req.body);
    
    const { email, password } = req.body;

    const userResult = await pool.query(
      "SELECT * FROM players WHERE email=$1",
      [email]
    );

    console.log("User found:", userResult.rows.length > 0);

    if (userResult.rows.length === 0) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const user = userResult.rows[0];
    console.log("Comparing password for user:", user.username);

    const valid = await bcrypt.compare(password, user.password_hash);
    console.log("Password valid:", valid);
    
    if (!valid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { player_id: user.player_id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      message: "Login success",
      token,
      user: {
        player_id: user.player_id,
        username: user.username,
        email: user.email,
        skill_level: user.skill_level,
        total_xp: user.total_xp,
      },
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =======================
// PROFILE (Protected)
// =======================
router.get("/profile", authMiddleware, async (req, res) => {
  try {
    const playerId = req.player.player_id;

    // Get user data from database
    const userResult = await pool.query(
      `SELECT player_id, username, email, skill_level, total_xp, current_rank,
              created_at, updated_at
       FROM players WHERE player_id=$1`,
      [playerId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const userData = userResult.rows[0];

    // Get latest assessment results if available
    const assessmentResult = await pool.query(
      `SELECT assessment_data, recommended_level, confidence_score, completed_at
       FROM player_assessments 
       WHERE player_id = $1 
       ORDER BY completed_at DESC 
       LIMIT 1`,
      [playerId]
    );

    // Get player progress statistics
    const progressStats = await pool.query(
      `SELECT 
         COUNT(*) as total_attempts,
         COUNT(CASE WHEN is_correct = true THEN 1 END) as correct_answers,
         AVG(time_taken) as avg_time_taken
       FROM player_progress 
       WHERE player_id = $1`,
      [playerId]
    );

    // Build dynamic profile data
    const profileData = {
      ...userData,
      assessment: assessmentResult.rows[0] || null,
      statistics: progressStats.rows[0] || {
        total_attempts: 0,
        correct_answers: 0,
        avg_time_taken: 0
      }
    };

    res.json(profileData);

  } catch (err) {
    console.error("Error getting profile:", err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;