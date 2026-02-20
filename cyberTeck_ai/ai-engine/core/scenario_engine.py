import random
from dataclasses import dataclass, asdict

@dataclass
class Scenario:
    id: str
    title: str
    description: str
    situation: str
    options: dict
    correct_option: str
    impact: dict
    category: str
    difficulty: str


# =========================
# Scenario Bank
# =========================
SCENARIO_BANK = [
    Scenario(
        id="SCN-001",
        title="Suspicious Login Attempts",
        description="Multiple failed login attempts detected on admin account",
        situation="Your monitoring system shows repeated failed SSH login attempts from a foreign IP.",
        options={
            "A": "Block the IP immediately",
            "B": "Monitor traffic and gather more data",
            "C": "Ignore the alert",
            "D": "Shut down the server"
        },
        correct_option="A",
        impact={
            "score": 15,
            "defensive": 2,
            "offensive": 0,
            "analytic": 1
        },
        category="network_security",
        difficulty="easy"
    ),

    Scenario(
        id="SCN-002",
        title="Web Application Vulnerability",
        description="User input not validated properly",
        situation="You discover that a login form does not sanitize user input.",
        options={
            "A": "Leave it as it is",
            "B": "Add input validation and sanitization",
            "C": "Disable the login feature",
            "D": "Expose error messages for debugging"
        },
        correct_option="B",
        impact={
            "score": 20,
            "defensive": 2,
            "offensive": 0,
            "analytic": 2
        },
        category="web_security",
        difficulty="medium"
    ),

    Scenario(
        id="SCN-003",
        title="Malware Detected",
        description="Suspicious process detected on endpoint",
        situation="An endpoint security tool flags an unknown process consuming high CPU.",
        options={
            "A": "Terminate the process immediately",
            "B": "Analyze the process behavior",
            "C": "Ignore the alert",
            "D": "Reboot the system"
        },
        correct_option="B",
        impact={
            "score": 25,
            "defensive": 1,
            "offensive": 0,
            "analytic": 3
        },
        category="malware_analysis",
        difficulty="medium"
    ),

    Scenario(
        id="SCN-004",
        title="Data Exfiltration Alert",
        description="Large data transfer detected",
        situation="Outbound traffic spikes late at night sending data to unknown server.",
        options={
            "A": "Block outbound traffic",
            "B": "Investigate logs and network flows",
            "C": "Notify management only",
            "D": "Do nothing"
        },
        correct_option="B",
        impact={
            "score": 30,
            "defensive": 1,
            "offensive": 0,
            "analytic": 3
        },
        category="forensics",
        difficulty="hard"
    ),

    Scenario(
        id="SCN-005",
        title="Privilege Escalation Attempt",
        description="User attempting unauthorized privilege escalation",
        situation="System logs show a user attempting to run sudo commands without permission.",
        options={
            "A": "Disable the user account",
            "B": "Monitor the activity",
            "C": "Ignore the logs",
            "D": "Grant temporary access"
        },
        correct_option="A",
        impact={
            "score": 25,
            "defensive": 2,
            "offensive": 0,
            "analytic": 1
        },
        category="system_security",
        difficulty="medium"
    )
]


# =========================
# Scenario Engine
# =========================
class ScenarioEngine:
    def __init__(self):
        self.used_scenarios = set()

    def generate_scenario(self, difficulty=None):
        available = [
            s for s in SCENARIO_BANK
            if s.id not in self.used_scenarios
            and (difficulty is None or s.difficulty == difficulty)
        ]

        if not available:
            self.used_scenarios.clear()
            available = SCENARIO_BANK.copy()

        scenario = random.choice(available)
        self.used_scenarios.add(scenario.id)

        shuffled_options = list(scenario.options.items())
        random.shuffle(shuffled_options)
        scenario.options = dict(shuffled_options)
        return asdict(scenario)

    def evaluate_response(self, scenario_data, chosen_option):
        correct = scenario_data["correct_option"] == chosen_option
        return {
            "is_correct": correct,
            "impact": scenario_data["impact"] if correct else {
                "score": 0,
                "defensive": 0,
                "offensive": 0,
                "analytic": 0
            }
        }