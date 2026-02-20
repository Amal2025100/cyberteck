from sqlalchemy import Column, Integer, String, Text, Boolean, JSON, ForeignKey
from sqlalchemy.orm import relationship
from database import Base

class MapNode(Base):
    __tablename__ = "map_nodes"
    
    id = Column(String(50), primary_key=True)
    name = Column(String(100), nullable=False)
    description = Column(Text)
    x = Column(Integer, nullable=False)
    y = Column(Integer, nullable=False)
    level = Column(String(20), nullable=False)  # beginner, intermediate, advanced, master
    category = Column(String(20), nullable=False)  # defensive, offensive, analytic, neutral
    requirements = Column(JSON)  # List of required node IDs
    rewards = Column(JSON)  # Score and badges
    challenges = Column(JSON)  # List of challenge IDs
    is_default = Column(Boolean, default=False)  # For default nodes

class Player(Base):
    __tablename__ = "players"
    
    player_id = Column(String(50), primary_key=True)
    current_position = Column(String(50), default="start")
    total_score = Column(Integer, default=0)
    badges = Column(JSON, default=list)  # List of badge names
    skill_levels = Column(JSON, default=dict)  # skill -> level mapping
    created_at = Column(String(50))  # ISO timestamp
    last_active = Column(String(50))  # ISO timestamp

class PlayerProgress(Base):
    __tablename__ = "player_progress"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    player_id = Column(String(50), ForeignKey("players.player_id"), nullable=False)
    node_id = Column(String(50), ForeignKey("map_nodes.id"), nullable=False)
    completed = Column(Boolean, default=False)
    unlocked = Column(Boolean, default=False)
    score_earned = Column(Integer, default=0)
    completed_at = Column(String(50))  # ISO timestamp
    
    # Relationships
    player = relationship("Player", backref="progress")
    node = relationship("MapNode")

class AssessmentResult(Base):
    __tablename__ = "assessment_results"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    player_id = Column(String(50), ForeignKey("players.player_id"), nullable=False)
    level = Column(String(20))  # beginner, intermediate, advanced
    role = Column(String(20))  # blue_team, red_team, analyst
    play_style = Column(String(20))  # aggressive, cautious, balanced
    score = Column(Integer)
    metrics = Column(JSON)  # detailed metrics
    recommended_path = Column(JSON)  # recommended node IDs
    completed_at = Column(String(50))  # ISO timestamp
    
    # Relationship
    player = relationship("Player", backref="assessments")
