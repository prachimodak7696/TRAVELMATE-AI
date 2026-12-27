"""
Regression Test Suite for TRAVELMATE AI Core Workflows.
Run after applying bug fixes to verify zero regressions across planning, replanning,
budgeting, route optimization, companion routing, and database persistence.
"""
import copy
import pytest
import httpx
from unittest.mock import AsyncMock, patch

from backend.main import app
from backend.agents.budget_agent import BudgetEstimationAgent
from backend.agents.optimizer_agent import TravelPlanOptimizerAgent
from backend.services.auxiliary_service import auxiliary_service
from backend.services.journey_service import optimize_route_sequence
from backend.database.repository import TripRepository


@pytest.mark.asyncio
async def test_reg_health_check():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        r = await client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "healthy"


@pytest.mark.asyncio
async def test_reg_budget_and_optimizer_enforcement(sample_plan):
    state = copy.deepcopy(sample_plan)
    state["user_requirements"]["total_budget"] = 12000
    with patch("backend.agents.budget_agent.llm_service.decide_budget_optimization", AsyncMock(return_value=None)), \
         patch("backend.agents.optimizer_agent.llm_service.decide_optimizer_strategy", AsyncMock(return_value=None)):
        b_res = await BudgetEstimationAgent.run(state)
        state.update(b_res)
        o_res = await TravelPlanOptimizerAgent.run(state)
    assert o_res["optimizer_verdict"]["cost_saved_inr"] > 0
    assert o_res["budget_breakdown"]["total_estimated_budget_inr"] <= b_res["budget_breakdown"]["total_estimated_budget_inr"]


def test_reg_route_optimizer_never_increases_distance():
    res = optimize_route_sequence("Mumbai", "Goa", ["Kolhapur", "Pune", "Satara"], "car")
    assert res["optimized_distance_km"] <= res["original_distance_km"]
    assert res["requires_user_approval"] is True


def test_reg_splitwise_settlement_bounds():
    res = auxiliary_service.calculate_expense_split(20000, ["A", "B", "C", "D"], 4000, 8000, "Goa")
    assert len(res.settlements) <= 3


@pytest.mark.asyncio
async def test_reg_database_save_reload_delete(isolated_repo, sample_plan):
    saved = await TripRepository.save_trip(sample_plan)
    loaded = await TripRepository.get_trip(saved["id"])
    assert loaded["selected_destination"]["name"] == "Goa"
    assert await TripRepository.delete_trip(saved["id"]) is True
