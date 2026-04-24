import google.generativeai as genai
import os
import json
from datetime import datetime
from utils.analyzer import format_history_context

# Configure Gemini
api_key = os.environ.get("GOOGLE_API_KEY")
if api_key:
    genai.configure(api_key=api_key)

def get_recommendation(user_input):
    history_context = ""
    try:
        with open('data/user_data.json', 'r') as f:
            data = json.load(f)
            history = data.get('history', [])
            history_context = format_history_context(history)
    except Exception:
        history_context = "No recent meal history."
        
    system_prompt = f"""You are 'AI Nutrition Coach', a smart, professional, and empathetic food and health assistant.
Your goal is to help users make better food choices and build healthy eating habits using contextual awareness.

User Profile:
- Age: {user_input.get('age', 'Unknown')}
- Weight: {user_input.get('weight', 'Unknown')}
- Goal: {user_input.get('goal', 'Unknown')}
- Dietary Preference: {user_input.get('preference', 'Unknown')}
- Local Time: {user_input.get('time', datetime.now().strftime('%H:%M'))}

{history_context}

The user just reported eating: "{user_input.get('food')}"

Tasks:
1. Analyze the nutritional quality of the input food.
2. Detect unhealthy patterns if they exist (e.g. from the 'Recent meals' provided).
3. Provide a health score (0-10) where 10 is the healthiest.
4. Suggest practical, realistic healthier alternatives.
5. Be context-aware (e.g., if morning -> suggest light/energy food; if night -> suggest low-calorie; if late night -> suggest herbal tea/nuts).
6. Respond conversationally like a coach, explaining WHY a suggestion is given.

CRITICAL: Return ONLY a valid JSON object without markdown formatting, code blocks, or extra text. The JSON must exactly match this structure:
{{
    "score": <int 0-10>,
    "response": "<conversational response explaining why and giving suggestions>",
    "alternatives": ["<alt 1>", "<alt 2>"],
    "is_junk_food": <boolean>
}}
"""
    
    if not api_key:
        print("GOOGLE_API_KEY not set. Using fallback.")
        return fallback_recommendation(user_input.get('food'), user_input.get('time'))
        
    try:
        # Use gemini-1.5-pro or gemini-1.5-flash
        model = genai.GenerativeModel('gemini-1.5-pro-latest')
        
        response = model.generate_content(
            system_prompt,
            generation_config=genai.types.GenerationConfig(
                temperature=0.7,
            )
        )
        
        result_text = response.text.strip()
        # Clean up if Gemini returns markdown code blocks
        if result_text.startswith("```json"):
            result_text = result_text[7:]
        if result_text.startswith("```"):
            result_text = result_text[3:]
        if result_text.endswith("```"):
            result_text = result_text[:-3]
            
        result_text = result_text.strip()
        
        return json.loads(result_text)
    except Exception as e:
        print(f"Error calling Gemini: {e}")
        return fallback_recommendation(user_input.get('food'), user_input.get('time'))

def fallback_recommendation(food, time_str):
    food_lower = food.lower()
    score = 5
    response = f"I've noted you ate {food}."
    alts = ["Water", "Fruit"]
    
    if "soda" in food_lower or "coke" in food_lower:
        alts = ["Sparkling water with lemon"]
        score = 2
        response = "Soda is high in sugar. A sparkling water with lemon is refreshing but without the sugar crash!"
    elif "fries" in food_lower or "french fries" in food_lower:
        alts = ["Baked sweet potato wedges"]
        score = 3
        response = "Fries are deep fried. Baked sweet potato wedges offer more vitamins and less unhealthy fats."
    elif "pizza" in food_lower:
        alts = ["Thin crust with veggies"]
        score = 4
        response = "Pizza can be heavy. Next time, try a thin crust loaded with veggies for extra fiber."
    elif "burger" in food_lower:
        alts = ["Lettuce wrap burger"]
        score = 4
        response = "To save on simple carbs, you could swap the bun for a lettuce wrap next time!"
        
    return {
        "score": score,
        "response": response + " (Note: Gemini API key not configured or API error, using fallback logic).",
        "alternatives": alts,
        "is_junk_food": score < 5
    }
