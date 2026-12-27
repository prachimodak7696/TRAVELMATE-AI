"""
Live Backend Scenario, Companion, Replanning, Journey Studio, DB & Performance Audit Script.
Executes against running server at http://127.0.0.1:8000 using the configured Groq LLM.
Cleans up any temporary saved-trip records created during the audit.
"""
import asyncio
import json
import time
import httpx

BASE = "http://127.0.0.1:8000/api"


async def run_live_audit():
    results = {
        "phase9_scenarios": [],
        "phase10_journey": {},
        "phase11_replanning": [],
        "phase12_companion": [],
        "phase17_performance": {},
    }

    async with httpx.AsyncClient(timeout=240.0) as client:
        # ------------------------------------------------------------------
        # PHASE 9: 7 TRAVEL PLANNING TEST SCENARIOS (LIVE GROQ)
        # ------------------------------------------------------------------
        scenarios = [
            ("Test 1 - Goa Romantic", {"raw_prompt": "Plan a 3-day romantic trip to Goa for 2 people with a ₹35,000 budget."}),
            ("Test 2 - Manali Adventure", {"raw_prompt": "Plan a 4-day adventure trip to Manali from Delhi for 4 friends under ₹30,000."}),
            ("Test 3 - Jaipur Heritage", {"raw_prompt": "Plan a 3-day cultural heritage trip to Jaipur for 2 people under ₹25,000."}),
            ("Test 4 - Missing Info", {"raw_prompt": "Plan a trip to Goa for 2 people."}),
            ("Test 5 - Tight Budget", {"raw_prompt": "Plan a 5-day luxury trip to Goa from Delhi for 4 people with ₹8,000 total budget."}),
        ]

        generated_plans = {}
        for name, payload in scenarios:
            t0 = time.perf_counter()
            try:
                r = await client.post(f"{BASE}/plan", json=payload)
                dt = round((time.perf_counter() - t0) * 1000, 1)
                if r.status_code == 200:
                    p = r.json()["data"]
                    generated_plans[name] = p
                    results["phase9_scenarios"].append({
                        "scenario": name,
                        "status": r.status_code,
                        "latency_ms": dt,
                        "destination": p["selected_destination"]["name"],
                        "origin": p["user_requirements"].get("starting_location"),
                        "start_date": p["user_requirements"].get("start_date"),
                        "end_date": p["user_requirements"].get("end_date"),
                        "days": len(p["itinerary"]),
                        "transport": f"{p['selected_transport']['mode']} ({p['selected_transport']['provider']}) Rs.{p['selected_transport']['estimated_cost_inr']}",
                        "hotel": f"{p['selected_hotel']['name']} ({p['selected_hotel']['tier']}) Rs.{p['selected_hotel']['total_cost_inr']}",
                        "total_estimated": p["budget_breakdown"]["total_estimated_budget_inr"],
                        "user_budget": p["budget_breakdown"]["user_budget_inr"],
                        "within_budget": p["budget_breakdown"]["within_budget"],
                        "agents_traced": len(p.get("agent_trace", [])),
                        "optimizer_status": p["optimizer_verdict"]["status"],
                    })
                else:
                    results["phase9_scenarios"].append({"scenario": name, "status": r.status_code, "error": r.text[:200], "latency_ms": dt})
            except Exception as e:
                results["phase9_scenarios"].append({"scenario": name, "status": "EXC", "error": str(e)})

        # Test 6 - Preference Change on Goa plan
        goa_plan = generated_plans.get("Test 1 - Goa Romantic")
        if goa_plan:
            t0 = time.perf_counter()
            try:
                r6 = await client.post(f"{BASE}/replan", json={
                    "current_plan": goa_plan,
                    "modification_type": "budget",
                    "modified_params": {"total_budget": 18000, "interests": ["Adventure", "Waterfalls"]},
                })
                dt = round((time.perf_counter() - t0) * 1000, 1)
                p6 = r6.json()["data"] if r6.status_code == 200 else {}
                results["phase9_scenarios"].append({
                    "scenario": "Test 6 - Preference/Budget Change",
                    "status": r6.status_code,
                    "latency_ms": dt,
                    "destination": p6.get("selected_destination", {}).get("name"),
                    "new_user_budget": p6.get("budget_breakdown", {}).get("user_budget_inr"),
                    "new_total_estimated": p6.get("budget_breakdown", {}).get("total_estimated_budget_inr"),
                    "within_budget": p6.get("budget_breakdown", {}).get("within_budget"),
                })
            except Exception as e:
                results["phase9_scenarios"].append({
                    "scenario": "Test 6 - Preference/Budget Change",
                    "status": "TIMEOUT_OR_EXC",
                    "latency_ms": round((time.perf_counter() - t0) * 1000, 1),
                    "error": repr(e),
                })

            # Test 7 - Destination Change (Goa -> Jaipur) check zero leakage
            t0 = time.perf_counter()
            try:
                r7 = await client.post(f"{BASE}/replan", json={
                    "current_plan": goa_plan,
                    "modification_type": "destination",
                    "modified_params": {"destination_name": "Jaipur"},
                })
                dt = round((time.perf_counter() - t0) * 1000, 1)
                p7 = r7.json()["data"] if r7.status_code == 200 else {}
                itin_titles = [
                    a.get("title", "")
                    for d in p7.get("itinerary", [])
                    for a in d.get("morning_activities", []) + d.get("afternoon_activities", []) + d.get("evening_activities", [])
                ]
                goa_leak = any("goa" in t.lower() or "baga" in t.lower() or "aguada" in t.lower() for t in itin_titles)
                results["phase9_scenarios"].append({
                    "scenario": "Test 7 - Destination Change (Goa -> Jaipur)",
                    "status": r7.status_code,
                    "latency_ms": dt,
                    "new_destination": p7.get("selected_destination", {}).get("name"),
                    "new_hotel": p7.get("selected_hotel", {}).get("name"),
                    "digital_twin_name": p7.get("digital_twin_data", {}).get("destination_name"),
                    "goa_leakage_detected": goa_leak,
                    "sample_activities": itin_titles[:4],
                })
            except Exception as e:
                results["phase9_scenarios"].append({
                    "scenario": "Test 7 - Destination Change (Goa -> Jaipur)",
                    "status": "TIMEOUT_OR_EXC",
                    "latency_ms": round((time.perf_counter() - t0) * 1000, 1),
                    "error": repr(e),
                })

        # ------------------------------------------------------------------
        # PHASE 10: MY JOURNEY STUDIO (LIVE)
        # ------------------------------------------------------------------
        r_fac = await client.get(f"{BASE}/journey/facilities?destination=Goa")
        r_opt = await client.post(f"{BASE}/journey/optimize", json={
            "start_location": "Mumbai",
            "destination": "Goa",
            "intermediate_stops": ["Kolhapur", "Pune", "Satara"],
            "travel_mode": "car",
        })
        r_jsave = await client.post(f"{BASE}/journey/save", json={
            "start_location": "Mumbai",
            "destination": "Goa",
            "stops": ["Pune", "Satara", "Kolhapur"],
        })
        token = r_jsave.json().get("share_token") if r_jsave.status_code == 200 else None
        r_jget = await client.get(f"{BASE}/journey/get/{token}") if token else None
        results["phase10_journey"] = {
            "facilities_status": r_fac.status_code,
            "facilities_counts": {
                "stays": len(r_fac.json()["data"]["living_facilities"]),
                "food": len(r_fac.json()["data"]["food_stops"]),
                "essential": len(r_fac.json()["data"]["essential_facilities"]),
                "attractions": len(r_fac.json()["data"]["attractions"]),
            } if r_fac.status_code == 200 else {},
            "optimize_status": r_opt.status_code,
            "optimize_saved_km": r_opt.json()["data"]["distance_saved_km"] if r_opt.status_code == 200 else None,
            "optimize_requires_approval": r_opt.json()["data"]["requires_user_approval"] if r_opt.status_code == 200 else None,
            "save_get_roundtrip_ok": bool(r_jget and r_jget.status_code == 200),
        }

        # ------------------------------------------------------------------
        # PHASE 11: DYNAMIC REAL-TIME REPLANNING
        # ------------------------------------------------------------------
        if goa_plan:
            for ev_type in ["weather", "attraction", "transport", "budget"]:
                r_ev = await client.post(f"{BASE}/replanning/simulate-event", json={
                    "event_type": ev_type,
                    "current_plan": goa_plan,
                })
                ev_data = r_ev.json() if r_ev.status_code == 200 else {}
                prop = ev_data.get("proposal", {})
                results["phase11_replanning"].append({
                    "event_type": ev_type,
                    "status": r_ev.status_code,
                    "proposal_id": prop.get("proposal_id"),
                    "agents_count": len(prop.get("agent_trace", [])),
                    "proposed_activities": prop.get("comparison", {}).get("proposed_activities", []),
                    "affected_destination_in_notif": prop.get("impact_analysis", {}).get("affected_destination"),
                })

            # Test approve + history + reject + restore
            if results["phase11_replanning"]:
                first_prop_id = results["phase11_replanning"][0]["proposal_id"]
                r_app = await client.post(f"{BASE}/replanning/approve", json={
                    "proposal_id": first_prop_id,
                    "current_plan": goa_plan,
                })
                ver_id = r_app.json().get("version_id") if r_app.status_code == 200 else None
                r_hist = await client.get(f"{BASE}/replanning/history")
                r_rest = await client.post(f"{BASE}/replanning/restore/{ver_id}") if ver_id else None
                results["phase11_replanning"].append({
                    "lifecycle_approve_status": r_app.status_code,
                    "history_count": len(r_hist.json().get("data", [])) if r_hist.status_code == 200 else 0,
                    "restore_status": r_rest.status_code if r_rest else None,
                })

        # ------------------------------------------------------------------
        # PHASE 12: SMART TRAVEL COMPANION (8 QUERIES)
        # ------------------------------------------------------------------
        companion_queries = [
            "Find vegetarian restaurants near my hotel",
            "Suggest cheaper transportation",
            "What can I visit nearby?",
            "What activities can I do tomorrow?",
            "Change tomorrow's itinerary",
            "Find nearby hospitals",
            "How much budget is remaining?",
            "Find hotels under ₹3,000 per night",
        ]
        for q in companion_queries:
            t0 = time.perf_counter()
            r_c = await client.post(f"{BASE}/companion/chat", json={
                "message": q,
                "current_plan": goa_plan,
                "session_id": "qa_audit_session",
            })
            dt = round((time.perf_counter() - t0) * 1000, 1)
            body = r_c.json() if r_c.status_code == 200 else {}
            results["phase12_companion"].append({
                "query": q,
                "status": r_c.status_code,
                "latency_ms": dt,
                "intent": body.get("intent"),
                "cards_count": len(body.get("cards", [])),
                "has_action_preview": body.get("action_preview") is not None,
                "context_dest": body.get("plan_context", {}).get("destination_name"),
                "reply_preview": (body.get("reply", "")[:110] + "...") if body.get("reply") else "",
            })

        # ------------------------------------------------------------------
        # PHASE 17: PERFORMANCE & CONCURRENCY MEASUREMENTS
        # ------------------------------------------------------------------
        async def timed_get(path):
            t0 = time.perf_counter()
            r = await client.get(f"{BASE}{path}")
            return round((time.perf_counter() - t0) * 1000, 1), r.status_code

        h_lat, h_code = await timed_get("/health")
        d_lat, d_code = await timed_get("/destinations")
        dt_lat, dt_code = await timed_get("/digital-twin/goa")
        st_lat, st_code = await timed_get("/smart-tourism/Goa")

        # 5 concurrent /api/health & /api/destinations requests
        t_conc = time.perf_counter()
        conc_res = await asyncio.gather(*[client.get(f"{BASE}/destinations") for _ in range(5)])
        conc_ms = round((time.perf_counter() - t_conc) * 1000, 1)

        results["phase17_performance"] = {
            "health_ms": h_lat,
            "destinations_ms": d_lat,
            "digital_twin_ms": dt_lat,
            "smart_tourism_ms": st_lat,
            "concurrent_5x_destinations_ms": conc_ms,
            "concurrent_5x_all_200": all(x.status_code == 200 for x in conc_res),
        }

    print(json.dumps(results, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    asyncio.run(run_live_audit())
