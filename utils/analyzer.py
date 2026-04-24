def analyze_history(history_data):
    recent = history_data[-5:] if len(history_data) >= 5 else history_data
    junk_count = 0
    for h in recent:
        score = h.get('score')
        if score is not None and int(score) < 5:
            junk_count += 1
            
    return {
        "recent_meals": recent,
        "junk_frequency": junk_count,
        "pattern": "High Junk Food" if junk_count >= 2 else "Normal"
    }

def format_history_context(history_data):
    if not history_data:
        return "No recent meal history."
        
    analysis = analyze_history(history_data)
    
    if not analysis['recent_meals']:
        return "No recent meal history."
        
    context = "Recent meals:\n"
    for h in analysis['recent_meals']:
        context += f"- {h.get('food')} (Score: {h.get('score')})\n"
        
    context += f"Junk food frequency in recent meals: {analysis['junk_frequency']} out of {len(analysis['recent_meals'])}.\n"
    if analysis['pattern'] == "High Junk Food":
        context += "WARNING: User has a pattern of eating junk food recently. Address this gently but firmly in your response."
        
    return context
