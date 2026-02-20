from fastapi import FastAPI, HTTPException, Depends, Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel, validator
from typing import Dict, Any, Optional
import json
import logging
import re

from core.assessment_session import AssessmentSession
from core.game_map import GameMap
from core.database_game_map import DatabaseGameMap
from adaptive_map import adaptive_map
from code_checker import code_checker
from database import get_db

app = FastAPI(title="CyberTeck AI Engine")

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# JSON validation middleware
@app.middleware("http")
async def validate_json_middleware(request: Request, call_next):
    if request.method in ["POST", "PUT", "PATCH"]:
        try:
            body = await request.body()
            if body:
                # Try to decode and validate JSON
                try:
                    json.loads(body.decode('utf-8'))
                except json.JSONDecodeError as e:
                    logger.error(f"JSON decode error: {str(e)}")
                    return JSONResponse(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        content={
                            "detail": [
                                {
                                    "type": "json_invalid",
                                    "loc": ["body"],
                                    "msg": f"JSON decode error: {str(e)}",
                                    "input": {},
                                    "ctx": {"error": str(e)}
                                }
                            ]
                        }
                    )
                except UnicodeDecodeError as e:
                    logger.error(f"Unicode decode error: {str(e)}")
                    return JSONResponse(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        content={
                            "detail": [
                                {
                                    "type": "encoding_invalid",
                                    "loc": ["body"],
                                    "msg": f"Invalid encoding: {str(e)}",
                                    "input": {},
                                    "ctx": {"error": str(e)}
                                }
                            ]
                        }
                    )
        except Exception as e:
            logger.error(f"Middleware error: {str(e)}")
    
    response = await call_next(request)
    return response

# Custom exception handler for validation errors
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    logger.error(f"Validation error: {exc.errors()}")
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "detail": exc.errors(),
            "message": "Validation failed",
            "request_body": exc.body if hasattr(exc, 'body') else None
        }
    )

# Custom exception handler for general HTTP exceptions
@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    logger.error(f"HTTP exception: {exc.status_code} - {exc.detail}")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "detail": exc.detail,
            "message": "HTTP error occurred"
        }
    )

# =========================
# Sessions (In-Memory)
# =========================
sessions: Dict[str, Dict[str, Any]] = {}
game_map = GameMap()
db_game_map = DatabaseGameMap()

# =========================
# Request Models
# =========================

# Base validator for string fields
def sanitize_string_field(value: str) -> str:
    """Remove control characters from string fields"""
    if value:
        # Remove control characters
        value = re.sub(r'[\x00-\x1f\x7f-\x9f]', '', value)
    return value
class StartSessionRequest(BaseModel):
    player_id: str
    
    @validator('player_id')
    def sanitize_player_id(cls, v):
        v = sanitize_string_field(v)
        if not v.strip():
            raise ValueError('player_id cannot be empty after sanitization')
        return v

class QuestionAnswerRequest(BaseModel):
    player_id: str
    is_correct: bool
    
    @validator('player_id')
    def sanitize_player_id(cls, v):
        v = sanitize_string_field(v)
        if not v.strip():
            raise ValueError('player_id cannot be empty after sanitization')
        return v

class ScenarioAnswerRequest(BaseModel):
    player_id: str
    chosen_option: str
    
    @validator('player_id')
    def sanitize_player_id(cls, v):
        v = sanitize_string_field(v)
        if not v.strip():
            raise ValueError('player_id cannot be empty after sanitization')
        return v
    
    @validator('chosen_option')
    def sanitize_chosen_option(cls, v):
        v = sanitize_string_field(v)
        if not v.strip():
            raise ValueError('chosen_option cannot be empty after sanitization')
        return v

class CompleteNodeRequest(BaseModel):
    player_id: str
    node_id: str
    score_earned: int
    
    @validator('player_id')
    def sanitize_player_id(cls, v):
        v = sanitize_string_field(v)
        if not v.strip():
            raise ValueError('player_id cannot be empty after sanitization')
        return v
    
    @validator('node_id')
    def sanitize_node_id(cls, v):
        v = sanitize_string_field(v)
        if not v.strip():
            raise ValueError('node_id cannot be empty after sanitization')
        return v

class ChooseDifficultyRequest(BaseModel):
    player_id: str
    desired_level: str
    
    @validator('player_id')
    def sanitize_player_id(cls, v):
        v = sanitize_string_field(v)
        if not v.strip():
            raise ValueError('player_id cannot be empty after sanitization')
        return v
    
    @validator('desired_level')
    def sanitize_desired_level(cls, v):
        v = sanitize_string_field(v)
        if not v.strip():
            raise ValueError('desired_level cannot be empty after sanitization')
        return v

class CodeCheckRequest(BaseModel):
    user_id: str
    code: str
    language: Optional[str] = "python"
    
    @validator('user_id')
    def sanitize_user_id(cls, v):
        if v:
            # Remove control characters
            v = re.sub(r'[\x00-\x1f\x7f-\x9f]', '', v)
            if not v.strip():
                raise ValueError('user_id cannot be empty after sanitization')
        return v
    
    @validator('code')
    def sanitize_code(cls, v):
        if v:
            # Remove control characters except newlines and tabs
            v = re.sub(r'[\x00-\x08\x0b-\x0c\x0e-\x1f\x7f-\x9f]', '', v)
            if not v.strip():
                raise ValueError('code cannot be empty after sanitization')
        return v
    
    @validator('language')
    def sanitize_language(cls, v):
        if v:
            # Remove control characters
            v = re.sub(r'[\x00-\x1f\x7f-\x9f]', '', v)
        return v


# =========================
# Health Check
# =========================
@app.get("/")
def root():
    return {
        "status": "AI Engine Running",
        "service": "CyberTeck Assessment Engine"
    }

# =========================
# Start Assessment
# =========================
@app.post("/assessment/start")
def start_assessment(data: StartSessionRequest):
    session = AssessmentSession()

    question = session.ask_question()

    sessions[data.player_id] = {
        "session": session,
        "stage": "question",
        "question_count": 1,
        "scenario_count": 0
    }

    return {
        "message": "Assessment started",
        "type": "question",
        "data": question
    }

# =========================
# Answer Question
# =========================
@app.post("/assessment/answer/question")
def answer_question(data: QuestionAnswerRequest):
    entry = sessions.get(data.player_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Session not found")

    session = entry["session"]
    entry["question_count"] += 1

    # تسجيل الإجابة
    session.answer_question({}, data.is_correct)

    # 4 أسئلة فقط
    if entry["question_count"] <= 4:
        return {
            "type": "question",
            "data": session.ask_question()
        }

    # الانتقال للسيناريو
    entry["stage"] = "scenario"
    scenario = session.get_scenario()

    return {
        "type": "scenario",
        "data": scenario
    }

# =========================
# Answer Scenario
# =========================
@app.post("/assessment/answer/scenario")
def answer_scenario(data: ScenarioAnswerRequest):
    entry = sessions.get(data.player_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Session not found")

    session = entry["session"]
    entry["scenario_count"] += 1

    scenario = session.get_scenario()
    session.answer_scenario(scenario, data.chosen_option)

    # 2 سيناريو فقط
    if entry["scenario_count"] < 2:
        return {
            "type": "scenario",
            "data": session.get_scenario()
        }

    # النهاية
    result = session.finalize()
    del sessions[data.player_id]

    # Generate recommended path based on assessment result
    recommended_path = db_game_map.get_recommended_path(data.player_id, result)
    
    # Save assessment result to database
    db_game_map.save_assessment_result(data.player_id, result)

    return {
        "message": "Assessment completed",
        "result": result,
        "recommended_path": recommended_path
    }

# =========================
# Adaptive Map Endpoints
# =========================

@app.get("/map/{player_id}")
def get_adaptive_game_map(player_id: str):
    """Get adaptive map based on player's assessed level"""
    # Get player's latest assessment result
    # For now, we'll use a default level - in real implementation, fetch from database
    player_level = "intermediate"  # This should come from assessment database
    
    # Get adaptive map
    adaptive_map_data = adaptive_map.get_adaptive_map(player_id, player_level)
    
    return adaptive_map_data

@app.get("/map/{player_id}/choices")
def get_difficulty_choices(player_id: str):
    """Get available difficulty choices for player"""
    # Get player's current level
    player_level = "intermediate"  # This should come from assessment database
    
    # Get available choices
    choices = adaptive_map.get_available_choices(player_id, player_level)
    
    return choices

@app.post("/map/{player_id}/choose-difficulty")
def choose_difficulty(player_id: str, data: ChooseDifficultyRequest):
    """Player chooses to play at different difficulty level"""
    # Get player's current assessed level
    current_level = "intermediate"  # This should come from assessment database
    
    # Process difficulty choice
    result = adaptive_map.choose_difficulty(player_id, current_level, data.desired_level)
    
    if result["success"]:
        return result
    else:
        raise HTTPException(status_code=400, detail=result)

@app.get("/levels/comparison")
def get_level_comparison():
    """Get comparison between all difficulty levels"""
    current_level = "intermediate"  # This should come from assessment database
    comparison = adaptive_map.get_level_comparison(current_level)
    
    return comparison

# =========================
# ProLab Code Checker Endpoints
# =========================

@app.post("/prolab/check-code")
def check_code(data: CodeCheckRequest):
    """Check code and calculate billing for ProLab"""
    # Accept code as-is without any special processing
    # No need to handle \n or other escape sequences
    
    # Validate code format
    validation = code_checker.validate_code_format(data.code)
    if not validation['valid']:
        raise HTTPException(status_code=400, detail=validation['error'])
    
    # Check code and calculate cost
    result = code_checker.check_code_and_calculate(data.user_id, data.code)
    
    return {
        "success": True,
        "check_result": result,
        "message": code_checker.format_billing_message(result)
    }

@app.get("/prolab/billing/{user_id}")
def get_user_billing(user_id: str):
    """Get billing information for a user"""
    billing_info = code_checker.get_user_billing_info(user_id)
    
    return {
        "success": True,
        "billing_info": billing_info
    }

@app.get("/prolab/pricing")
def get_pricing_info():
    """Get pricing information for ProLab"""
    return {
        "free_lines_limit": code_checker.free_lines_limit,
        "pricing_per_100_lines": code_checker.pricing_per_100_lines,
        "pricing_description": f"First {code_checker.free_lines_limit} lines are free, then ${code_checker.pricing_per_100_lines:.2f} per 100 lines"
    }

# =========================
# Game Map Endpoints
# =========================

@app.get("/map/{player_id}/full")
def get_game_map(player_id: str):
    """Get complete CyberTeck map for a specific player"""
    return db_game_map.get_map_data(player_id)

@app.get("/map/{player_id}/available")
def get_available_nodes(player_id: str):
    """Get nodes that are unlocked but not completed"""
    available_nodes = db_game_map.get_available_nodes(player_id)
    return {"available_nodes": available_nodes}

@app.get("/map/{player_id}/zone/{zone_number}")
def get_zone_nodes(player_id: str, zone_number: int):
    """Get nodes for a specific zone"""
    progress = db_game_map.get_player_progress(player_id)
    
    # Define zone mappings
    zone_nodes = {
        1: ["network_bootcamp", "ip_port_mechanics", "firewall_defense", "traffic_monitoring", 
              "phishing_awareness", "password_hash_security", "malware_basics", "log_analysis_center", "system_hardening"],
        2: ["vulnerability_scanning", "port_scanning_advanced", "sql_injection_lab", "xss_exploitation",
              "secure_coding_basics", "web_server_hardening", "ransomware_outbreak", "privilege_escalation", "botnet_containment"],
        3: ["cryptography_fundamentals", "hashing_password_cracking", "pki_digital_certificates", "tls_ssl_deep_dive",
              "cloud_infrastructure_security", "iam_access_control", "container_security", "devsecops_pipeline", "supply_chain_security"],
        4: ["red_team_recon", "blue_team_defense", "social_engineering_sim", "advanced_malware_analysis",
              "rootkit_fileless_threats", "apt_investigation", "digital_forensics_lab", "threat_hunting_operation", "zero_day_simulation"],
        5: ["nation_state_attack", "critical_infrastructure_defense", "global_soc_command", "ai_powered_malware",
              "multi_layer_siege", "cyber_crisis_management", "offensive_defensive_ai", "infrastructure_recovery", "strategic_cyber_leadership"]
    }
    
    zone_node_ids = zone_nodes.get(zone_number, [])
    zone_data = []
    
    for node_id in zone_node_ids:
        # Check if node is unlocked
        if node_id in progress.get("unlocked_nodes", []):
            # Get node details from database
            try:
                from database import SessionLocal
                from models.map_models import MapNode
                db = SessionLocal()
                node = db.query(MapNode).filter(MapNode.id == node_id).first()
                if node:
                    zone_data.append({
                        "id": node.id,
                        "name": node.name,
                        "description": node.description,
                        "level": node.level,
                        "category": node.category,
                        "challenges": node.challenges,
                        "rewards": node.rewards,
                        "unlocked": True,
                        "completed": node_id in progress.get("completed_nodes", [])
                    })
            finally:
                db.close()
    
    return {
        "zone_number": zone_number,
        "zone_name": f"Zone {zone_number}",
        "nodes": zone_data,
        "total_nodes_in_zone": len(zone_node_ids),
        "unlocked_nodes": len(zone_data)
    }

@app.get("/map/{player_id}/zones")
def get_all_zones_status(player_id: str):
    """Get status of all zones for a player"""
    progress = db_game_map.get_player_progress(player_id)
    
    zones_status = []
    for zone_num in range(1, 6):
        zone_nodes = {
            1: ["network_bootcamp", "ip_port_mechanics", "firewall_defense", "traffic_monitoring", 
                  "phishing_awareness", "password_hash_security", "malware_basics", "log_analysis_center", "system_hardening", "zone1_boss"],
            2: ["vulnerability_scanning", "port_scanning_advanced", "sql_injection_lab", "xss_exploitation",
                  "secure_coding_basics", "web_server_hardening", "ransomware_outbreak", "privilege_escalation", "botnet_containment", "zone2_boss"],
            3: ["cryptography_fundamentals", "hashing_password_cracking", "pki_digital_certificates", "tls_ssl_deep_dive",
                  "cloud_infrastructure_security", "iam_access_control", "container_security", "devsecops_pipeline", "supply_chain_security", "zone3_boss"],
            4: ["red_team_recon", "blue_team_defense", "social_engineering_sim", "advanced_malware_analysis",
                  "rootkit_fileless_threats", "apt_investigation", "digital_forensics_lab", "threat_hunting_operation", "zero_day_simulation", "zone4_boss"],
            5: ["nation_state_attack", "critical_infrastructure_defense", "global_soc_command", "ai_powered_malware",
                  "multi_layer_siege", "cyber_crisis_management", "offensive_defensive_ai", "infrastructure_recovery", "strategic_cyber_leadership", "final_boss"]
        }
        
        zone_node_ids = zone_nodes.get(zone_num, [])
        completed_in_zone = sum(1 for node_id in zone_node_ids if node_id in progress.get("completed_nodes", []))
        unlocked_in_zone = sum(1 for node_id in zone_node_ids if node_id in progress.get("unlocked_nodes", []))
        
        # Determine zone completion
        boss_node_id = f"zone{zone_num}_boss" if zone_num < 5 else "final_boss"
        zone_completed = boss_node_id in progress.get("completed_nodes", [])
        
        zones_status.append({
            "zone_number": zone_num,
            "zone_name": {
                1: "Digital Foundation City",
                2: "Application & Defense District", 
                3: "Crypto & Cloud City",
                4: "Advanced Threat Arena",
                5: "Cyber Warfare Core"
            }.get(zone_num, f"Zone {zone_num}"),
            "total_nodes": len(zone_node_ids),
            "completed_nodes": completed_in_zone,
            "unlocked_nodes": unlocked_in_zone,
            "completion_percentage": (completed_in_zone / len(zone_node_ids)) * 100,
            "zone_completed": zone_completed,
            "boss_defeated": zone_completed
        })
    
    return {
        "player_id": player_id,
        "zones": zones_status,
        "overall_progress": {
            "total_zones": 5,
            "completed_zones": sum(1 for zone in zones_status if zone["zone_completed"]),
            "total_nodes_completed": len(progress.get("completed_nodes", [])),
            "total_score": progress.get("total_score", 0),
            "total_badges": len(progress.get("badges", []))
        }
    }

@app.post("/map/complete-node")
def complete_node(data: CompleteNodeRequest):
    """Complete a node and unlock new ones"""
    success = db_game_map.complete_node(data.player_id, data.node_id, data.score_earned)
    
    if not success:
        raise HTTPException(status_code=400, detail="Node not found or already completed")
    
    progress = db_game_map.get_player_progress(data.player_id)
    
    return {
        "message": "Node completed successfully",
        "total_score": progress["total_score"],
        "badges": progress["badges"],
        "skill_levels": progress["skill_levels"],
        "unlocked_nodes": progress["unlocked_nodes"],
        "new_unlocks": _get_new_unlocks(data.player_id, data.node_id)
    }

def _get_new_unlocks(player_id: str, completed_node_id: str):
    """Get newly unlocked nodes after completing a node"""
    progress = db_game_map.get_player_progress(player_id)
    
    # Define unlock mappings
    unlock_mappings = {
        "start": ["network_bootcamp"],
        "network_bootcamp": ["ip_port_mechanics"],
        "ip_port_mechanics": ["firewall_defense"],
        "firewall_defense": ["traffic_monitoring"],
        "traffic_monitoring": ["phishing_awareness"],
        "phishing_awareness": ["password_hash_security"],
        "password_hash_security": ["malware_basics"],
        "malware_basics": ["log_analysis_center"],
        "log_analysis_center": ["system_hardening"],
        "system_hardening": ["zone1_boss"],
        "zone1_boss": ["vulnerability_scanning"],
        "vulnerability_scanning": ["port_scanning_advanced"],
        "port_scanning_advanced": ["sql_injection_lab"],
        "sql_injection_lab": ["xss_exploitation"],
        "xss_exploitation": ["secure_coding_basics"],
        "secure_coding_basics": ["web_server_hardening"],
        "web_server_hardening": ["ransomware_outbreak"],
        "ransomware_outbreak": ["privilege_escalation"],
        "privilege_escalation": ["botnet_containment"],
        "botnet_containment": ["zone2_boss"],
        "zone2_boss": ["cryptography_fundamentals"],
        "cryptography_fundamentals": ["hashing_password_cracking"],
        "hashing_password_cracking": ["pki_digital_certificates"],
        "pki_digital_certificates": ["tls_ssl_deep_dive"],
        "tls_ssl_deep_dive": ["cloud_infrastructure_security"],
        "cloud_infrastructure_security": ["iam_access_control"],
        "iam_access_control": ["container_security"],
        "container_security": ["devsecops_pipeline"],
        "devsecops_pipeline": ["supply_chain_security"],
        "supply_chain_security": ["zone3_boss"],
        "zone3_boss": ["red_team_recon"],
        "red_team_recon": ["blue_team_defense"],
        "blue_team_defense": ["social_engineering_sim"],
        "social_engineering_sim": ["advanced_malware_analysis"],
        "advanced_malware_analysis": ["rootkit_fileless_threats"],
        "rootkit_fileless_threats": ["apt_investigation"],
        "apt_investigation": ["digital_forensics_lab"],
        "digital_forensics_lab": ["threat_hunting_operation"],
        "threat_hunting_operation": ["zero_day_simulation"],
        "zero_day_simulation": ["zone4_boss"],
        "zone4_boss": ["nation_state_attack"],
        "nation_state_attack": ["critical_infrastructure_defense"],
        "critical_infrastructure_defense": ["global_soc_command"],
        "global_soc_command": ["ai_powered_malware"],
        "ai_powered_malware": ["multi_layer_siege"],
        "multi_layer_siege": ["cyber_crisis_management"],
        "cyber_crisis_management": ["offensive_defensive_ai"],
        "offensive_defensive_ai": ["infrastructure_recovery"],
        "infrastructure_recovery": ["strategic_cyber_leadership"],
        "strategic_cyber_leadership": ["final_boss"]
    }
    
    newly_unlocked = []
    next_nodes = unlock_mappings.get(completed_node_id, [])
    
    for node_id in next_nodes:
        if node_id not in progress.get("unlocked_nodes", []):
            newly_unlocked.append(node_id)
    
    return newly_unlocked

@app.get("/map/{player_id}/progress")
def get_player_progress(player_id: str):
    """Get detailed player progress"""
    return db_game_map.get_player_progress(player_id)
