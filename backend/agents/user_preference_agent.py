import time
import logging
from typing import Dict, Any
from backend.models.state import TravelPlanState
from backend.services.llm_service import llm_service

logger = logging.getLogger("travelmate.agent.user_preference")

class UserPreferenceAgent:
    name: str = "User Preference Agent"

    @classmethod
    async def run(cls, state: TravelPlanState) -> Dict[str, Any]:
        start_time = time.time()
        logger.info("Executing User Preference Agent...")

        raw_prompt = state.get("raw_prompt")
        existing_reqs = state.get("user_requirements", {}) or {}

        extracted = {}
        if raw_prompt and raw_prompt.strip():
            extracted = await llm_service.extract_preferences_from_nlp(raw_prompt)

        # Merge requirements: User's explicit prompt takes top precedence
        merged_reqs = {**existing_reqs}
        if extracted:
            for k, v in extracted.items():
                if v is not None and v != "":
                    merged_reqs[k] = v

        # Smart Group Travel Planning (Feature 2)
        group_members = merged_reqs.get("group_members", [])
        if group_members and len(group_members) > 1:
            all_interests = set(merged_reqs.get("interests", []))
            group_budgets = []
            
            for m in group_members:
                m_interests = m.get("interests", [])
                all_interests.update(m_interests)
                if m.get("budget_preference"):
                    group_budgets.append(m["budget_preference"])

            if group_budgets:
                avg_budget = int(sum(group_budgets) / len(group_budgets))
                merged_reqs["total_budget"] = avg_budget

            merged_reqs["interests"] = list(all_interests)
            merged_reqs["travel_type"] = "Group"
            merged_reqs["num_travellers"] = len(group_members)

        if not merged_reqs.get("starting_location"):
            merged_reqs["starting_location"] = "New Delhi"
        if not merged_reqs.get("start_date"):
            merged_reqs["start_date"] = "2026-12-01"
        if not merged_reqs.get("end_date"):
            merged_reqs["end_date"] = "2026-12-05"
        if not merged_reqs.get("total_budget"):
            merged_reqs["total_budget"] = 25000
        if not merged_reqs.get("num_travellers"):
            merged_reqs["num_travellers"] = 2
        if not merged_reqs.get("interests"):
            merged_reqs["interests"] = ["Nature", "Food", "Culture"]

        duration = round((time.time() - start_time) * 1000, 2)
        trace_item = {
            "agent": cls.name,
            "status": "Completed",
            "execution_time_ms": duration,
            "summary": f"Structured requirements extracted for {merged_reqs.get('travel_type', 'Traveler')} trip from {merged_reqs['starting_location']}."
        }

        return {
            "user_requirements": merged_reqs,
            "agent_trace": [trace_item]
        }
