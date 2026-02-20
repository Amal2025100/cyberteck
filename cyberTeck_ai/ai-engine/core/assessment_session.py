from core.player_profile import PlayerProfile
from core.question_engine import QuestionEngine
from core.scenario_engine import ScenarioEngine
from core.performance_tracker import PerformanceTracker
from core.behavior_analyzer import analyze
from core.decision_engine import determine_level

class AssessmentSession:
    def __init__(self):
        self.profile = PlayerProfile()
        self.question_engine = QuestionEngine()
        self.scenario_engine = ScenarioEngine()
        self.tracker = PerformanceTracker()

    # -------------------
    # أسئلة
    # -------------------
    def ask_question(self):
        questions = self.question_engine.generate(1)
        return questions[0]

    def answer_question(self, question, is_correct):
        weight = question.get("weight", 0)
        self.profile.apply_impact({
            "score": weight,
            "analytic": 1 if is_correct else 0
        })
        self.tracker.record(is_correct)

    # -------------------
    # سيناريوهات
    # -------------------
    def get_scenario(self, difficulty=None):
        return self.scenario_engine.generate_scenario(difficulty=difficulty)

    def answer_scenario(self, scenario, chosen_option):
        result = self.scenario_engine.evaluate_response(scenario, chosen_option)
        self.profile.apply_impact(result["impact"])
        self.tracker.record(result["is_correct"])

    # -------------------
    # النتيجة النهائية
    # -------------------
    def finalize(self):
        behavior = analyze(self.profile)
        level = determine_level(self.profile.total_score)
        role_map = {"defensive": "blue_team", "offensive": "red_team", "analytic": "analyst"}

        return {
            "level": level,
            "role": role_map[behavior["role"]],
            "play_style": behavior["style"],
            "coach_limit": 2 if level == "Beginner" else 5,
            "score": self.profile.total_score,
            "metrics": self.profile.metrics
        }
