class PerformanceTracker:
    def __init__(self):
        self.correct = 0
        self.wrong = 0

    def record(self, is_correct):
        if is_correct:
            self.correct += 1
        else:
            self.wrong += 1

    def difficulty_level(self):
        total = self.correct + self.wrong
        if total < 3:
            return "easy"
        ratio = self.correct / total
        if ratio > 0.75:
            return "hard"
        elif ratio > 0.5:
            return "medium"
        return "easy"
