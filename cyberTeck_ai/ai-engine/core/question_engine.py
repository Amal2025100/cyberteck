import random
from core.question_bank import QUESTION_TEMPLATES

class QuestionEngine:
    def __init__(self):
        self.used_questions = set()

    def generate_questions(self, count=10):
        # نسخ قائمة القوالب لتجنب تعديل الأصلية
        available_questions = QUESTION_TEMPLATES.copy()
        questions = []

        while len(questions) < count and available_questions:
            template = random.choice(available_questions)

            question_text = template["question"]
            if "variables" in template:
                for var, values in template["variables"].items():
                    question_text = question_text.replace(
                        f"{{{var}}}", random.choice(values)
                    )

            q = {
                "domain": template["domain"],
                "difficulty": template["difficulty"],
                "question": question_text,
                "options": random.sample(template["options"], len(template["options"])),
                "correct_index": template["correct_index"],
                "weight": template["weight"]
            }

            questions.append(q)
            available_questions.remove(template)  # تمنع التكرار

        random.shuffle(questions)
        return questions
    def generate(self, count=1):
     return self.generate_questions(count)

