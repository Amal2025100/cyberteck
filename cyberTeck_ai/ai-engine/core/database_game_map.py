from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from database import SessionLocal
from models.map_models import MapNode, Player, PlayerProgress, AssessmentResult
from datetime import datetime

class DatabaseGameMap:
    def __init__(self):
        self.db = SessionLocal()
    
    def __del__(self):
        if hasattr(self, 'db'):
            self.db.close()
    
    def get_or_create_player(self, player_id: str) -> Player:
        """Get existing player or create new one"""
        player = self.db.query(Player).filter(Player.player_id == player_id).first()
        
        if not player:
            now = datetime.now().isoformat()
            player = Player(
                player_id=player_id,
                current_position="start",
                total_score=0,
                badges=[],
                skill_levels={"defensive": "beginner", "offensive": "beginner", "analytic": "beginner"},
                created_at=now,
                last_active=now
            )
            self.db.add(player)
            self.db.commit()
            
            # Initialize progress for start node
            self._initialize_start_node(player_id)
        
        return player
    
    def _initialize_start_node(self, player_id: str):
        """Initialize player progress with start node"""
        start_progress = PlayerProgress(
            player_id=player_id,
            node_id="start",
            unlocked=True,
            completed=False
        )
        self.db.add(start_progress)
        self.db.commit()
    
    def get_all_nodes(self) -> List[MapNode]:
        """Get all map nodes from database"""
        return self.db.query(MapNode).all()
    
    def get_player_progress(self, player_id: str) -> Dict:
        """Get player progress including unlocked/completed nodes"""
        player = self.get_or_create_player(player_id)
        
        # Get player progress records
        progress_records = self.db.query(PlayerProgress).filter(
            PlayerProgress.player_id == player_id
        ).all()
        
        unlocked_nodes = [p.node_id for p in progress_records if p.unlocked]
        completed_nodes = [p.node_id for p in progress_records if p.completed]
        
        return {
            "player_id": player.player_id,
            "current_position": player.current_position,
            "unlocked_nodes": unlocked_nodes,
            "completed_nodes": completed_nodes,
            "total_score": player.total_score,
            "badges": player.badges,
            "skill_levels": player.skill_levels
        }
    
    def get_map_data(self, player_id: str) -> Dict:
        """Get complete map data with player progress"""
        player_progress = self.get_player_progress(player_id)
        all_nodes = self.get_all_nodes()
        
        # Build nodes data with progress status
        nodes_data = {}
        for node in all_nodes:
            nodes_data[node.id] = {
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
                "unlocked": node.id in player_progress["unlocked_nodes"],
                "completed": node.id in player_progress["completed_nodes"]
            }
        
        return {
            "nodes": nodes_data,
            "player_progress": player_progress
        }
    
    def unlock_nodes(self, player_id: str, completed_node: str):
        """Unlock new nodes based on completed requirements"""
        player = self.get_or_create_player(player_id)
        all_nodes = self.get_all_nodes()
        player_progress = self.get_player_progress(player_id)
        
        # Check which nodes can be unlocked
        for node in all_nodes:
            if node.id not in player_progress["unlocked_nodes"]:
                # Check if all requirements are met
                requirements_met = all(
                    req in player_progress["completed_nodes"] 
                    for req in node.requirements
                )
                
                if requirements_met:
                    # Create or update progress record
                    progress_record = self.db.query(PlayerProgress).filter(
                        PlayerProgress.player_id == player_id,
                        PlayerProgress.node_id == node.id
                    ).first()
                    
                    if not progress_record:
                        progress_record = PlayerProgress(
                            player_id=player_id,
                            node_id=node.id,
                            unlocked=True,
                            completed=False
                        )
                        self.db.add(progress_record)
                    else:
                        progress_record.unlocked = True
        
        # Update skill levels
        self._update_skill_levels(player_id)
        
        # Update last active
        player.last_active = datetime.now().isoformat()
        self.db.commit()
    
    def _update_skill_levels(self, player_id: str):
        """Update player skill levels based on completed nodes"""
        player = self.get_or_create_player(player_id)
        completed_nodes = self.db.query(PlayerProgress).filter(
            PlayerProgress.player_id == player_id,
            PlayerProgress.completed == True
        ).all()
        
        # Count completed nodes by category
        completed_categories = {"defensive": 0, "offensive": 0, "analytic": 0}
        
        for progress in completed_nodes:
            node = self.db.query(MapNode).filter(MapNode.id == progress.node_id).first()
            if node and node.category in completed_categories:
                completed_categories[node.category] += 1
        
        # Update skill levels
        for skill, count in completed_categories.items():
            if count >= 3:
                player.skill_levels[skill] = "advanced"
            elif count >= 2:
                player.skill_levels[skill] = "intermediate"
            else:
                player.skill_levels[skill] = "beginner"
        
        self.db.commit()
    
    def complete_node(self, player_id: str, node_id: str, score_earned: int) -> bool:
        """Mark a node as completed and award rewards"""
        player = self.get_or_create_player(player_id)
        node = self.db.query(MapNode).filter(MapNode.id == node_id).first()
        
        if not node:
            return False
        
        # Get or create progress record
        progress_record = self.db.query(PlayerProgress).filter(
            PlayerProgress.player_id == player_id,
            PlayerProgress.node_id == node_id
        ).first()
        
        if not progress_record:
            progress_record = PlayerProgress(
                player_id=player_id,
                node_id=node_id,
                unlocked=True,
                completed=False
            )
            self.db.add(progress_record)
        
        # Check if already completed
        if progress_record.completed:
            return False
        
        # Mark as completed
        progress_record.completed = True
        progress_record.score_earned = score_earned
        progress_record.completed_at = datetime.now().isoformat()
        
        # Update player stats
        player.total_score += score_earned
        player.current_position = node_id
        
        # Award badges
        for badge in node.rewards.get("badges", []):
            if badge not in player.badges:
                player.badges.append(badge)
        
        # Unlock new nodes
        self.unlock_nodes(player_id, node_id)
        
        self.db.commit()
        return True
    
    def get_available_nodes(self, player_id: str) -> List[Dict]:
        """Get nodes that are unlocked but not completed"""
        player_progress = self.get_player_progress(player_id)
        available_nodes = []
        
        for node_id in player_progress["unlocked_nodes"]:
            if node_id not in player_progress["completed_nodes"]:
                node = self.db.query(MapNode).filter(MapNode.id == node_id).first()
                if node:
                    available_nodes.append({
                        "id": node.id,
                        "name": node.name,
                        "description": node.description,
                        "level": node.level,
                        "category": node.category,
                        "challenges": node.challenges,
                        "rewards": node.rewards
                    })
        
        return available_nodes
    
    def save_assessment_result(self, player_id: str, assessment_result: Dict):
        """Save assessment result to database"""
        player = self.get_or_create_player(player_id)
        
        # Create assessment record
        assessment = AssessmentResult(
            player_id=player_id,
            level=assessment_result.get("level"),
            role=assessment_result.get("role"),
            play_style=assessment_result.get("play_style"),
            score=assessment_result.get("score"),
            metrics=assessment_result.get("metrics"),
            recommended_path=assessment_result.get("recommended_path", []),
            completed_at=datetime.now().isoformat()
        )
        
        self.db.add(assessment)
        
        # Update player last active
        player.last_active = datetime.now().isoformat()
        
        self.db.commit()
    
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
