def determine_level(score):
    if score < 40:
        return "Beginner"
    elif score < 80:
        return "Intermediate"
    return "Advanced"
