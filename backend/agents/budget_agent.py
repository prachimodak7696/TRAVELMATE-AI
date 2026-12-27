import time
import logging
from typing import Dict, Any, List
from datetime import datetime
from backend.models.state import TravelPlanState
from backend.services.llm_service import llm_service

logger = logging.getLogger("travelmate.agent.budget")

class BudgetEstimationAgent:
    name: str = "Budget Estimation Agent"

    @classmethod
    async def run(cls, state: TravelPlanState) -> Dict[str, Any]:
        start_time = time.time()
        logger.info("Executing Budget Estimation Agent...")

        user_reqs = state.get("user_requirements", {})
        try:
            raw_b = user_reqs.get("total_budget")
            user_budget = max(0, int(float(raw_b))) if raw_b not in (None, "") else 25000
        except (TypeError, ValueError):
            user_budget = 25000
        try:
            raw_t = user_reqs.get("num_travellers")
            num_travellers = max(1, int(float(raw_t))) if raw_t not in (None, "") else 2
        except (TypeError, ValueError):
            num_travellers = 2
        
        start_str = user_reqs.get("start_date", "2026-12-01")
        end_str = user_reqs.get("end_date", "2026-12-05")
        try:
            d1 = datetime.fromisoformat(start_str)
            d2 = datetime.fromisoformat(end_str)
            num_days = max(1, (d2 - d1).days)
        except Exception:
            num_days = 4

        selected_transport = state.get("selected_transport") or {}
        try:
            transport_cost = max(0, int(float(selected_transport.get("estimated_cost_inr") or 6000)))
        except (TypeError, ValueError):
            transport_cost = 6000

        selected_hotel = state.get("selected_hotel") or {}
        try:
            hotel_cost = max(0, int(float(selected_hotel.get("total_cost_inr") or 12000)))
        except (TypeError, ValueError):
            hotel_cost = 12000

        # Budget-adaptive allocation per person per day
        daily_pax_budget = user_budget / max(1, (num_travellers * num_days))
        if daily_pax_budget < 1800:
            food_per_person_day = 450
            activity_per_person_day = 250
        elif daily_pax_budget < 3500:
            food_per_person_day = 700
            activity_per_person_day = 450
        else:
            food_per_person_day = 1200
            activity_per_person_day = 800

        food_cost = food_per_person_day * num_travellers * num_days
        activities_cost = activity_per_person_day * num_travellers * num_days
        other_cost = int((transport_cost + hotel_cost + food_cost + activities_cost) * 0.05)

        total_estimated = transport_cost + hotel_cost + food_cost + activities_cost + other_cost
        remaining_budget = user_budget - total_estimated
        within_budget = total_estimated <= user_budget

        suggestions: List[str] = []
        decision_source = "Rule Engine"

        # 1. Try LLM dynamic financial analysis
        llm_budget = await llm_service.decide_budget_optimization(
            user_budget=user_budget,
            total_estimated=total_estimated,
            breakdown={
                "transportation_cost_inr": transport_cost,
                "accommodation_cost_inr": hotel_cost,
                "food_cost_inr": food_cost,
                "activities_cost_inr": activities_cost,
                "other_expenses_inr": other_cost
            },
            num_travellers=num_travellers,
            num_days=num_days
        )
        if llm_budget and llm_budget.get("optimization_suggestions"):
            suggestions = llm_budget["optimization_suggestions"]
            decision_source = "Groq Real-Time LLM"

        # 2. Heuristic fallback suggestions if LLM is offline
        if not suggestions:
            if not within_budget:
                deficit = total_estimated - user_budget
                suggestions.append(f"Trip exceeds target budget by ₹{deficit:,}.")
                if hotel_cost > (user_budget * 0.40):
                    suggestions.append("Switch accommodation to Budget/Homestay tier to save up to ₹5,000 - ₹8,000.")
                if transport_cost > (user_budget * 0.35):
                    suggestions.append("Consider Vande Bharat or Superfast Express train to reduce travel cost by 40-50%.")
                suggestions.append("Group activities geographically to minimize local cab fares.")
            else:
                surplus = remaining_budget
                suggestions.append(f"Comfortable surplus of ₹{surplus:,} remaining in your budget.")
                suggestions.append("Budget covers all meals, entry permits, and planned activities.")

        budget_breakdown = {
            "transportation_cost_inr": transport_cost,
            "accommodation_cost_inr": hotel_cost,
            "food_cost_inr": food_cost,
            "activities_cost_inr": activities_cost,
            "other_expenses_inr": other_cost,
            "total_estimated_budget_inr": total_estimated,
            "user_budget_inr": user_budget,
            "remaining_budget_inr": remaining_budget,
            "within_budget": within_budget,
            "currency": "INR",
            "optimization_suggestions": suggestions
        }

        duration = round((time.time() - start_time) * 1000, 2)
        trace_item = {
            "agent": cls.name,
            "status": "Completed",
            "execution_time_ms": duration,
            "summary": f"Calculated total estimate: ₹{total_estimated:,} vs budget ₹{user_budget:,} ({'Within Budget' if within_budget else 'Needs Optimization'})."
        }

        return {
            "budget_breakdown": budget_breakdown,
            "agent_trace": [trace_item]
        }
