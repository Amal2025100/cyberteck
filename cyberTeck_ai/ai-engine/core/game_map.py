from typing import Dict, List, Optional
from dataclasses import dataclass
import json

@dataclass
class MapNode:
    id: str
    name: str
    description: str
    x: int
    y: int
    level: str  # beginner, intermediate, advanced
    category: str  # defensive, offensive, analytic
    requirements: List[str]  # required completed nodes
    rewards: Dict[str, int]  # score, badges, etc.
    challenges: List[str]  # challenge IDs
    unlocked: bool = False
    completed: bool = False

@dataclass
class PlayerProgress:
    player_id: str
    current_position: str  # current node ID
    unlocked_nodes: List[str]
    completed_nodes: List[str]
    total_score: int
    badges: List[str]
    skill_levels: Dict[str, str]  # skill -> level

class GameMap:
    def __init__(self):
        self.nodes: Dict[str, MapNode] = {}
        self.player_progress: Dict[str, PlayerProgress] = {}
        self._initialize_map()
    
    def _initialize_map(self):
        """Initialize the game map with default nodes"""
        
        # Beginner Level - Starting Area
        self.nodes["start"] = MapNode(
            id="start",
            name="Cyber Academy",
            description="Starting point for all cybersecurity trainees",
            x=400, y=500,
            level="beginner",
            category="neutral",
            requirements=[],
            rewards={"score": 0, "badges": []},
            challenges=[],
            unlocked=True,
            completed=False
        )
        
        # Defensive Path
        self.nodes["firewall_basics"] = MapNode(
            id="firewall_basics",
            name="Firewall Fundamentals",
            description="Learn basic firewall configuration and monitoring",
            x=200, y=400,
            level="beginner",
            category="defensive",
            requirements=["start"],
            rewards={"score": 50, "badges": ["firewall_novice"]},
            challenges=["firewall_config", "port_blocking"],
            unlocked=False,
            completed=False
        )
        
        self.nodes["ids_monitoring"] = MapNode(
            id="ids_monitoring",
            name="IDS Monitoring",
            description="Intrusion Detection System setup and monitoring",
            x=100, y=300,
            level="intermediate",
            category="defensive",
            requirements=["firewall_basics"],
            rewards={"score": 100, "badges": ["ids_operator"]},
            challenges=["ids_setup", "alert_analysis"],
            unlocked=False,
            completed=False
        )
        
        # Offensive Path
        self.nodes["reconnaissance"] = MapNode(
            id="reconnaissance",
            name="Network Reconnaissance",
            description="Learn information gathering techniques",
            x=600, y=400,
            level="beginner",
            category="offensive",
            requirements=["start"],
            rewards={"score": 50, "badges": ["scanner"]},
            challenges=["port_scanning", "service_enum"],
            unlocked=False,
            completed=False
        )
        
        self.nodes["vulnerability_assessment"] = MapNode(
            id="vulnerability_assessment",
            name="Vulnerability Assessment",
            description="Identify and analyze system vulnerabilities",
            x=700, y=300,
            level="intermediate",
            category="offensive",
            requirements=["reconnaissance"],
            rewards={"score": 100, "badges": ["vuln_hunter"]},
            challenges=["vuln_scanning", "risk_analysis"],
            unlocked=False,
            completed=False
        )
        
        # Analytic Path
        self.nodes["log_analysis"] = MapNode(
            id="log_analysis",
            name="Log Analysis Basics",
            description="Analyze system and security logs",
            x=400, y=350,
            level="beginner",
            category="analytic",
            requirements=["start"],
            rewards={"score": 50, "badges": ["log_reader"]},
            challenges=["log_parsing", "pattern_recognition"],
            unlocked=False,
            completed=False
        )
        
        self.nodes["forensics"] = MapNode(
            id="forensics",
            name="Digital Forensics",
            description="Investigate security incidents and collect evidence",
            x=400, y=200,
            level="advanced",
            category="analytic",
            requirements=["log_analysis"],
            rewards={"score": 150, "badges": ["detective"]},
            challenges=["evidence_collection", "timeline_analysis"],
            unlocked=False,
            completed=False
        )
        
        # Advanced Nodes
        self.nodes["threat_hunting"] = MapNode(
            id="threat_hunting",
            name="Threat Hunting",
            description="Proactive threat detection and hunting",
            x=250, y=150,
            level="advanced",
            category="defensive",
            requirements=["ids_monitoring", "forensics"],
            rewards={"score": 200, "badges": ["hunter"]},
            challenges=["threat_intel", "hypothesis_testing"],
            unlocked=False,
            completed=False
        )
        
        self.nodes["penetration_testing"] = MapNode(
            id="penetration_testing",
            name="Penetration Testing",
            description="Advanced penetration testing techniques",
            x=550, y=150,
            level="advanced",
            category="offensive",
            requirements=["vulnerability_assessment", "forensics"],
            rewards={"score": 200, "badges": ["pentester"]},
            challenges=["exploitation", "post_exploitation"],
            unlocked=False,
            completed=False
        )
        
        # Master Level
        self.nodes["cyber_master"] = MapNode(
            id="cyber_master",
            name="Cybersecurity Master",
            description="Ultimate cybersecurity challenge",
            x=400, y=50,
            level="master",
            category="neutral",
            requirements=["threat_hunting", "penetration_testing"],
            rewards={"score": 500, "badges": ["master", "elite"]},
            challenges=["red_team_vs_blue_team", "incident_commander"],
            unlocked=False,
            completed=False
        )
    
    def get_player_progress(self, player_id: str) -> Optional[PlayerProgress]:
        """Get player progress or create new one"""
        if player_id not in self.player_progress:
            self.player_progress[player_id] = PlayerProgress(
                player_id=player_id,
                current_position="start",
                unlocked_nodes=["start"],
                completed_nodes=[],
                total_score=0,
                badges=[],
                skill_levels={"defensive": "beginner", "offensive": "beginner", "analytic": "beginner"}
            )
        return self.player_progress[player_id]
    
    def unlock_nodes(self, player_id: str, completed_node: str):
        """Unlock new nodes based on completed requirements"""
        progress = self.get_player_progress(player_id)
        
        if completed_node not in progress.completed_nodes:
            progress.completed_nodes.append(completed_node)
        
        # Check which nodes can be unlocked
        for node_id, node in self.nodes.items():
            if node_id not in progress.unlocked_nodes:
                # Check if all requirements are met
                requirements_met = all(req in progress.completed_nodes for req in node.requirements)
                if requirements_met:
                    progress.unlocked_nodes.append(node_id)
                    self.nodes[node_id].unlocked = True
        
        # Update skill levels based on completed nodes
        self._update_skill_levels(progress)
    
    def _update_skill_levels(self, progress: PlayerProgress):
        """Update player skill levels based on completed nodes"""
        completed_categories = {"defensive": 0, "offensive": 0, "analytic": 0}
        
        for node_id in progress.completed_nodes:
            node = self.nodes.get(node_id)
            if node:
                completed_categories[node.category] += 1
        
        for skill, count in completed_categories.items():
            if count >= 3:
                progress.skill_levels[skill] = "advanced"
            elif count >= 2:
                progress.skill_levels[skill] = "intermediate"
            else:
                progress.skill_levels[skill] = "beginner"
    
    def get_map_data(self, player_id: str) -> Dict:
        """Get map data for a specific player"""
        progress = self.get_player_progress(player_id)
        
        # Update node unlock status based on player progress
        for node_id, node in self.nodes.items():
            node.unlocked = node_id in progress.unlocked_nodes
            node.completed = node_id in progress.completed_nodes
        
        return {
            "nodes": {node_id: {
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
                "unlocked": node.unlocked,
                "completed": node.completed
            } for node_id, node in self.nodes.items()},
            "player_progress": {
                "current_position": progress.current_position,
                "unlocked_nodes": progress.unlocked_nodes,
                "completed_nodes": progress.completed_nodes,
                "total_score": progress.total_score,
                "badges": progress.badges,
                "skill_levels": progress.skill_levels
            }
        }
    
    def complete_node(self, player_id: str, node_id: str, score_earned: int):
        """Mark a node as completed and award rewards"""
        progress = self.get_player_progress(player_id)
        node = self.nodes.get(node_id)
        
        if node and node_id not in progress.completed_nodes:
            progress.completed_nodes.append(node_id)
            progress.total_score += score_earned
            
            # Award badges
            for badge in node.rewards.get("badges", []):
                if badge not in progress.badges:
                    progress.badges.append(badge)
            
            # Unlock new nodes
            self.unlock_nodes(player_id, node_id)
            
            # Update current position
            progress.current_position = node_id
            
            return True
        return False
    
    def get_available_nodes(self, player_id: str) -> List[MapNode]:
        """Get nodes that are unlocked but not completed"""
        progress = self.get_player_progress(player_id)
        available = []
        
        for node_id in progress.unlocked_nodes:
            if node_id not in progress.completed_nodes:
                available.append(self.nodes[node_id])
        
        return available
    
    def get_recommended_path(self, player_id: str, assessment_result: Dict) -> List[str]:
        """Get recommended learning path based on assessment results"""
        role = assessment_result.get("role", "analyst")
        level = assessment_result.get("level", "beginner")
        
        # Define paths for different roles
        paths = {
            "blue_team": ["firewall_basics", "ids_monitoring", "threat_hunting"],
            "red_team": ["reconnaissance", "vulnerability_assessment", "penetration_testing"],
            "analyst": ["log_analysis", "forensics", "threat_hunting"]
        }
        
        recommended_path = paths.get(role, paths["analyst"])
        
        # Filter based on level
        if level == "beginner":
            return recommended_path[:1]
        elif level == "intermediate":
            return recommended_path[:2]
        else:
            return recommended_path
        
        return recommended_path
