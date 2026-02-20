QUESTION_TEMPLATES = [
    {
        "domain": "network",
        "difficulty": "basic",
        "question": "What is the main role of a {tool}?",
        "options": [
            "Encrypt data",
            "Filter network traffic",
            "Store credentials"
        ],
        "correct_index": 1,
        "weight": 10,
        "variables": {
            "tool": ["firewall", "IDS", "IPS"]
        }
    },
    {
        "domain": "web",
        "difficulty": "basic",
        "question": "Which vulnerability is caused by improper input validation?",
        "options": [
            "SQL Injection",
            "DDoS",
            "Brute Force"
        ],
        "correct_index": 0,
        "weight": 10
    },
    {
        "domain": "defense",
        "difficulty": "scenario",
        "question": "A server shows repeated failed logins. What should you do first?",
        "options": [
            "Ignore the alerts",
            "Analyze authentication logs",
            "Reboot the server"
        ],
        "correct_index": 1,
        "weight": 20
    }
]