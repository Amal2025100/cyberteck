"""
Unified CyberTeck Map Demo
Demonstrates the combined comprehensive and adaptive map system
"""

from core.adaptive_map import adaptive_map

def demo_unified_map():
    """Demonstrate the unified CyberTeck map system"""
    
    print("🗺️  UNIFIED CYBERTECK MAP DEMO")
    print("=" * 60)
    
    # Demo 1: Show level breakdown
    print("\n📊 LEVEL BREAKDOWN:")
    print("-" * 30)
    
    for level, config in adaptive_map.level_zones.items():
        print(f"{config['color']} {level.title()}:")
        print(f"   📍 Zones: {len(config['zones'])} ({', '.join(map(str, config['zones']))})")
        print(f"   🎯 Total Nodes: {config['total_nodes']}")
        print(f"   🏆 Max Score: {config['max_score']}")
        print(f"   ⏱️  Time: {config['estimated_time']}")
        print()
    
    # Demo 2: Show adaptive selection
    print("\n🎯 ADAPTIVE SELECTION DEMO:")
    print("-" * 30)
    
    test_players = [
        {"id": "beginner_player", "level": "beginner"},
        {"id": "intermediate_player", "level": "intermediate"},
        {"id": "advanced_player", "level": "advanced"},
        {"id": "expert_player", "level": "expert"},
        {"id": "master_player", "level": "master"}
    ]
    
    for player in test_players:
        print(f"\n👤 {player['id'].title()}:")
        adaptive_map_data = adaptive_map.get_adaptive_map(player['id'], player['level'])
        print(f"   🎯 Level: {player['level']}")
        print(f"   📍 Available Zones: {adaptive_map_data['available_zones']}")
        print(f"   🎮 Total Nodes: {adaptive_map_data['total_nodes']}")
        print(f"   🏆 Max Score: {adaptive_map_data['level_config']['max_score']}")
    
    # Demo 3: Show difficulty choices
    print("\n🎮 DIFFICULTY CHOICES DEMO:")
    print("-" * 30)
    
    # Test intermediate player choices
    choices = adaptive_map.get_available_choices("test_player", "intermediate")
    
    print("Available choices for Intermediate player:")
    for choice in choices['available_choices']:
        status = "✅ Available" if choice['is_available'] else "🔒 Locked"
        current = " (Current)" if choice['is_current'] else ""
        print(f"   {choice['color']} {choice['level'].title()}: {status}{current}")
        print(f"      📍 Nodes: {choice['total_nodes']}, 🏆 Score: {choice['max_score']}")
    
    # Demo 4: Show zone progression
    print("\n🛤️  ZONE PROGRESSION:")
    print("-" * 30)
    
    zone_descriptions = {
        1: "🟢 Digital Foundation City - Core cybersecurity fundamentals",
        2: "🟡 Application & Defense District - Web and application security", 
        3: "🔵 Crypto & Cloud City - Advanced technical security",
        4: "🔴 Advanced Threat Arena - Specialized security roles",
        5: "🟣 Cyber Warfare Core - Strategic level security"
    }
    
    for zone_num, description in zone_descriptions.items():
        print(f"Zone {zone_num}: {description}")
    
    # Demo 5: Show unified features
    print("\n✨ UNIFIED FEATURES:")
    print("-" * 30)
    
    features = [
        "🗺️  Comprehensive 45 nodes + 6 bosses",
        "🎯 Adaptive difficulty system integration", 
        "📊 5 specialized zones with unique themes",
        "🎮 Terminal-based command challenges",
        "🏆 Progressive skill development",
        "🧠 AI assessment integration",
        "💰 5000+ total points across all zones",
        "🎖️  40+ unique badges and achievements",
        "⏱️  10-12 weeks complete journey",
        "👑 Cyber War Champion final achievement"
    ]
    
    for feature in features:
        print(f"   {feature}")
    
    print("\n🎯 UNIFIED SYSTEM BENEFITS:")
    print("-" * 30)
    benefits = [
        "✅ Combines comprehensive content with adaptive learning",
        "✅ Personalized experience based on skill level",
        "✅ Progressive difficulty with zone-based structure",
        "✅ Flexible player choice within constraints",
        "✅ Rich content with specialized themes",
        "✅ Terminal-based practical challenges",
        "✅ Complete cybersecurity learning journey"
    ]
    
    for benefit in benefits:
        print(f"   {benefit}")

def demo_api_usage():
    """Demonstrate API usage for unified map"""
    
    print("\n🌐 UNIFIED API USAGE:")
    print("=" * 60)
    
    print("\n1. Get Adaptive Map:")
    print("GET /map/{player_id}")
    print("Response: Adaptive map based on player's assessed level")
    
    print("\n2. Get Difficulty Choices:")
    print("GET /map/{player_id}/choices") 
    print("Response: Available difficulty levels for player")
    
    print("\n3. Choose Difficulty:")
    print("POST /map/{player_id}/choose-difficulty")
    print('Body: {"desired_level": "beginner"}')
    print("Response: Customized map for chosen level")
    
    print("\n4. Get Zone Details:")
    print("GET /map/{player_id}/zone/{zone_number}")
    print("Response: Detailed information about specific zone")
    
    print("\n5. Complete Node:")
    print("POST /map/complete-node")
    print('Body: {"player_id": "user123", "node_id": "network_bootcamp", "score_earned": 30}')
    print("Response: Updated progress and unlocked nodes")

if __name__ == "__main__":
    demo_unified_map()
    demo_api_usage()
