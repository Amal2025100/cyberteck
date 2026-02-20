const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

// =======================
// GET QUESTIONS BY DIFFICULTY
// =======================
router.get("/difficulty/:difficulty", async (req, res) => {
  try {
    const { difficulty } = req.params;
    const { limit = 10, category } = req.query;

    let query = `
      SELECT question_id, question_text, question_type, difficulty, category, 
             correct_answer, options, explanation, points
      FROM questions 
      WHERE difficulty = $1
    `;
    const params = [difficulty];

    if (category) {
      query += ` AND category = $2`;
      params.push(category);
    }

    query += ` ORDER BY RANDOM() LIMIT $${params.length + 1}`;
    params.push(parseInt(limit));

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =======================
// GET RANDOM QUESTIONS
// =======================
router.get("/random", async (req, res) => {
  try {
    const { limit = 10, difficulty, category } = req.query;

    let query = `
      SELECT question_id, question_text, question_type, difficulty, category, 
             correct_answer, options, explanation, points
      FROM questions 
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (difficulty) {
      query += ` AND difficulty = $${paramIndex}`;
      params.push(difficulty);
      paramIndex++;
    }

    if (category) {
      query += ` AND category = $${paramIndex}`;
      params.push(category);
      paramIndex++;
    }

    query += ` ORDER BY RANDOM() LIMIT $${paramIndex}`;
    params.push(parseInt(limit));

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =======================
// GET QUESTION BY ID
// =======================
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      `SELECT question_id, question_text, question_type, difficulty, category, 
              correct_answer, options, explanation, points
       FROM questions WHERE question_id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Question not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =======================
// GET ALL CATEGORIES
// =======================
router.get("/categories/list", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT DISTINCT category FROM questions ORDER BY category"
    );
    res.json(result.rows.map(row => row.category));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =======================
// SUBMIT ANSWER (Protected)
// =======================
router.post("/answer", authMiddleware, async (req, res) => {
  try {
    const { question_id, answer, time_taken } = req.body;
    const playerId = req.player.player_id;

    // Get the correct answer
    const questionResult = await pool.query(
      "SELECT correct_answer, points FROM questions WHERE question_id = $1",
      [question_id]
    );

    if (questionResult.rows.length === 0) {
      return res.status(404).json({ message: "Question not found" });
    }

    const question = questionResult.rows[0];
    const isCorrect = answer === question.correct_answer;

    // Record the progress
    await pool.query(
      `INSERT INTO player_progress (player_id, question_id, is_correct, time_taken)
       VALUES ($1, $2, $3, $4)`,
      [playerId, question_id, isCorrect, time_taken || 0]
    );

    // Update player XP if correct
    if (isCorrect) {
      await pool.query(
        `UPDATE players 
         SET total_xp = total_xp + $1, updated_at = CURRENT_TIMESTAMP
         WHERE player_id = $2`,
        [question.points, playerId]
      );
    }

    res.json({
      is_correct: isCorrect,
      points_earned: isCorrect ? question.points : 0,
      explanation: question.explanation
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
