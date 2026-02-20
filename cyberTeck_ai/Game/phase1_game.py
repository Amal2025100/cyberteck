import random

class Phase1Game:
    def __init__(self):
        self.player_health = 100
        self.computer_health = 100  # Optional if تريد counter-attack
        self.player_points = 0
        self.tools = {
            "Firewall": {"strength": 20, "cost": 0},
            "IDS": {"strength": 15, "cost": 0}
        }
        self.attacks = ["Brute Force", "Malware", "Data Theft"]

    def show_status(self):
        print(f"\n💪 Player Health: {self.player_health} | Points: {self.player_points}")
        print(f"🛡️  Tools: {', '.join([f'{k}({v['strength']})' for k,v in self.tools.items()])}")

    def computer_attack(self):
        attack = random.choice(self.attacks)
        damage = random.randint(5, 20)
        print(f"\n💻 Computer launches {attack} causing {damage} damage!")
        total_defense = sum(tool["strength"] for tool in self.tools.values())
        net_damage = max(damage - total_defense, 0)
        self.player_health -= net_damage
        blocked = min(damage, total_defense)
        print(f"🛡️  Player blocks {blocked}, takes {net_damage} damage.")

        if net_damage == 0:
            self.player_points += 10
            print("🎉 Perfect block! +10 points")

    def player_turn(self):
        self.show_status()
        print("\nChoose action:")
        print("1️⃣  Block (do nothing special, just defend)")
        print("2️⃣  Upgrade tool (spend points to increase strength)")

        choice = input("Your choice (1/2): ")
        if choice == "1":
            print("🛡️  You brace for the attack.")
        elif choice == "2":
            print(f"Your points: {self.player_points}")
            for idx, tool in enumerate(self.tools.keys(), 1):
                print(f"{idx}. {tool} (strength: {self.tools[tool]['strength']}, cost: 20)")
            t_choice = input("Which tool to upgrade? (number): ")
            try:
                t_choice = int(t_choice)
                tool_name = list(self.tools.keys())[t_choice-1]
                if self.player_points >= 20:
                    self.tools[tool_name]["strength"] += 5
                    self.player_points -= 20
                    print(f"✅ {tool_name} upgraded! New strength: {self.tools[tool_name]['strength']}")
                else:
                    print("❌ Not enough points!")
            except:
                print("❌ Invalid selection")
        else:
            print("❌ Invalid action")

    def play_turn(self):
        self.player_turn()
        self.computer_attack()

    def play_game(self):
        print("=== Phase 1: Beginner Defense ===")
        while self.player_health > 0:
            self.play_turn()
            if self.player_health <= 0:
                print("\n💀 You lost the game 😢")
                break
        print("Game Over")

# ====== Run the game ======
if __name__ == "__main__":
    game = Phase1Game()
    game.play_game()
