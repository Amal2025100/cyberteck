-- Players table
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
);

-- Add updated_at column if it doesn't exist
ALTER TABLE players ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Player assessments table
CREATE TABLE IF NOT EXISTS player_assessments (
    assessment_id SERIAL PRIMARY KEY,
    player_id INTEGER REFERENCES players(player_id),
    assessment_data JSONB, -- Store detailed assessment results
    recommended_level VARCHAR(20),
    confidence_score DECIMAL(3,2),
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Player progress table
CREATE TABLE IF NOT EXISTS player_progress (
    progress_id SERIAL PRIMARY KEY,
    player_id INTEGER REFERENCES players(player_id),
    question_id INTEGER REFERENCES questions(question_id),
    is_correct BOOLEAN,
    time_taken INTEGER, -- in seconds
    attempted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample questions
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

('True or False: HTTPS encrypts the data being transferred?', 'true_false', 'beginner', 'security', 'true', 
 NULL, 
 'HTTPS (HTTP Secure) uses SSL/TLS to encrypt the communication between the client and server.', 5),

('What is the most common port for HTTP traffic?', 'multiple_choice', 'beginner', 'networking', '80', 
 ARRAY['80', '443', '8080', '3000'], 
 'Port 80 is the standard port for HTTP traffic, while port 443 is used for HTTPS.', 8);
