class PlayerProfile:
    def __init__(self):
        self.total_score = 0
        self.metrics = {
            "offensive": 0,
            "defensive": 0,
            "analytic": 0,
            "risk": 0
        }
        self.history = []

    def apply_impact(self, impact: dict):
        self.total_score += impact.get("score", 0)
        for k in self.metrics:
            self.metrics[k] += impact.get(k, 0)

    def snapshot(self):
        return {
            "score": self.total_score,
            "metrics": self.metrics.copy()
        }
