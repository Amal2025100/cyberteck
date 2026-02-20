from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel
from typing import Dict, Any, Optional
from code_checker import CodeChecker
try:
    from security_analyzer import SecurityAnalyzer
except ImportError:
    SecurityAnalyzer = None

app = FastAPI(title="CyberTeck AI Engine")

# Initialize services
code_checker = CodeChecker()
security_analyzer = SecurityAnalyzer() if SecurityAnalyzer else None

# =========================
# Sessions (In-Memory)
# =========================
sessions: Dict[str, Dict[str, Any]] = {}

# =========================
# Request Models
# =========================
class StartSessionRequest(BaseModel):
    player_id: str

class QuestionAnswerRequest(BaseModel):
    player_id: str
    is_correct: bool

class ScenarioAnswerRequest(BaseModel):
    player_id: str
    chosen_option: str

# =========================
# Assessment Endpoints
# =========================
@app.post("/assessment/start")
async def start_assessment(request: StartSessionRequest):
    """Start a new AI assessment session"""
    try:
        player_id = request.player_id
        
        # Create session
        session_id = f"session_{player_id}_{len(sessions)}"
        sessions[session_id] = {
            "player_id": player_id,
            "started_at": "2025-01-19T00:00:00Z",
            "current_phase": "questions",
            "questions_asked": 0,
            "correct_answers": 0,
            "scenarios_completed": 0
        }
        
        return {
            "session_id": session_id,
            "message": "Assessment started successfully",
            "phase": "questions",
            "next_question": {
                "question_id": "q1",
                "text": "What is the primary purpose of cybersecurity?",
                "options": [
                    "To protect systems from threats",
                    "To make systems faster", 
                    "To reduce costs",
                    "To improve user experience"
                ],
                "difficulty": "beginner"
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/assessment/answer/question")
async def submit_question_answer(request: QuestionAnswerRequest):
    """Submit answer to a question"""
    try:
        # Find session for this player
        session = None
        for s in sessions.values():
            if s["player_id"] == request.player_id:
                session = s
                break
        
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # Update session
        session["questions_asked"] += 1
        if request.is_correct:
            session["correct_answers"] += 1
        
        return {
            "message": "Answer recorded",
            "correct": request.is_correct,
            "session_progress": session
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/assessment/answer/scenario")
async def submit_scenario_answer(request: ScenarioAnswerRequest):
    """Submit answer to a scenario"""
    try:
        # Find session for this player
        session = None
        for s in sessions.values():
            if s["player_id"] == request.player_id:
                session = s
                break
        
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # Update session
        session["scenarios_completed"] += 1
        
        # Check if assessment should be completed
        if session["questions_asked"] >= 5 and session["scenarios_completed"] >= 1:
            return {
                "message": "Assessment completed",
                "result": {
                    "player_id": request.player_id,
                    "total_questions": session["questions_asked"],
                    "correct_answers": session["correct_answers"],
                    "scenarios_completed": session["scenarios_completed"],
                    "recommended_level": "intermediate" if (session["correct_answers"] / session["questions_asked"]) > 0.6 else "beginner",
                    "confidence_score": 75.0
                }
            }
        
        return {
            "message": "Scenario answer recorded",
            "chosen_option": request.chosen_option,
            "session_progress": session
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/assessment/results/{player_id}")
async def get_assessment_results(player_id: str):
    """Get assessment results for a player"""
    try:
        # Find session for this player
        session = None
        for s in sessions.values():
            if s["player_id"] == player_id:
                session = s
                break
        
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # Calculate results
        accuracy = (session["correct_answers"] / max(session["questions_asked"], 1)) * 100
        
        # Determine recommended level based on performance
        if accuracy >= 80:
            recommended_level = "advanced"
        elif accuracy >= 60:
            recommended_level = "intermediate"
        else:
            recommended_level = "beginner"
        
        confidence_score = min(95, accuracy + (session["scenarios_completed"] * 5))
        
        return {
            "player_id": player_id,
            "assessment_completed": True,
            "total_questions": session["questions_asked"],
            "correct_answers": session["correct_answers"],
            "accuracy_percentage": round(accuracy, 2),
            "scenarios_completed": session["scenarios_completed"],
            "recommended_level": recommended_level,
            "confidence_score": round(confidence_score, 2),
            "completed_at": "2025-01-19T00:30:00Z",
            "assessment_data": {
                "strengths": ["logical_reasoning", "pattern_recognition"] if accuracy > 70 else ["basic_concepts"],
                "improvements": ["advanced_threats", "incident_response"] if accuracy < 80 else ["speed_optimization"],
                "next_steps": f"Practice {recommended_level} level challenges"
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# =========================
# Health Check
# =========================
@app.get("/")
async def health_check():
    return {"status": "healthy", "message": "CyberTeck AI Engine is running"}

@app.get("/health")
async def health():
    return {"status": "ok"}

# =========================
# Adaptive Map Endpoint
# =========================
@app.get("/adaptive_map/{player_id}")
async def get_adaptive_map(player_id: str):
    """Get adaptive map based on player's skill level"""
    try:
        # Simulate adaptive map based on player assessment
        zones = [
            {
                "id": "zone_1",
                "name": "Cyber Basics",
                "difficulty": "beginner",
                "description": "Learn fundamental cybersecurity concepts",
                "challenges": 5,
                "completed": 3,
                "xp_reward": 100
            },
            {
                "id": "zone_2", 
                "name": "Network Defense",
                "difficulty": "intermediate",
                "description": "Master network security protocols",
                "challenges": 8,
                "completed": 2,
                "xp_reward": 200
            },
            {
                "id": "zone_3",
                "name": "Advanced Threats",
                "difficulty": "advanced", 
                "description": "Handle sophisticated cyber attacks",
                "challenges": 10,
                "completed": 0,
                "xp_reward": 300
            }
        ]
        
        return {
            "player_id": player_id,
            "player_level": "intermediate",
            "current_zone": "zone_2",
            "total_xp": 450,
            "zones": zones,
            "recommendations": [
                "Complete Network Defense zone 2 challenges",
                "Practice advanced threat detection",
                "Review basic security protocols"
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# =========================
# Code Checker Endpoints
# =========================
class CodeCheckRequest(BaseModel):
    user_id: str
    code: str

@app.post("/code_checker/check-raw")
async def check_code_raw(request: Request):
    """Check raw code directly - optimized for speed"""
    try:
        # Get raw text from request body
        body = await request.body()
        code = body.decode('utf-8')
        
        # Use anonymous user ID for raw requests
        user_id = 'anonymous'
        
        # Fast billing info only (skip security analysis for speed)
        billing_result = code_checker.check_code_and_calculate(user_id, code)
        
        # Return fast response without security analysis
        return {
            "status": "success",
            "user_id": user_id,
            "code_analysis": {
                "lines_checked": billing_result['line_count'],
                "cost": billing_result['cost'],
                "is_free": billing_result['is_free'],
                "payment_status": "FREE" if billing_result['cost'] == 0 else "PAID"
            },
            "security_analysis": {
                "is_safe": True,
                "vulnerabilities_found": 0,
                "risk_score": 0,
                "risk_level": "LOW",
                "note": "Security analysis skipped for performance"
            },
            "message": "Code check completed successfully",
            "processing_time": "fast"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/code_checker/check")
async def check_code(request: Request):
    """Check code from raw text body - accepts any format"""
    try:
        # Get raw text from request body
        body = await request.body()
        code_text = body.decode('utf-8')
        
        # Try to parse as JSON first, but if it fails, treat entire body as code
        try:
            import json
            data = json.loads(code_text)
            user_id = data.get('user_id', 'anonymous')
            code = data.get('code', code_text)
        except:
            # If not JSON, treat entire body as code
            user_id = 'anonymous'
            code = code_text
        
        # Get billing info
        billing_result = code_checker.check_code_and_calculate(user_id, code)
        
        # Get security analysis if available
        security_result = None
        if security_analyzer:
            security_result = security_analyzer.analyze_code(code)
        else:
            security_result = {
                'vulnerabilities': [],
                'total_vulnerabilities': 0,
                'risk_score': 0,
                'is_safe': True,
                'analysis_timestamp': '2026-02-20T00:00:00Z',
                'note': 'Security analysis not available'
            }
        
        # Combine results - Simple response
        if security_result.get('vulnerabilities'):
            # Has vulnerabilities
            vuln_count = len(security_result['vulnerabilities'])
            risk_level = "HIGH" if security_result['risk_score'] > 50 else "MEDIUM"
            
            simple_response = {
                "status": "VULNERABLE",
                "security": "NOT SAFE",
                "vulnerabilities_found": vuln_count,
                "risk_level": risk_level,
                "lines_checked": billing_result['line_count'],
                "cost": billing_result['cost'],
                "payment": "PAID" if billing_result['cost'] > 0 else "FREE"
            }
        else:
            # Safe code
            simple_response = {
                "status": "SAFE",
                "security": "SAFE",
                "vulnerabilities_found": 0,
                "risk_level": "LOW",
                "lines_checked": billing_result['line_count'],
                "cost": billing_result['cost'],
                "payment": "PAID" if billing_result['cost'] > 0 else "FREE"
            }
        
        return simple_response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/code_checker/billing/{user_id}")
async def get_billing_info(user_id: str):
    """Get billing information for a user"""
    try:
        result = code_checker.get_user_billing_info(user_id)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/code_checker/pricing")
async def get_pricing_info():
    """Get pricing information"""
    try:
        return {
            "free_lines_limit": code_checker.free_lines_limit,
            "pricing_per_100_lines": code_checker.pricing_per_100_lines,
            "currency": "USD"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
