require("dotenv").config();
const pool = require("./config/db");

async function setupTables() {
  try {
    console.log("Creating tables...");
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS players (
        player_id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(100),
        skill_level VARCHAR(20) DEFAULT 'beginner',
        total_xp INTEGER DEFAULT 0,
        current_rank VARCHAR(20) DEFAULT 'Novice',
        ai_assessment_completed BOOLEAN DEFAULT FALSE,
        assessment_score INTEGER,
        assessment_date TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("✅ Players table created");

    await pool.query(`
      CREATE TABLE IF NOT EXISTS questions (
        question_id SERIAL PRIMARY KEY,
        question_text TEXT NOT NULL,
        question_type VARCHAR(20) NOT NULL,
        difficulty VARCHAR(20) NOT NULL,
        category VARCHAR(50) NOT NULL,
        correct_answer TEXT NOT NULL,
        options TEXT[],
        explanation TEXT,
        points INTEGER DEFAULT 10,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("✅ Questions table created");

    await pool.query(`
      CREATE TABLE IF NOT EXISTS player_assessments (
        assessment_id SERIAL PRIMARY KEY,
        player_id INTEGER REFERENCES players(player_id),
        assessment_data JSONB,
        recommended_level VARCHAR(20),
        confidence_score DECIMAL(3,2),
        completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("✅ Player assessments table created");

    await pool.query(`
      CREATE TABLE IF NOT EXISTS player_progress (
        progress_id SERIAL PRIMARY KEY,
        player_id INTEGER REFERENCES players(player_id),
        question_id INTEGER REFERENCES questions(question_id),
        is_correct BOOLEAN,
        time_taken INTEGER,
        attempted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("✅ Player progress table created");

    // Insert sample questions
    await pool.query(`
      INSERT INTO questions (question_text, question_type, difficulty, category, correct_answer, options, explanation, points) VALUES
      ('What is the primary purpose of a firewall?', 'multiple_choice', 'beginner', 'security', 'Block unauthorized access', 
       ARRAY['Block unauthorized access', 'Increase internet speed', 'Store data', 'Create backups'], 
       'Firewalls monitor and control incoming and outgoing network traffic based on security rules.', 10),
      ('Which encryption algorithm is considered symmetric?', 'multiple_choice', 'beginner', 'cryptography', 'AES', 
       ARRAY['AES', 'RSA', 'DSA', 'ECC'], 
       'AES (Advanced Encryption Standard) is a symmetric encryption algorithm, meaning the same key is used for encryption and decryption.', 15),
      ('What does SQL stand for?', 'multiple_choice', 'beginner', 'database', 'Structured Query Language', 
       ARRAY['Structured Query Language', 'Simple Query Language', 'Standard Query Language', 'System Query Language'], 
       'SQL is a domain-specific language used for managing relational databases.', 10),
      ('True or False: HTTPS encrypts data being transferred?', 'true_false', 'beginner', 'security', 'true', 
       NULL, 
       'HTTPS (HTTP Secure) uses SSL/TLS to encrypt the communication between client and server.', 5),
      ('What is the most common port for HTTP traffic?', 'multiple_choice', 'beginner', 'networking', '80', 
       ARRAY['80', '443', '8080', '3000'], 
       'Port 80 is the standard port for HTTP traffic, while port 443 is used for HTTPS.', 8)
      ON CONFLICT DO NOTHING
    `);
    console.log("✅ Sample questions inserted");

    console.log("🎉 Database setup completed!");
    
  } catch (error) {
    console.error("❌ Error:", error.message);
  } finally {
    await pool.end();
  }
}

setupTables();
