from typing import Dict, List, Optional
from models.map_models import MapNode
from database import SessionLocal

class AdaptiveMap:
    """Handles adaptive map generation based on player level and choice"""
    
    def __init__(self):
        self.level_zones = {
            "beginner": {
                "zones": [1],
                "name": "Digital Foundation City",
                "description": "Core cybersecurity fundamentals",
                "total_nodes": 11,  # 10 nodes + 1 boss
                "max_score": 400,
                "estimated_time": "2-3 weeks",
                "color": "🟢"
            },
            "intermediate": {
                "zones": [1, 2],
                "name": "Application & Defense District",
                "description": "Web and application security",
                "total_nodes": 21,  # 20 nodes + 2 bosses
                "max_score": 1050,
                "estimated_time": "4-6 weeks",
                "color": "🟡"
            },
            "advanced": {
                "zones": [1, 2, 3],
                "name": "Crypto & Cloud City",
                "description": "Advanced technical security",
                "total_nodes": 31,  # 30 nodes + 3 bosses
                "max_score": 2150,
                "estimated_time": "6-8 weeks",
                "color": "🔵"
            },
            "expert": {
                "zones": [1, 2, 3, 4],
                "name": "Advanced Threat Arena",
                "description": "Specialized security roles",
                "total_nodes": 41,  # 40 nodes + 4 bosses
                "max_score": 3650,
                "estimated_time": "8-10 weeks",
                "color": "🔴"
            },
            "master": {
                "zones": [1, 2, 3, 4, 5],
                "name": "Cyber Warfare Core",
                "description": "Strategic level security",
                "total_nodes": 51,  # 50 nodes + 5 bosses + final boss
                "max_score": 5000,
                "estimated_time": "10-12 weeks",
                "color": "🟣"
            }
        }
        
        self.level_hierarchy = ["beginner", "intermediate", "advanced", "expert", "master"]
    
    def get_adaptive_map(self, player_id: str, player_level: str) -> Dict:
        """Get map adapted to player's assessed level"""
        level_config = self.level_zones.get(player_level, self.level_zones["beginner"])
        
        # Get nodes for the available zones
        db = SessionLocal()
        try:
            nodes = []
            for zone_num in level_config["zones"]:
                zone_nodes = self._get_zone_nodes(db, zone_num)
                nodes.extend(zone_nodes)
            
            return {
                "player_id": player_id,
                "assessed_level": player_level,
                "level_config": level_config,
                "available_zones": level_config["zones"],
                "total_nodes": len(nodes),
                "nodes": nodes,
                "can_choose_lower": True,
                "message": f"Map adapted to your {player_level} level"
            }
        finally:
            db.close()
    
    def get_available_choices(self, player_id: str, current_level: str) -> Dict:
        """Get available difficulty choices for player"""
        current_index = self.level_hierarchy.index(current_level)
        available_levels = self.level_hierarchy[:current_index + 1]  # Current and lower levels only
        
        choices = []
        for level in available_levels:
            level_config = self.level_zones[level]
            choices.append({
                "level": level,
                "name": level_config["name"],
                "color": level_config["color"],
                "total_nodes": level_config["total_nodes"],
                "max_score": level_config["max_score"],
                "estimated_time": level_config["estimated_time"],
                "is_current": level == current_level,
                "is_available": True
            })
        
        # Add locked higher levels
        for level in self.level_hierarchy[current_index + 1:]:
            level_config = self.level_zones[level]
            choices.append({
                "level": level,
                "name": level_config["name"],
                "color": level_config["color"],
                "total_nodes": level_config["total_nodes"],
                "max_score": level_config["max_score"],
                "estimated_time": level_config["estimated_time"],
                "is_current": False,
                "is_available": False,
                "unlock_requirement": f"Complete {self.level_hierarchy[current_index]} level first"
            })
        
        return {
            "player_id": player_id,
            "current_level": current_level,
            "available_choices": choices,
            "can_choose_lower": current_index > 0,
            "total_available_levels": len(available_levels)
        }
    
    def choose_difficulty(self, player_id: str, current_level: str, desired_level: str) -> Dict:
        """Player chooses to play at different difficulty level"""
        current_index = self.level_hierarchy.index(current_level)
        desired_index = self.level_hierarchy.index(desired_level)
        
        # Check if player can choose this level
        if desired_index <= current_index:
            # Allow choosing lower or same level
            adaptive_map = self.get_adaptive_map(player_id, desired_level)
            return {
                "success": True,
                "message": f"Playing at {desired_level} level",
                "original_level": current_level,
                "chosen_level": desired_level,
                "adaptive_map": adaptive_map
            }
        else:
            # Deny choosing higher level
            return {
                "success": False,
                "error": "Cannot choose higher level than assessed",
                "assessed_level": current_level,
                "requested_level": desired_level,
                "unlock_requirement": f"Complete {current_level} level first"
            }
    
    def _get_zone_nodes(self, db, zone_number: int) -> List[Dict]:
        """Get all nodes for a specific zone"""
        zone_node_ids = {
            1: ["start", "network_bootcamp", "ip_port_mechanics", "firewall_defense", 
                  "traffic_monitoring", "phishing_awareness", "password_hash_security", 
                  "malware_basics", "log_analysis_center", "system_hardening", "zone1_boss"],
            2: ["vulnerability_scanning", "port_scanning_advanced", "sql_injection_lab", 
                  "xss_exploitation", "secure_coding_basics", "web_server_hardening", 
                  "ransomware_outbreak", "privilege_escalation", "botnet_containment", "zone2_boss"],
            3: ["cryptography_fundamentals", "hashing_password_cracking", "pki_digital_certificates", 
                  "tls_ssl_deep_dive", "cloud_infrastructure_security", "iam_access_control", 
                  "container_security", "devsecops_pipeline", "supply_chain_security", "zone3_boss"],
            4: ["red_team_recon", "blue_team_defense", "social_engineering_sim", 
                  "advanced_malware_analysis", "rootkit_fileless_threats", "apt_investigation", 
                  "digital_forensics_lab", "threat_hunting_operation", "zero_day_simulation", "zone4_boss"],
            5: ["nation_state_attack", "critical_infrastructure_defense", "global_soc_command", 
                  "ai_powered_malware", "multi_layer_siege", "cyber_crisis_management", 
                  "offensive_defensive_ai", "infrastructure_recovery", "strategic_cyber_leadership", "final_boss"]
        }
        
        node_ids = zone_node_ids.get(zone_number, [])
        nodes = []
        
        for node_id in node_ids:
            node = db.query(MapNode).filter(MapNode.id == node_id).first()
            if node:
                nodes.append({
                    "id": node.id,
                    "name": node.name,
                    "description": node.description,
                    "x": node.x,
                    "y": node.y,
                    "level": node.level,
                    "category": node.category,
                    "requirements": node.requirements,
                    "rewards": node.rewards,
                    "challenges": node.challenges,
                    "zone": zone_number
                })
        
        return nodes
    
    def get_level_comparison(self, current_level: str) -> Dict:
        """Get comparison between different levels"""
        comparison = {}
        
        for level in self.level_hierarchy:
            config = self.level_zones[level]
            comparison[level] = {
                "name": config["name"],
                "color": config["color"],
                "zones_count": len(config["zones"]),
                "total_nodes": config["total_nodes"],
                "max_score": config["max_score"],
                "estimated_time": config["estimated_time"],
                "difficulty_rank": self.level_hierarchy.index(level) + 1
            }
        
        return {
            "current_level": current_level,
            "all_levels": comparison,
            "progression_path": self.level_hierarchy
        }

# Global instance
adaptive_map = AdaptiveMap()
