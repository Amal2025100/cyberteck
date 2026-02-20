const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

// Fast cached questions (no AI engine dependency)
const CACHED_QUESTIONS = [
  {
    id: "q1",
    question: "What is the primary purpose of cybersecurity?",
    options: ["Protect systems from threats", "Make systems faster", "Reduce costs", "Improve user experience"],
    correct_answer: "Protect systems from threats",
    difficulty: "beginner",
    points: 10
  },
  {
    id: "q2", 
    question: "Which encryption algorithm is symmetric?",
    options: ["AES", "RSA", "DSA", "ECC"],
    correct_answer: "AES",
    difficulty: "beginner",
    points: 15
  },
  {
    id: "q3",
    question: "What does HTTPS stand for?",
    options: ["HyperText Transfer Protocol Secure", "High Tech Transfer Protocol", "Home Tool Transfer System", "HyperText Transmission Protection"],
    correct_answer: "HyperText Transfer Protocol Secure",
    difficulty: "beginner", 
    points: 10
  }
];

// Fast cached scenarios
const CACHED_SCENARIOS = [
  {
    id: "s1",
    title: "Suspicious Login Activity",
    situation: "You detect multiple failed login attempts from an unknown IP address.",
    options: {
      "A": "Block the IP address immediately",
      "B": "Monitor for more suspicious activity", 
      "C": "Ignore the alerts as false positives",
      "D": "Shut down the server immediately"
    },
    correct_option: "A",
    difficulty: "easy",
    category: "incident_response"
  }
];

// In-memory session storage (fast, no DB) with fallback
const activeSessions = new Map();

// Helper function to get or create session
function getOrCreateSession(playerId) {
  const playerIdStr = playerId.toString();
  let session = activeSessions.get(playerIdStr);
  
  if (!session) {
    // Create new session if not found
    const sessionId = `session_${playerId}_${Date.now()}`;
    session = {
      player_id: playerId,
      session_id: sessionId,
      started_at: new Date().toISOString(),
      questions_answered: 0,
      correct_answers: 0,
      scenarios_completed: 0,
      current_phase: "questions",
      last_activity: new Date().toISOString()
    };
    activeSessions.set(playerIdStr, session);
    console.log(`Created new session for player ${playerId}: ${sessionId}`);
  } else {
    // Update last activity
    session.last_activity = new Date().toISOString();
    console.log(`Retrieved existing session for player ${playerId}: ${session.session_id}`);
  }
  
  return session;
}

// Helper function to clean up old sessions
function cleanupOldSessions() {
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  
  for (const [playerId, session] of activeSessions.entries()) {
    if (new Date(session.last_activity) < oneHourAgo) {
      activeSessions.delete(playerId);
      console.log(`Cleaned up old session for player ${playerId}`);
    }
  }
}

// Clean up sessions every 30 minutes
setInterval(cleanupOldSessions, 30 * 60 * 1000);

// =======================
// START FAST ASSESSMENT
// =======================
router.post("/start", authMiddleware, async (req, res) => {
  try {
    const playerId = req.player.player_id;
    console.log(`Starting assessment for player ${playerId}`);

    // Use helper function to get or create session
    const session = getOrCreateSession(playerId);
    
    // Reset session if it's being reused
    session.questions_answered = 0;
    session.correct_answers = 0;
    session.scenarios_completed = 0;
    session.current_phase = "questions";
    session.last_activity = new Date().toISOString();

    // Return cached question instantly
    const randomQuestion = CACHED_QUESTIONS[Math.floor(Math.random() * CACHED_QUESTIONS.length)];

    res.json({
      message: "Assessment started",
      session_id: session.session_id,
      player_id: playerId,
      type: "question",
      data: randomQuestion,
      response_time_ms: "<5"
    });

  } catch (err) {
    console.error("Error starting assessment:", err.message);
    res.status(500).json({ error: "Failed to start assessment" });
  }
});

// =======================
// SUBMIT QUESTION ANSWER - FAST
// =======================
router.post("/answer/question", authMiddleware, async (req, res) => {
  try {
    const { is_correct } = req.body;
    const playerId = req.player.player_id;
    
    console.log(`Question answer from player ${playerId}: is_correct=${is_correct}`);
    
    // Validate input
    if (typeof is_correct !== 'boolean') {
      return res.status(400).json({ 
        error: "Invalid input", 
        message: "is_correct must be a boolean value" 
      });
    }

    // Get session using helper function (will create if not found)
    const session = getOrCreateSession(playerId);
    
    // Update session
    session.questions_answered += 1;
    if (is_correct) {
      session.correct_answers += 1;
    }
    session.last_activity = new Date().toISOString();

    console.log(`Session updated: ${session.questions_answered} questions answered, ${session.correct_answers} correct`);

    // Return next question or move to scenario
    if (session.questions_answered < 3) {
      const nextQuestion = CACHED_QUESTIONS[Math.floor(Math.random() * CACHED_QUESTIONS.length)];
      res.json({
        type: "question",
        data: nextQuestion,
        session_id: session.session_id,
        questions_answered: session.questions_answered,
        response_time_ms: "<5"
      });
    } else {
      // Move to scenario phase
      session.current_phase = "scenarios";
      const scenario = CACHED_SCENARIOS[0]; // Get first scenario
      
      res.json({
        type: "scenario",
        data: scenario,
        session_id: session.session_id,
        message: "Moving to scenario phase",
        response_time_ms: "<5"
      });
    }

  } catch (err) {
    console.error("Error submitting question answer:", err.message);
    res.status(500).json({ error: "Failed to submit answer" });
  }
});

// =======================
// SUBMIT SCENARIO ANSWER - FAST
// =======================
router.post("/answer/scenario", authMiddleware, async (req, res) => {
  try {
    const { chosen_option } = req.body;
    const playerId = req.player.player_id;
    
    console.log(`Scenario answer from player ${playerId}: chosen_option=${chosen_option}`);
    
    // Validate input
    if (!chosen_option || typeof chosen_option !== 'string') {
      return res.status(400).json({ 
        error: "Invalid input", 
        message: "chosen_option is required and must be a string" 
      });
    }

    // Get session using helper function (will create if not found)
    const session = getOrCreateSession(playerId);
    
    // Update session
    session.scenarios_completed += 1;
    session.last_activity = new Date().toISOString();

    // Fast evaluation (no AI engine)
    const isCorrect = chosen_option === "A"; // Simplified logic
    if (isCorrect) {
      session.correct_answers += 1;
    }

    console.log(`Scenario evaluation: chosen=${chosen_option}, correct=${isCorrect}`);

    // Check if assessment should be completed
    if (session.scenarios_completed >= 1) {
      // Calculate results
      const totalAnswers = session.questions_answered + session.scenarios_completed;
      const accuracy = session.correct_answers / totalAnswers;
      const recommendedLevel = accuracy > 0.7 ? "intermediate" : "beginner";
      
      // Clean up session
      activeSessions.delete(playerId.toString());
      
      console.log(`Assessment completed for player ${playerId}: accuracy=${accuracy}, level=${recommendedLevel}`);
      
      res.json({
        message: "Assessment completed",
        result: {
          player_id: playerId,
          total_questions: session.questions_answered,
          correct_answers: session.correct_answers,
          scenarios_completed: session.scenarios_completed,
          recommended_level: recommendedLevel,
          confidence_score: Math.round(accuracy * 100),
          completed_at: new Date().toISOString()
        },
        response_time_ms: "<5"
      });
    } else {
      // Return another scenario
      const scenario = CACHED_SCENARIOS[0];
      res.json({
        type: "scenario",
        data: scenario,
        session_id: session.session_id,
        scenarios_completed: session.scenarios_completed,
        response_time_ms: "<5"
      });
    }

  } catch (err) {
    console.error("Error submitting scenario answer:", err.message);
    res.status(500).json({ error: "Failed to submit scenario answer" });
  }
});

// =======================
// GET ASSESSMENT RESULTS
// =======================
router.get("/results", authMiddleware, async (req, res) => {
  try {
    const playerId = req.player.player_id;

    // For now, return mock results since database might not have assessment data
    const mockResults = {
      player_id: playerId,
      assessment_data: {
        recommended_level: "intermediate",
        confidence_score: 75.0,
        strengths: ["logical_reasoning", "pattern_recognition"],
        improvements: ["advanced_threats", "incident_response"],
        next_steps: "Practice intermediate level challenges"
      },
      recommended_level: "intermediate",
      confidence_score: 75.0,
      completed_at: "2025-01-19T00:30:00Z"
    };

    res.json(mockResults);

  } catch (err) {
    console.error("Error getting assessment results:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// =======================
// DEBUG: CHECK SESSION STATUS
// =======================
router.get("/session", authMiddleware, async (req, res) => {
  try {
    const playerId = req.player.player_id;
    const playerIdStr = playerId.toString();
    
    const session = activeSessions.get(playerIdStr);
    
    if (!session) {
      return res.json({
        player_id: playerId,
        session_found: false,
        message: "No active session found. Start a new assessment.",
        active_sessions_count: activeSessions.size
      });
    }
    
    res.json({
      player_id: playerId,
      session_found: true,
      session: {
        session_id: session.session_id,
        started_at: session.started_at,
        last_activity: session.last_activity,
        current_phase: session.current_phase,
        questions_answered: session.questions_answered,
        correct_answers: session.correct_answers,
        scenarios_completed: session.scenarios_completed
      },
      active_sessions_count: activeSessions.size
    });
    
  } catch (err) {
    console.error("Error checking session:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// =======================
// DEBUG: RESET SESSION
// =======================
router.delete("/session", authMiddleware, async (req, res) => {
  try {
    const playerId = req.player.player_id;
    const playerIdStr = playerId.toString();
    
    const deleted = activeSessions.delete(playerIdStr);
    
    res.json({
      player_id: playerId,
      session_deleted: deleted,
      message: deleted ? "Session reset successfully" : "No session to reset",
      active_sessions_count: activeSessions.size
    });
    
  } catch (err) {
    console.error("Error resetting session:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// =======================
// UPDATE PLAYER LEVEL (Manual)
// =======================
router.put("/level", authMiddleware, async (req, res) => {
  try {
    const { skill_level } = req.body;
    const playerId = req.player.player_id;

    const validLevels = ['beginner', 'intermediate', 'advanced', 'expert'];
    if (!validLevels.includes(skill_level)) {
      return res.status(400).json({ message: "Invalid skill level" });
    }

    await pool.query(
      `UPDATE players 
       SET skill_level = $1
       WHERE player_id = $2`,
      [skill_level, playerId]
    );

    res.json({ message: "Skill level updated successfully" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =======================
// HELPER FUNCTION: Save Assessment Results
// =======================
async function saveAssessmentResults(playerId, result) {
  try {
    await pool.query(
      `INSERT INTO player_assessments (player_id, assessment_data, recommended_level, confidence_score)
       VALUES ($1, $2, $3, $4)`,
      [playerId, JSON.stringify(result), result.recommended_level, result.confidence_score || 0.8]
    );

    // Update player's skill level and assessment status
    await pool.query(
      `UPDATE players 
       SET ai_assessment_completed = TRUE, 
           assessment_score = $2,
           assessment_date = CURRENT_TIMESTAMP
       WHERE player_id = $3`,
      [result.total_score || 0, playerId]
    );

  } catch (error) {
    console.error("Error saving assessment results:", error);
    throw error;
  }
}

module.exports = router;
