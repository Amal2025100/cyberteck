class AssessmentSession:
    def __init__(self):
        self.profile = PlayerProfile()
        self.question_engine = QuestionEngine()
        self.scenario_engine = ScenarioEngine()
        self.tracker = PerformanceTracker() 
