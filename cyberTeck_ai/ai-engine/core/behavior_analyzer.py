def analyze(profile):
    m = profile.metrics
    role = max(["offensive", "defensive", "analytic"], key=lambda k: m[k])
    total = sum(m.values()) or 1
    risk_ratio = m["risk"] / total

    if risk_ratio > 0.4:
        style = "Aggressive"
    elif risk_ratio < 0.15:
        style = "Cautious"
    else:
        style = "Balanced"

    return {"role": role, "style": style}
