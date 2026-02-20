from typing import Dict, List, Optional
from database import SessionLocal
from models.map_models import MapNode, Player, PlayerProgress
from datetime import datetime

class TerminalMap:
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
    
    def get_available_challenges(self, player_id: str) -> List[Dict]:
        """Get challenges that are unlocked but not completed (for terminal display)"""
        player = self.get_or_create_player(player_id)
        
        # Get player progress records
        progress_records = self.db.query(PlayerProgress).filter(
            PlayerProgress.player_id == player_id
        ).all()
        
        unlocked_nodes = [p.node_id for p in progress_records if p.unlocked]
        completed_nodes = [p.node_id for p in progress_records if p.completed]
        
        # Get available nodes
        available_challenges = []
        for node_id in unlocked_nodes:
            if node_id not in completed_nodes and node_id != "start":
                node = self.db.query(MapNode).filter(MapNode.id == node_id).first()
                if node:
                    available_challenges.append({
                        "number": len(available_challenges) + 1,
                        "id": node.id,
                        "name": node.name,
                        "level": node.level,
                        "category": node.category,
                        "description": node.description,
                        "rewards": node.rewards
                    })
        
        return available_challenges
    
    def display_terminal_map(self, player_id: str):
        """Display the learning path in terminal format"""
        available = self.get_available_challenges(player_id)
        player = self.get_or_create_player(player_id)
        
        print("\n" + "="*60)
        print("🎯 CYBERTECK LEARNING PATH")
        print("="*60)
        print(f"👤 Player: {player_id}")
        print(f"🏆 Score: {player.total_score}")
        print(f"🎖️  Badges: {', '.join(player.badges) if player.badges else 'None'}")
        print(f"🎓 Skills: {player.skill_levels}")
        print("-"*60)
        
        if not available:
            print("🎉 Congratulations! You've completed all available challenges!")
            print("📊 Check your progress with: python terminal_game.py --progress")
            return
        
        print("📚 AVAILABLE CHALLENGES:")
        print("-"*60)
        
        for challenge in available:
            level_icon = {"beginner": "🟢", "intermediate": "🟡", "advanced": "🔴", "master": "👑"}.get(challenge["level"], "⚪")
            category_icon = {"defensive": "🛡️", "offensive": "⚔️", "analytic": "🔍", "neutral": "🎯"}.get(challenge["category"], "📋")
            
            print(f"{level_icon} [{challenge['number']}] {challenge['name']}")
            print(f"    {category_icon} {challenge['category'].title()} | {challenge['level'].title()}")
            print(f"    📝 {challenge['description']}")
            print(f"    🎁 Rewards: {challenge['rewards']['score']} pts, {', '.join(challenge['rewards']['badges'])}")
            print()
        
        print("="*60)
        print("💡 Type 'python terminal_game.py --challenge <number>' to start")
        print("💡 Type 'python terminal_game.py --progress' to see your stats")
    
    def start_challenge(self, player_id: str, challenge_number: int):
        """Start a specific challenge by number"""
        available = self.get_available_challenges(player_id)
        
        if challenge_number < 1 or challenge_number > len(available):
            print(f"❌ Invalid challenge number. Choose 1-{len(available)}")
            return None
        
        challenge = available[challenge_number - 1]
        print(f"\n🚀 Starting: {challenge['name']}")
        print(f"📝 {challenge['description']}")
        print(f"🎯 Category: {challenge['category']} | Level: {challenge['level']}")
        print("-"*50)
        
        # Here you would implement the actual challenge logic
        # For now, we'll simulate completion
        return challenge
    
    def complete_challenge(self, player_id: str, challenge_id: str, score_earned: int):
        """Complete a challenge and update progress"""
        player = self.get_or_create_player(player_id)
        node = self.db.query(MapNode).filter(MapNode.id == challenge_id).first()
        
        if not node:
            print("❌ Challenge not found!")
            return False
        
        # Get or create progress record
        progress_record = self.db.query(PlayerProgress).filter(
            PlayerProgress.player_id == player_id,
            PlayerProgress.node_id == challenge_id
        ).first()
        
        if not progress_record:
            progress_record = PlayerProgress(
                player_id=player_id,
                node_id=challenge_id,
                unlocked=True,
                completed=False
            )
            self.db.add(progress_record)
        
        # Check if already completed
        if progress_record.completed:
            print("❌ Challenge already completed!")
            return False
        
        # Mark as completed
        progress_record.completed = True
        progress_record.score_earned = score_earned
        progress_record.completed_at = datetime.now().isoformat()
        
        # Update player stats
        player.total_score += score_earned
        player.current_position = challenge_id
        
        # Award badges
        new_badges = []
        for badge in node.rewards.get("badges", []):
            if badge not in player.badges:
                player.badges.append(badge)
                new_badges.append(badge)
        
        # Unlock new nodes
        self._unlock_new_nodes(player_id, challenge_id)
        
        self.db.commit()
        
        # Display completion message
        print(f"\n🎉 CHALLENGE COMPLETED!")
        print(f"🏆 +{score_earned} points")
        if new_badges:
            print(f"🎖️  New badges: {', '.join(new_badges)}")
        
        return True
    
    def _unlock_new_nodes(self, player_id: str, completed_node: str):
        """Unlock new nodes based on completed requirements"""
        all_nodes = self.db.query(MapNode).all()
        player_progress = self.db.query(PlayerProgress).filter(
            PlayerProgress.player_id == player_id
        ).all()
        
        completed_nodes = [p.node_id for p in player_progress if p.completed]
        
        # Check which nodes can be unlocked
        for node in all_nodes:
            if node.id not in [p.node_id for p in player_progress]:
                # Check if all requirements are met
                requirements_met = all(
                    req in completed_nodes 
                    for req in node.requirements
                )
                
                if requirements_met:
                    # Create progress record for new unlocked node
                    new_progress = PlayerProgress(
                        player_id=player_id,
                        node_id=node.id,
                        unlocked=True,
                        completed=False
                    )
                    self.db.add(new_progress)
                    print(f"🔓 New challenge unlocked: {node.name}")
    
    def show_progress(self, player_id: str):
        """Show detailed player progress"""
        player = self.get_or_create_player(player_id)
        progress_records = self.db.query(PlayerProgress).filter(
            PlayerProgress.player_id == player_id
        ).all()
        
        completed_nodes = [p.node_id for p in progress_records if p.completed]
        unlocked_nodes = [p.node_id for p in progress_records if p.unlocked]
        
        print("\n" + "="*60)
        print(f"📊 PLAYER PROGRESS: {player_id}")
        print("="*60)
        print(f"🏆 Total Score: {player.total_score}")
        print(f"🎖️  Badges ({len(player.badges)}): {', '.join(player.badges) if player.badges else 'None'}")
        print(f"🎓 Skill Levels:")
        for skill, level in player.skill_levels.items():
            icon = {"beginner": "🟢", "intermediate": "🟡", "advanced": "🔴"}.get(level, "⚪")
            print(f"    {skill.title()}: {icon} {level.title()}")
        
        print(f"\n📈 Progress: {len(completed_nodes)}/{len(unlocked_nodes)} challenges completed")
        
        if completed_nodes:
            print(f"\n✅ Completed Challenges:")
            for node_id in completed_nodes:
                node = self.db.query(MapNode).filter(MapNode.id == node_id).first()
                if node:
                    print(f"    ✓ {node.name}")
        
        print("="*60)
