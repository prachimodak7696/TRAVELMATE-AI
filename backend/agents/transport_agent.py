import time
import logging
from typing import Dict, Any, List
from backend.models.state import TravelPlanState
from backend.services.llm_service import llm_service

logger = logging.getLogger("travelmate.agent.transport")

class TransportationAgent:
    name: str = "Transportation Agent"

    @classmethod
    async def run(cls, state: TravelPlanState) -> Dict[str, Any]:
        start_time = time.time()
        logger.info("Executing Transportation Agent...")

        user_reqs = state.get("user_requirements", {})
        dest = state.get("selected_destination", {})
        dest_name = dest.get("name", "Goa")
        origin = str(user_reqs.get("starting_location") or "New Delhi")
        try:
            num_travellers = max(1, int(float(user_reqs.get("num_travellers") or 2)))
        except (TypeError, ValueError):
            num_travellers = 2
        pref_transport = str(user_reqs.get("preferred_transport") or "Any").lower()
        try:
            budget = max(0, int(float(user_reqs.get("total_budget") if user_reqs.get("total_budget") not in (None, "") else 25000)))
        except (TypeError, ValueError):
            budget = 25000

        options: List[Dict[str, Any]] = []

        # 1. Primary: Generate authentic transit options connecting origin and destination dynamically via Groq
        if llm_service.is_active:
            try:
                dyn_options = await llm_service.generate_dynamic_transport_options(
                    origin=origin,
                    destination=dest_name,
                    num_travellers=num_travellers,
                    budget=budget,
                    pref_mode=pref_transport
                )
                if dyn_options and isinstance(dyn_options, list) and len(dyn_options) >= 2:
                    normalized_opts: List[Dict[str, Any]] = []
                    for idx, opt in enumerate(dyn_options):
                        if not isinstance(opt, dict):
                            continue
                        try:
                            est_cost = max(0, int(float(opt.get("estimated_cost_inr") or 3500)))
                        except (TypeError, ValueError):
                            est_cost = 3500
                        try:
                            conv_score = float(opt.get("convenience_score") or 8)
                        except (TypeError, ValueError):
                            conv_score = 8
                        normalized_opts.append({
                            **opt,
                            "id": str(opt.get("id") or f"trans_dyn_{idx + 1}"),
                            "mode": str(opt.get("mode") or "Train"),
                            "provider": str(opt.get("provider") or "Regional Express"),
                            "departure_point": str(opt.get("departure_point") or origin),
                            "arrival_point": str(opt.get("arrival_point") or dest_name),
                            "estimated_cost_inr": est_cost,
                            "convenience_score": conv_score,
                            "is_simulated": True
                        })
                    if len(normalized_opts) >= 2:
                        options = normalized_opts
            except Exception as e:
                logger.warning(f"Dynamic transport generation failed: {e}")

        # 2. Heuristic fallback options if Groq is offline
        if not options:
            # Special handling for hill stations without commercial airports (e.g. Mahabaleshwar)
            if "mahabaleshwar" in dest_name.lower():
                cab_cost = 3800 if num_travellers <= 4 else 4500  # 6-seater Ertiga/Innova
                options.append({
                    "id": "trans_cab_mb",
                    "mode": "Cab",
                    "provider": "Pune-Mahabaleshwar Outstation Chauffeur (Innova/Ertiga AC)",
                    "departure_point": f"Doorstep Pickup in {origin}",
                    "arrival_point": f"Hotel Doorstep in {dest_name}",
                    "departure_time": "06:30 AM",
                    "arrival_time": "09:30 AM",
                    "duration_hours": 3.0,
                    "estimated_cost_inr": cab_cost,
                    "convenience_score": 9,
                    "booking_url": "https://www.savaari.com/pune/outstation-cabs",
                    "rationale": f"Fastest & most scenic road transit (~120 km via NH48 & Pasarni Ghat). Perfect for group of {num_travellers} sharing vehicle cost (~₹{cab_cost//num_travellers}/person).",
                    "is_simulated": True
                })

                bus_cost_pax = 420
                options.append({
                    "id": "trans_bus_mb",
                    "mode": "Bus",
                    "provider": "MSRTC Shivshahi AC / Neeta Volvos",
                    "departure_point": f"{origin} Swargate / Pune Station",
                    "arrival_point": f"{dest_name} ST Bus Stand",
                    "departure_time": "07:00 AM",
                    "arrival_time": "10:30 AM",
                    "duration_hours": 3.5,
                    "estimated_cost_inr": bus_cost_pax * num_travellers,
                    "convenience_score": 8,
                    "booking_url": "https://www.redbus.in",
                    "rationale": f"Highly affordable AC bus transit directly from central Pune to Mahabaleshwar market at ₹{bus_cost_pax} per passenger.",
                    "is_simulated": True
                })

                options.append({
                    "id": "trans_selfdrive_mb",
                    "mode": "Self-Drive SUV",
                    "provider": "Zoomcar / Myles 7-Seater Scorpio/Ertiga",
                    "departure_point": f"{origin} City Hub",
                    "arrival_point": f"{dest_name} (Self-drive throughout trip)",
                    "departure_time": "06:00 AM",
                    "arrival_time": "09:00 AM",
                    "duration_hours": 3.0,
                    "estimated_cost_inr": 4800,
                    "convenience_score": 9,
                    "booking_url": "https://www.zoomcar.com",
                    "rationale": f"Total freedom for 5 friends to stop at Wai viewpoints, strawberry roadside stalls, and remote viewpoints.",
                    "is_simulated": True
                })
            else:
                flight_cost_per_pax = 4500 if "goa" in dest_name.lower() or "kerala" in dest_name.lower() else (5500 if "ladakh" in dest_name.lower() else 3500)
                options.append({
                    "id": "trans_flight_1",
                    "mode": "Flight",
                    "provider": "IndiGo / Air India Express",
                    "departure_point": f"{origin} International Airport",
                    "arrival_point": f"{dest_name} Airport",
                    "departure_time": "08:15 AM",
                    "arrival_time": "11:00 AM",
                    "duration_hours": 2.75,
                    "estimated_cost_inr": flight_cost_per_pax * num_travellers,
                    "convenience_score": 9,
                    "booking_url": f"https://www.makemytrip.com/flights/{origin.lower()}-{dest_name.lower()}-flights.html",
                    "rationale": f"Fastest travel mode (~2h 45m). Ideal for maximizing sightseeing days for {num_travellers} traveler(s).",
                    "is_simulated": True
                })

                train_cost_per_pax = 1800 if "manali" not in dest_name.lower() and "ladakh" not in dest_name.lower() else 1200
                options.append({
                    "id": "trans_train_1",
                    "mode": "Train",
                    "provider": "Vande Bharat Express / Rajdhani Express (AC 3-Tier)",
                    "departure_point": f"{origin} Central Railway Station",
                    "arrival_point": f"{dest_name} Railway Junction",
                    "departure_time": "06:00 AM",
                    "arrival_time": "02:30 PM",
                    "duration_hours": 8.5,
                    "estimated_cost_inr": train_cost_per_pax * num_travellers,
                    "convenience_score": 8,
                    "booking_url": "https://www.irctc.co.in",
                    "rationale": "High comfort with complimentary onboard catering and punctual transit at 40% of airfare cost.",
                    "is_simulated": True
                })

                cab_total_cost = 6500 if "manali" in dest_name.lower() or "jaipur" in dest_name.lower() else 11000
                options.append({
                    "id": "trans_cab_1",
                    "mode": "Cab",
                    "provider": "MakeMyTrip Outstation / Savaari Chauffeur",
                    "departure_point": f"Doorstep Pickup at {origin}",
                    "arrival_point": f"Hotel Doorstep at {dest_name}",
                    "departure_time": "06:30 AM",
                    "arrival_time": "01:30 PM",
                    "duration_hours": 7.0,
                    "estimated_cost_inr": cab_total_cost,
                    "convenience_score": 8,
                    "booking_url": "https://www.savaari.com",
                    "rationale": f"Flexible door-to-door comfort. Highly cost-effective for families and groups sharing vehicle expenses.",
                    "is_simulated": True
                })

                bus_cost_per_pax = 1100
                options.append({
                    "id": "trans_bus_1",
                    "mode": "Bus",
                    "provider": "Zingbus / Intrcity SmartBus (Multi-Axle Volvo)",
                    "departure_point": f"{origin} ISBT Terminal",
                    "arrival_point": f"{dest_name} Private Bus Stand",
                    "departure_time": "08:30 PM",
                    "arrival_time": "07:00 AM (+1 Day)",
                    "duration_hours": 10.5,
                    "estimated_cost_inr": bus_cost_per_pax * num_travellers,
                    "convenience_score": 7,
                    "booking_url": "https://www.redbus.in",
                    "rationale": "Overnight travel saves one night hotel accommodation while providing recliner/sleeper comfort.",
                    "is_simulated": True
                })

        selected_option = None
        decision_source = "Rule Engine"

        # 1. Try LLM decision-making if user did not restrict to strict transport mode
        if pref_transport in ["any", "", "all"]:
            llm_decision = await llm_service.decide_transport(user_reqs, dest_name, options)
            if llm_decision and llm_decision.get("selected_transport_id"):
                chosen_id = llm_decision["selected_transport_id"].lower()
                for opt in options:
                    if opt.get("id", "").lower() == chosen_id or chosen_id in opt.get("id", "").lower():
                        selected_option = dict(opt)
                        if llm_decision.get("decision_rationale"):
                            selected_option["rationale"] = llm_decision["decision_rationale"]
                        decision_source = "Groq Real-Time LLM"
                        break

        # 2. Match preferred transport if specified or fallback
        if not selected_option:
            for opt in options:
                if opt["mode"].lower() == pref_transport:
                    selected_option = opt
                    break

        if not selected_option:
            # Pick highest convenience that fits within 40% of budget
            affordable = [o for o in options if o["estimated_cost_inr"] <= (budget * 0.40)]
            if affordable:
                selected_option = max(affordable, key=lambda x: x["convenience_score"])
            else:
                selected_option = min(options, key=lambda x: x["estimated_cost_inr"])

        duration = round((time.time() - start_time) * 1000, 2)
        trace_item = {
            "agent": cls.name,
            "status": "Completed",
            "execution_time_ms": duration,
            "summary": f"Selected {selected_option['mode']} ({selected_option['provider']}) at ₹{selected_option['estimated_cost_inr']:,} via {decision_source}."
        }

        return {
            "transportation_options": options,
            "selected_transport": selected_option,
            "agent_trace": [trace_item]
        }
