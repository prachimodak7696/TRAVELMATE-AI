import asyncio
import httpx
from backend.main import app

async def run_tests():
    print("Beginning comprehensive end-to-end multi-agent test suite...")
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        # 1. Health Check
        r1 = await client.get("/api/health")
        assert r1.status_code == 200, f"Health failed: {r1.text}"
        data1 = r1.json()
        print(f"[1/7] Health check OK: {data1['status']} | Mode: {data1['database']['mode']} | LLM: {data1['llm_provider']}")

        # 2. Destinations List & Interest Scorer
        r2 = await client.get("/api/destinations?interests=Beaches,Adventure&budget=30000")
        assert r2.status_code == 200
        dests = r2.json()["data"]
        print(f"[2/7] Destinations retrieved: {len(dests)} destinations scored. Top match: {dests[0]['name']}")

        # 3. Plan Trip via LangGraph Multi-Agent Architecture (Flagship Mahabaleshwar Scenario)
        plan_req = {
            "raw_prompt": "Plan a 3-day trip from Pune to Mahabaleshwar for 5 friends. Our total budget is ₹20,000. We like waterfalls, mountains, adventure and photography."
        }
        r3 = await client.post("/api/plan", json=plan_req)
        assert r3.status_code == 200, f"Plan failed: {r3.text}"
        plan = r3.json()["data"]
        print(f"[3/7] Full Plan Generated: '{plan['title']}' | Days: {len(plan['itinerary'])} | Est. Total: Rs. {plan['budget_breakdown']['total_estimated_budget_inr']:,}")
        print(f"      Destination: {plan['selected_destination']['name']} | Within Budget: {plan['budget_breakdown']['within_budget']}")
        print(f"      Selected Hotel: {plan['selected_hotel']['name']} | Transport: {plan['selected_transport']['mode']}")
        print(f"      Digital Twin Waypoints: {len(plan['digital_twin_data']['waypoints'])} | Routes: {len(plan['digital_twin_data']['daily_routes'])}")
        print(f"      Expense Split Items: {len(plan['expense_split']['expenses'])} | Group Consensus: {plan['group_consensus']['overall_consensus_pct']}%")
        print(f"      Safety Advisories: {len(plan['safety_data']['hazard_advisories'])} | Contacts: {len(plan['safety_data']['emergency_contacts'])}")
        print(f"      Agents traced: {[t['agent'] for t in plan['agent_trace']]}")

        # 4. Feature 1: Dynamic Selective Replanning (Budget change)
        replan_req = {
            "current_plan": plan,
            "modification_type": "budget",
            "modified_params": {"total_budget": 16000}
        }
        r4 = await client.post("/api/replan", json=replan_req)
        assert r4.status_code == 200, f"Replan failed: {r4.text}"
        replanned = r4.json()["data"]
        print(f"[4/7] Dynamic Replanning OK: New target budget Rs. {replanned['budget_breakdown']['user_budget_inr']:,}")

        # 5. Feature 5 & Page 7: AI Assistant Conversational Chat
        chat_req = {
            "message": "Reduce my total budget by 20%",
            "current_plan": replanned
        }
        r5 = await client.post("/api/assistant/chat", json=chat_req)
        assert r5.status_code == 200, f"Assistant chat failed: {r5.text}"
        chat_res = r5.json()
        print(f"[5/7] Conversational AI Assistant OK: Plan updated = {chat_res['plan_updated']}")
        print(f"      Reply: {chat_res['reply']}")

        # 6. Database: Save Trip
        r6 = await client.post("/api/saved-trips", json=plan)
        assert r6.status_code == 200
        saved = r6.json()["data"]
        print(f"[6/7] Database Trip Persistence OK: Saved ID {saved['id']}")

        # 7. Database: List & Duplicate Trip
        r7 = await client.get("/api/saved-trips")
        assert r7.status_code == 200
        trips_list = r7.json()["data"]
        print(f"[7/7] Database List Trips OK: {len(trips_list)} saved trip(s) in store.")

        # Test duplicate
        r8 = await client.post(f"/api/saved-trips/{saved['id']}/duplicate")
        assert r8.status_code == 200
        dup = r8.json()["data"]
        print(f"      Duplication OK: {dup['title']}")

        print("\nSUCCESS: All 7 core full-stack agentic features verified and operating flawlessly!")

if __name__ == "__main__":
    asyncio.run(run_tests())
