import asyncio
import sys
import os
import json
import logging
import re
import time
import uuid
from typing import Dict, Any, Optional, List

import httpx

# Ensure project root is in sys.path regardless of execution entrypoint
_project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if _project_root not in sys.path:
    sys.path.insert(0, _project_root)

from backend.config import settings

logger = logging.getLogger("travelmate.llm")

GROQ_BASE_URL = "https://api.groq.com/openai/v1"
SUPPORTED_CHAT_MODELS_FALLBACK = [
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "qwen/qwen3.8-27b",
]
_NON_CHAT_MODEL_HINTS = ("whisper", "orpheus", "guard", "tts", "moderation", "embed")


def _sanitize_error_message(raw_err: str) -> str:
    """Strips any accidental Bearer/key-like tokens before logging or returning errors."""
    cleaned = re.sub(r"gsk_[A-Za-z0-9_\-]+", "gsk_***REDACTED***", str(raw_err or ""))
    cleaned = re.sub(r"Bearer\s+[A-Za-z0-9_\-\.]+", "Bearer ***REDACTED***", cleaned, flags=re.IGNORECASE)
    return cleaned[:220]


class LLMService:
    """
    Intelligent LLM decision-making and dynamic content engine for TRAVELMATE AI.
    Powered by Groq high-speed real-time inference with live /models validation,
    HTTP 401 fast-fail credential handling, bounded exponential backoff on 429/5xx,
    immediate model cascading, and strict JSON validation.
    """

    def __init__(self):
        self.groq_client = None
        self.last_retry_count: int = 0
        self.last_latency_ms: float = 0.0
        self.last_model_used: Optional[str] = None
        self.last_error: Optional[str] = None
        self.last_status: str = "UNCONFIGURED"
        self.total_requests: int = 0
        self.total_retries: int = 0
        self._available_models_cache: Optional[List[str]] = None
        self._models_cache_ts: float = 0.0
        self._init_clients()

    def _init_clients(self):
        # Primary & Exclusive Decision-Making Engine: Groq API with user-provided key
        if settings.has_groq_key:
            try:
                from openai import AsyncOpenAI
                self.groq_client = AsyncOpenAI(
                    api_key=settings.GROQ_API_KEY,
                    base_url=GROQ_BASE_URL,
                    max_retries=0,
                    timeout=15.0
                )
                self.last_status = "CONFIGURED"
                logger.info("Groq API client initialized with max_retries=0 for bounded backoff & model cascading.")
            except Exception as e:
                self.last_status = "UNAVAILABLE"
                self.last_error = f"Client init failed: {_sanitize_error_message(str(e))}"
                logger.error(self.last_error)

    @property
    def is_active(self) -> bool:
        return bool(self.groq_client) and bool(settings.has_groq_key)

    async def fetch_available_models(self, force: bool = False) -> Dict[str, Any]:
        """
        Queries Groq /openai/v1/models dynamically to verify reachability, credentials,
        and currently supported chat model IDs without ever exposing GROQ_API_KEY.
        """
        if not settings.has_groq_key:
            return {
                "reachable": False,
                "data_status": "UNAVAILABLE",
                "status_code": None,
                "error": "GROQ_API_KEY is not configured in backend .env.",
                "models": [],
            }

        now = time.monotonic()
        if not force and self._available_models_cache is not None and (now - self._models_cache_ts) < 300:
            return {
                "reachable": True,
                "data_status": "LIVE DATA",
                "status_code": 200,
                "error": None,
                "models": list(self._available_models_cache),
            }

        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.get(
                    f"{GROQ_BASE_URL}/models",
                    headers={"Authorization": f"Bearer {settings.GROQ_API_KEY}"},
                )
            if resp.status_code == 401:
                self.last_status = "UNAUTHORIZED"
                self.last_error = "Invalid Groq API credentials (HTTP 401)."
                logger.warning(self.last_error)
                return {
                    "reachable": False,
                    "data_status": "UNAVAILABLE",
                    "status_code": 401,
                    "error": self.last_error,
                    "models": [],
                }
            if resp.status_code >= 400:
                msg = f"Groq /models returned HTTP {resp.status_code}"
                self.last_error = msg
                logger.warning(msg)
                return {
                    "reachable": False,
                    "data_status": "UNAVAILABLE",
                    "status_code": resp.status_code,
                    "error": msg,
                    "models": [],
                }

            raw_items = resp.json().get("data", [])
            chat_models = sorted(
                m["id"]
                for m in raw_items
                if isinstance(m, dict)
                and m.get("id")
                and not any(h in str(m["id"]).lower() for h in _NON_CHAT_MODEL_HINTS)
            )
            self._available_models_cache = chat_models
            self._models_cache_ts = now
            self.last_status = "LIVE DATA"
            self.last_error = None
            return {
                "reachable": True,
                "data_status": "LIVE DATA",
                "status_code": 200,
                "error": None,
                "models": chat_models,
            }
        except Exception as e:
            msg = f"Groq /models network/timeout error: {_sanitize_error_message(str(e))}"
            self.last_error = msg
            logger.warning(msg)
            return {
                "reachable": False,
                "data_status": "UNAVAILABLE",
                "status_code": None,
                "error": msg,
                "models": [],
            }

    async def verify_connection(self) -> Dict[str, Any]:
        """Verifies Groq API key, live model list, configured model validity, and sample completion."""
        models_info = await self.fetch_available_models(force=True)
        configured = settings.GROQ_MODEL
        available = models_info.get("models", [])
        configured_supported = configured in available if available else False
        selected = configured if configured_supported else (available[0] if available else None)

        sample_ok = False
        if models_info.get("reachable") and selected:
            txt = await self.generate_text(
                "Reply with OK.",
                "Connection check",
                temperature=0.0,
                max_tokens=40,
            )
            sample_ok = bool(txt)

        return {
            "configured": settings.has_groq_key,
            "reachable": models_info.get("reachable", False),
            "sample_completion_ok": sample_ok,
            "configured_model": configured,
            "configured_model_supported": configured_supported,
            "active_model": self.last_model_used or selected,
            "available_chat_models": available,
            "data_status": "LIVE DATA" if sample_ok else "UNAVAILABLE",
            "error": models_info.get("error") or self.last_error,
        }

    def _build_model_order(self) -> List[str]:
        candidates = [
            settings.GROQ_MODEL or SUPPORTED_CHAT_MODELS_FALLBACK[0],
            *SUPPORTED_CHAT_MODELS_FALLBACK,
        ]
        if self._available_models_cache:
            # Prefer models known to exist in live catalog when cache is warm
            valid_cached = set(self._available_models_cache)
            ordered = [m for m in candidates if m in valid_cached] + [
                m for m in self._available_models_cache if m not in candidates
            ]
            if ordered:
                candidates = ordered

        seen = set()
        unique: List[str] = []
        for m in candidates:
            if m and m not in seen:
                seen.add(m)
                unique.append(m)
        return unique

    async def generate_text(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float = 0.7,
        max_tokens: int = 1200,
        json_mode: bool = False
    ) -> Optional[str]:
        """
        Generates freeform or structured text from Groq.
        Fast-fails on HTTP 401 invalid credentials; uses bounded exponential backoff
        on 429/5xx/timeouts; validates models against live catalog when available.
        """
        if not self.is_active:
            self.last_status = "UNAVAILABLE"
            self.last_error = "No Groq API key configured in settings."
            logger.warning(self.last_error)
            return None

        self.total_requests += 1
        retries_this_call = 0
        t_start = time.perf_counter()

        models_to_try = self._build_model_order()

        for model_name in models_to_try:
            for attempt in range(2):
                try:
                    kwargs: Dict[str, Any] = {
                        "model": model_name,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt}
                        ],
                        "temperature": temperature,
                        "max_tokens": max_tokens,
                    }
                    if json_mode:
                        kwargs["response_format"] = {"type": "json_object"}

                    response = await self.groq_client.chat.completions.create(**kwargs)
                    if response and response.choices and response.choices[0].message.content:
                        text = response.choices[0].message.content.strip()
                        if text:
                            self.last_retry_count = retries_this_call
                            self.last_latency_ms = round((time.perf_counter() - t_start) * 1000, 1)
                            self.last_model_used = model_name
                            self.last_status = "LIVE DATA"
                            self.last_error = None
                            return text
                    break
                except Exception as e:
                    err_str = _sanitize_error_message(str(e))
                    err_lower = err_str.lower()
                    err_type = type(e).__name__.lower()

                    # HTTP 401 Unauthorized / Invalid API Key: stop retrying immediately
                    if "401" in err_str or "invalid_api_key" in err_lower or "authentication" in err_type:
                        self.last_retry_count = retries_this_call
                        self.last_latency_ms = round((time.perf_counter() - t_start) * 1000, 1)
                        self.last_status = "UNAUTHORIZED"
                        self.last_error = "Invalid Groq API credentials (HTTP 401)."
                        logger.error(self.last_error)
                        return None

                    # If model rejects response_format json_object or fails strict JSON schema validation, retry once without it
                    if json_mode and (
                        "response_format" in err_lower
                        or "json_object" in err_lower
                        or "json_validate_failed" in err_lower
                        or "failed to generate json" in err_lower
                    ):
                        json_mode = False
                        retries_this_call += 1
                        self.total_retries += 1
                        continue

                    # 404 model unavailable or 400 unsupported model: cascade immediately without sleeping
                    if (
                        "404" in err_str
                        or "does not exist" in err_lower
                        or "model_not_found" in err_lower
                        or "400" in err_str
                        or "badrequest" in err_type
                    ):
                        retries_this_call += 1
                        self.total_retries += 1
                        logger.warning(f"Groq model '{model_name}' unavailable/rejected ({type(e).__name__}); cascading.")
                        break

                    # 429 rate-limit or transient timeout/5xx: bounded exponential backoff then cascade
                    if attempt == 0:
                        retries_this_call += 1
                        self.total_retries += 1
                        backoff_s = 0.25 if ("429" in err_str or "rate" in err_lower) else 0.35
                        logger.warning(f"Groq error on '{model_name}' ({type(e).__name__}); backing off {backoff_s}s.")
                        await asyncio.sleep(backoff_s)
                        continue

                    self.last_error = f"{type(e).__name__}: {err_str[:160]}"
                    logger.warning(f"Groq error on model '{model_name}': {self.last_error}. Cascading to backup model.")
                    break

        self.last_retry_count = retries_this_call
        self.last_latency_ms = round((time.perf_counter() - t_start) * 1000, 1)
        self.last_status = "UNAVAILABLE"
        if not self.last_error:
            self.last_error = "All configured Groq models exhausted or rate-limited."
        return None

    async def generate_json(
        self,
        system_prompt: str,
        user_prompt: str,
        max_tokens: int = 2000,
        temperature: float = 0.3,
    ) -> Optional[Dict[str, Any]]:
        """
        Generates and extracts clean JSON from LLM output.
        """
        augmented_sys = f"{system_prompt}\nIMPORTANT: Reply ONLY with valid JSON. Do not enclose in markdown backticks or commentary."
        raw_text = await self.generate_text(
            augmented_sys,
            user_prompt,
            temperature=temperature,
            max_tokens=max_tokens,
            json_mode=True
        )
        if not raw_text:
            return None

        try:
            clean = re.sub(r"```(json)?", "", raw_text).strip("` \n")
            start_idx = clean.find("{")
            end_idx = clean.rfind("}")
            if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
                clean = clean[start_idx : end_idx + 1]
            return json.loads(clean)
        except Exception as e:
            self.last_error = f"JSONParseError: {e}"
            logger.warning(f"Failed to parse JSON from LLM: {e} | Raw: {raw_text[:120]}")
            return None

    # ==========================================================================
    # 1. USER PREFERENCE AGENT (NLP Extraction)
    # ==========================================================================
    async def extract_preferences_from_nlp(self, raw_prompt: str) -> Dict[str, Any]:
        """Extracts structured travel requirements from natural language input using LLM."""
        sys_prompt = (
            "You are an expert travel assistant. Extract the following JSON object from the user's travel request:\n"
            "{\n"
            "  \"starting_location\": \"city name or New Delhi\",\n"
            "  \"preferred_destination\": \"destination name or null\",\n"
            "  \"start_date\": \"YYYY-MM-DD or 2026-12-01\",\n"
            "  \"end_date\": \"YYYY-MM-DD or 2026-12-05\",\n"
            "  \"total_budget\": number in INR,\n"
            "  \"num_travellers\": number,\n"
            "  \"travel_type\": \"Solo\" | \"Couple\" | \"Family\" | \"Friends\" | \"Group\",\n"
            "  \"preferred_transport\": \"Flight\" | \"Train\" | \"Cab\" | \"Bus\" | \"Any\",\n"
            "  \"interests\": [\"Nature\", \"Mountains\", \"Beaches\", \"Adventure\", \"Historical Places\", \"Food\", \"Shopping\", \"Culture\"],\n"
            "  \"accommodation_preference\": \"Budget\" | \"Mid-range\" | \"Luxury\",\n"
            "  \"additional_requirements\": \"string or null\"\n"
            "}\nReturn valid JSON only."
        )

        extracted_json = await self.generate_json(sys_prompt, raw_prompt)
        if extracted_json and isinstance(extracted_json, dict) and extracted_json.get("total_budget"):
            return extracted_json

        return self._heuristic_extract_preferences(raw_prompt)

    # ==========================================================================
    # 2. DYNAMIC DESTINATION PROFILE GENERATOR
    # ==========================================================================
    async def generate_destination_profile(
        self,
        destination_name: str,
        interests: Optional[List[str]] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Dynamically generates an authentic, complete destination entry for ANY place on Earth
        using Groq LLM, including coordinates, 6+ real attractions, and authentic hotels.
        """
        if not self.is_active or not destination_name:
            return None

        interests_str = ", ".join(interests) if interests else "Sightseeing, Culture, Nature, Food"
        sys_prompt = (
            "You are a global travel encyclopedia & geographic expert.\n"
            f"Generate a comprehensive, accurate, realistic travel profile for '{destination_name}'.\n"
            "Return JSON matching this exact structure:\n"
            "{\n"
            f"  \"id\": \"{re.sub(r'[^a-z0-9]', '_', destination_name.lower())}\",\n"
            f"  \"name\": \"{destination_name.title()}\",\n"
            "  \"state_or_country\": \"State/Province, Country\",\n"
            "  \"category\": \"Category name e.g. Coastal Heritage / Mountain / Cultural Capital\",\n"
            "  \"tagline\": \"Catchy 5-word tagline\",\n"
            "  \"image_url\": \"https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80\",\n"
            "  \"latitude\": float coordinate,\n"
            "  \"longitude\": float coordinate,\n"
            "  \"estimated_cost_inr\": estimated per-person cost in INR (number),\n"
            "  \"best_time_to_visit\": \"e.g. October to March\",\n"
            "  \"rating\": 4.8,\n"
            "  \"reviews_count\": 1240,\n"
            "  \"tags\": [\"Culture\", \"Nature\", \"Food\"],\n"
            "  \"description\": \"Rich 2-sentence geographic & cultural overview.\",\n"
            "  \"attractions\": [\n"
            "    {\n"
            "      \"id\": \"act_1\",\n"
            "      \"title\": \"Authentic landmark name\",\n"
            "      \"category\": \"Sightseeing / Heritage / Nature / Food\",\n"
            "      \"time_slot\": \"Morning\",\n"
            "      \"duration_hours\": 2.5,\n"
            "      \"estimated_cost_inr\": 300,\n"
            "      \"location_name\": \"Specific landmark/neighborhood\",\n"
            "      \"description\": \"Detailed description of what makes this authentic.\",\n"
            "      \"opening_hours\": \"09:00 AM - 06:00 PM\",\n"
            "      \"is_outdoor\": true,\n"
            "      \"rain_alternative\": \"Specific indoor alternative e.g. Local Museum/Art Gallery\"\n"
            "    }\n"
            "  ],\n"
            "  \"hotels\": [\n"
            "    {\n"
            "      \"id\": \"hotel_lux\",\n"
            "      \"name\": \"Real luxury hotel name in this destination\",\n"
            "      \"tier\": \"Luxury\",\n"
            "      \"rating\": 4.8,\n"
            "      \"price_per_night_inr\": 9500,\n"
            "      \"address\": \"Realistic street or area in destination\",\n"
            "      \"amenities\": [\"Pool\", \"Spa\", \"Dining\", \"Free Wi-Fi\"]\n"
            "    },\n"
            "    {\n"
            "      \"id\": \"hotel_mid\",\n"
            "      \"name\": \"Real mid-range hotel name in this destination\",\n"
            "      \"tier\": \"Mid-range\",\n"
            "      \"rating\": 4.5,\n"
            "      \"price_per_night_inr\": 3800,\n"
            "      \"address\": \"Central area in destination\",\n"
            "      \"amenities\": [\"Restaurant\", \"Room Service\", \"Free Breakfast\"]\n"
            "    },\n"
            "    {\n"
            "      \"id\": \"hotel_bud\",\n"
            "      \"name\": \"Real budget stay/hostel name in this destination\",\n"
            "      \"tier\": \"Budget\",\n"
            "      \"rating\": 4.2,\n"
            "      \"price_per_night_inr\": 1800,\n"
            "      \"address\": \"Station/Market area\",\n"
            "      \"amenities\": [\"Clean Dorm/Private Room\", \"Wi-Fi\", \"Cafe\"]\n"
            "    }\n"
            "  ]\n"
            "}\n"
            "Include at least 6 real attractions covering morning, afternoon, and evening."
        )

        user_prompt = f"Destination: {destination_name}\nTarget Interests: {interests_str}"
        profile = await self.generate_json(sys_prompt, user_prompt, max_tokens=2200)
        return profile

    # ==========================================================================
    # 3. DESTINATION DECISION AGENT
    # ==========================================================================
    async def decide_destination(
        self,
        user_reqs: Dict[str, Any],
        candidates: List[Dict[str, Any]]
    ) -> Optional[Dict[str, Any]]:
        """
        Dynamically analyzes traveler profile, budget, travel style, and interests
        to make an intelligent destination recommendation decision.
        """
        if not self.is_active or not candidates:
            return None

        candidates_summary = [
            {
                "id": c.get("id"),
                "name": c.get("name"),
                "state_or_country": c.get("state_or_country"),
                "category": c.get("category"),
                "tags": c.get("tags", []),
                "estimated_cost_inr": c.get("estimated_cost_inr"),
                "rating": c.get("rating")
            }
            for c in candidates[:7]
        ]

        sys_prompt = (
            "You are the Destination Decision Agent in TRAVELMATE AI.\n"
            "Analyze the traveler profile and select the SINGLE best destination from candidate options.\n"
            "Return JSON:\n"
            "{\n"
            "  \"selected_destination_id\": \"<id from candidates>\",\n"
            "  \"match_percentage\": <int between 86 and 99>,\n"
            "  \"rationale\": \"<specific 2-3 sentence personalized justification for this traveler group and budget>\"\n"
            "}"
        )

        user_content = json.dumps({
            "traveler_requirements": user_reqs,
            "candidate_destinations": candidates_summary
        }, indent=2)

        return await self.generate_json(sys_prompt, user_content)

    async def generate_destination_rationale(
        self,
        dest_obj: Dict[str, Any],
        user_reqs: Dict[str, Any]
    ) -> str:
        """Generates dynamic justification for explicitly chosen destinations."""
        sys_prompt = "You are a travel journalist. Write a concise 2-sentence rationale explaining why this destination is an exceptional fit for the traveler's specific interests and travel group. Return only prose."
        user_content = json.dumps({
            "destination": dest_obj.get("name"),
            "interests": user_reqs.get("interests", []),
            "travelers": user_reqs.get("num_travellers", 2),
            "travel_type": user_reqs.get("travel_type", "Leisure"),
            "budget": user_reqs.get("total_budget", 25000)
        })
        text = await self.generate_text(sys_prompt, user_content, temperature=0.7, max_tokens=150)
        return text or f"Selected {dest_obj.get('name')} tailored to your {', '.join(user_reqs.get('interests', []))} preferences."

    # ==========================================================================
    # 4. DYNAMIC TRANSIT ROUTING
    # ==========================================================================
    async def generate_dynamic_transport_options(
        self,
        origin: str,
        destination: str,
        num_travellers: int,
        budget: int,
        pref_mode: str = "Any"
    ) -> Optional[List[Dict[str, Any]]]:
        """
        Dynamically generates real-world transit options (real train names, real flight routes,
        real highway routes, Volvo buses) connecting origin and destination.
        """
        if not self.is_active:
            return None

        sys_prompt = (
            f"You are the Transportation Routing Engine in TRAVELMATE AI connecting '{origin}' to '{destination}'.\n"
            f"Generate 3 to 4 realistic transit options for {num_travellers} travelers with a total trip budget of ₹{budget:,}.\n"
            "Options should include realistic choices (e.g. Flight with real airline names, Vande Bharat/Express Train, Chauffeur Cab via actual Highway, or Volvo AC Bus).\n"
            "Return JSON:\n"
            "{\n"
            "  \"options\": [\n"
            "    {\n"
            "      \"id\": \"trans_1\",\n"
            "      \"mode\": \"Flight\" | \"Train\" | \"Cab\" | \"Bus\" | \"Self-Drive\",\n"
            "      \"provider\": \"Real airline/train/service name e.g. IndiGo / Vande Bharat Express / Savaari Outstation\",\n"
            "      \"departure_point\": \"Origin station/airport/hub\",\n"
            "      \"arrival_point\": \"Destination station/airport/hub\",\n"
            "      \"departure_time\": \"07:30 AM\",\n"
            "      \"arrival_time\": \"11:00 AM\",\n"
            "      \"duration_hours\": float duration,\n"
            "      \"estimated_cost_inr\": total cost for all travelers (number in INR),\n"
            "      \"convenience_score\": int 1-10,\n"
            "      \"booking_url\": \"https://www.makemytrip.com\",\n"
            "      \"rationale\": \"Realistic rationale explaining travel time, highway scenic vistas, or train punctuality.\"\n"
            "    }\n"
            "  ]\n"
            "}"
        )

        user_content = json.dumps({
            "origin": origin,
            "destination": destination,
            "num_travellers": num_travellers,
            "total_budget": budget,
            "preferred_mode": pref_mode
        })

        res = await self.generate_json(sys_prompt, user_content, max_tokens=1500)
        if res and isinstance(res, dict) and "options" in res and res["options"]:
            return res["options"]
        return None

    async def decide_transport(
        self,
        user_reqs: Dict[str, Any],
        dest_name: str,
        options: List[Dict[str, Any]]
    ) -> Optional[Dict[str, Any]]:
        """Intelligently decides which transport mode best balances time, cost, and party size."""
        if not self.is_active or not options:
            return None

        sys_prompt = (
            f"You are the Transportation Decision Agent for TRAVELMATE AI traveling to {dest_name}.\n"
            "Select the single best transit option for this group.\n"
            "Return JSON:\n"
            "{\n"
            "  \"selected_transport_id\": \"<id of the selected option>\",\n"
            "  \"decision_rationale\": \"<2-sentence reason why this option is best for this specific party size and budget>\"\n"
            "}"
        )

        user_content = json.dumps({
            "traveler_requirements": user_reqs,
            "options": [
                {
                    "id": o.get("id"),
                    "mode": o.get("mode"),
                    "provider": o.get("provider"),
                    "estimated_cost_inr": o.get("estimated_cost_inr"),
                    "duration_hours": o.get("duration_hours"),
                    "convenience_score": o.get("convenience_score")
                }
                for o in options
            ]
        }, indent=2)

        return await self.generate_json(sys_prompt, user_content)

    # ==========================================================================
    # 5. HOTEL DECISION AGENT
    # ==========================================================================
    async def decide_hotel(
        self,
        user_reqs: Dict[str, Any],
        dest_name: str,
        hotel_options: List[Dict[str, Any]]
    ) -> Optional[Dict[str, Any]]:
        """Intelligently selects the best hotel match based on amenities, guest ratings, and budget."""
        if not self.is_active or not hotel_options:
            return None

        sys_prompt = (
            f"You are the Hotel Decision Agent for {dest_name}.\n"
            "Select the most suitable hotel considering group dynamic, amenities, guest rating, and total stay cost.\n"
            "Return JSON:\n"
            "{\n"
            "  \"selected_hotel_id\": \"<id of chosen hotel>\",\n"
            "  \"decision_rationale\": \"<2-sentence reason explaining why this stay fits their specific travel type and budget>\"\n"
            "}"
        )

        user_content = json.dumps({
            "traveler_requirements": user_reqs,
            "hotel_candidates": [
                {
                    "id": h.get("id"),
                    "name": h.get("name"),
                    "tier": h.get("tier"),
                    "rating": h.get("rating"),
                    "price_per_night_inr": h.get("price_per_night_inr"),
                    "total_cost_inr": h.get("total_cost_inr"),
                    "amenities": h.get("amenities", [])[:4]
                }
                for h in hotel_options
            ]
        }, indent=2)

        return await self.generate_json(sys_prompt, user_content)

    # ==========================================================================
    # 6. BUDGET DECISION & OPTIMIZATION AGENT
    # ==========================================================================
    async def decide_budget_optimization(
        self,
        user_budget: int,
        total_estimated: int,
        breakdown: Dict[str, Any],
        num_travellers: int,
        num_days: int
    ) -> Optional[Dict[str, Any]]:
        """Dynamically analyzes spending distribution and produces tailored financial recommendations."""
        if not self.is_active:
            return None

        sys_prompt = (
            "You are the Budget Optimization Agent in TRAVELMATE AI.\n"
            "Analyze the travel expenses across transport, lodging, food, and activities.\n"
            "Provide tailored, actionable financial advice and cost-saving tips specifically referencing the numbers.\n"
            "Return JSON:\n"
            "{\n"
            "  \"financial_health\": \"Optimal\" | \"Tight\" | \"Deficit\",\n"
            "  \"key_observations\": \"<1-sentence overview of spending distribution>\",\n"
            "  \"optimization_suggestions\": [\"<actionable suggestion 1>\", \"<actionable suggestion 2>\", \"<actionable suggestion 3>\"]\n"
            "}"
        )

        user_content = json.dumps({
            "user_budget_inr": user_budget,
            "total_estimated_inr": total_estimated,
            "num_travellers": num_travellers,
            "num_days": num_days,
            "breakdown": breakdown
        }, indent=2)

        return await self.generate_json(sys_prompt, user_content)

    async def decide_optimizer_strategy(
        self,
        dest_name: str,
        user_budget: int,
        total_estimated: int,
        hotel_tier: str,
        transport_mode: str,
        adjustments: List[str]
    ) -> Optional[Dict[str, Any]]:
        """Generates comprehensive Explainable AI (XAI) rationale for all adjustments."""
        if not self.is_active:
            return None

        sys_prompt = (
            "You are the Chief Travel Plan Optimizer Agent in TRAVELMATE AI.\n"
            "Review the itinerary's budget balance and explain the optimization decisions made for the traveler.\n"
            "Return JSON:\n"
            "{\n"
            "  \"executive_summary\": \"<summary of the optimized plan and its budget compliance>\",\n"
            "  \"explainable_notes\": [\"<detailed note 1>\", \"<detailed note 2>\", \"<detailed note 3>\"]\n"
            "}"
        )

        user_content = json.dumps({
            "destination": dest_name,
            "user_budget_inr": user_budget,
            "total_estimated_inr": total_estimated,
            "hotel_tier": hotel_tier,
            "transport_mode": transport_mode,
            "system_adjustments": adjustments
        }, indent=2)

        return await self.generate_json(sys_prompt, user_content)

    # ==========================================================================
    # 7. SMART TRAVEL COMPANION DYNAMIC GENERATOR
    # ==========================================================================
    async def generate_dynamic_companion_reply(
        self,
        user_message: str,
        plan_context: Dict[str, Any],
        intent: str,
        items: Optional[List[Dict[str, Any]]] = None
    ) -> str:
        """
        Dynamically generates real conversational guidance grounded in active journey state
        and user question, completely avoiding static templates.
        """
        if not self.is_active:
            return f"Received: {user_message}. (Groq LLM is offline; please verify your GROQ_API_KEY)."

        sys_prompt = (
            "You are TRAVELMATE AI's Smart Travel Companion, an empathetic, highly knowledgeable travel expert.\n"
            "Task: Generate a conversational, personalized, direct response to the traveler's question.\n"
            "Guidelines:\n"
            "- Answer their specific question directly. If they asked about food, highlight specific dishes and venues.\n"
            "- If options/cards are provided, reference 1 or 2 by name with pricing and why they stand out.\n"
            "- Keep response concise (2 to 4 sentences). Use markdown bolding for key places and costs.\n"
            "- NEVER use generic canned phrases like 'Here are the top-rated restaurants...'. Be genuinely helpful."
        )

        items_sample = [
            {
                "title": i.get("title") or i.get("name"),
                "rating": i.get("rating"),
                "cost": i.get("cost_per_person") or i.get("price_per_night") or i.get("estimated_cost"),
                "specialties": i.get("specialties") or i.get("category")
            }
            for i in (items or [])[:4]
        ]

        user_content = json.dumps({
            "user_message": user_message,
            "intent": intent,
            "plan_context": plan_context,
            "relevant_options": items_sample
        }, indent=2)

        reply = await self.generate_text(sys_prompt, user_content, temperature=0.7, max_tokens=400)
        if reply:
            return reply

        return f"I have analyzed your request regarding **{plan_context.get('destination_name', 'your trip')}**. Check the curated options below!"

    # ==========================================================================
    # 8. DYNAMIC PLACES / RESTAURANTS / HOTELS GENERATOR
    # ==========================================================================
    async def generate_dynamic_food_recommendations(
        self,
        destination: str,
        query: str,
        is_veg: bool = False
    ) -> List[Dict[str, Any]]:
        """Dynamically generates authentic food stops in the target city using Groq."""
        if not self.is_active:
            return []

        sys_prompt = (
            f"You are a local culinary guide in '{destination}'.\n"
            f"Generate 3 to 4 real, famous, top-rated restaurants or cafes in '{destination}'.\n"
            "Return JSON:\n"
            "{\n"
            "  \"restaurants\": [\n"
            "    {\n"
            "      \"id\": \"fs_dyn_1\",\n"
            "      \"name\": \"Real restaurant name\",\n"
            "      \"category\": \"Fine Dining / Local Dhaba / Cafe / Seafood Shack\",\n"
            "      \"cuisine_type\": \"Local regional cuisine specialties\",\n"
            "      \"price_range_inr\": \"₹500 - ₹1,200 for two\",\n"
            "      \"average_cost_per_person_inr\": 450,\n"
            "      \"rating\": 4.7,\n"
            "      \"reviews_count\": 850,\n"
            "      \"location\": \"Neighborhood / Street in destination\",\n"
            "      \"distance\": \"0.8 km from center\",\n"
            "      \"opening_hours\": \"11:00 AM - 11:00 PM\",\n"
            "      \"specialties\": [\"Signature dish 1\", \"Signature dish 2\"],\n"
            "      \"is_veg_friendly\": true,\n"
            "      \"image_url\": \"https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80\"\n"
            "    }\n"
            "  ]\n"
            "}"
        )

        user_content = json.dumps({"destination": destination, "query": query, "is_veg": is_veg})
        res = await self.generate_json(sys_prompt, user_content, max_tokens=1500)
        if res and isinstance(res, dict) and "restaurants" in res and res["restaurants"]:
            return res["restaurants"]
        return []

    async def generate_dynamic_stays(
        self,
        destination: str,
        budget_max: Optional[int] = None,
        facility_type: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """Dynamically generates real living facilities in the target city using Groq."""
        if not self.is_active:
            return []

        sys_prompt = (
            f"You are a local hospitality directory in '{destination}'.\n"
            f"Generate 3 to 4 real hotels, resorts, or homestays in '{destination}'.\n"
            "Return JSON:\n"
            "{\n"
            "  \"stays\": [\n"
            "    {\n"
            "      \"id\": \"lf_dyn_1\",\n"
            "      \"name\": \"Real hotel/resort name in this city\",\n"
            "      \"facility_type\": \"Luxury Resort / Boutique Hotel / Homestay / Heritage Haveli\",\n"
            "      \"rating\": 4.6,\n"
            "      \"reviews_count\": 620,\n"
            "      \"price_per_night_inr\": 3800,\n"
            "      \"location\": \"Area name in destination\",\n"
            "      \"distance_from_center\": \"1.2 km from main landmark\",\n"
            "      \"amenities\": [\"Mountain View\", \"Free Breakfast\", \"Pool\"],\n"
            "      \"image_url\": \"https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80\"\n"
            "    }\n"
            "  ]\n"
            "}"
        )

        user_content = json.dumps({"destination": destination, "budget_max": budget_max, "facility_type": facility_type})
        res = await self.generate_json(sys_prompt, user_content, max_tokens=1500)
        if res and isinstance(res, dict) and "stays" in res and res["stays"]:
            return res["stays"]
        return []

    async def generate_dynamic_attractions(
        self,
        destination: str,
        query: str,
        day_number: Optional[int] = None,
        total_days: Optional[int] = None,
        exclude_places: Optional[List[str]] = None,
        interests: Optional[List[str]] = None,
        budget_per_activity_inr: Optional[int] = None,
        time_of_day: str = "All",
        count: int = 4,
        center_lat: Optional[float] = None,
        center_lon: Optional[float] = None,
        temperature: float = 0.65,
    ) -> List[Dict[str, Any]]:
        """
        Dynamically generates unique, variable sightseeing places in the target city using Groq.
        Supports day-specific context and exclusion lists so other days receive different places.
        """
        if not self.is_active:
            return []

        safe_count = max(1, min(12, int(count or 4)))
        excluded = [str(x).strip() for x in (exclude_places or []) if str(x).strip()]
        excluded_lower = {x.lower() for x in excluded}

        day_ctx = (
            f" specifically tailored for Day {day_number} of a {total_days or day_number}-day trip"
            if day_number
            else (f" spread across a {total_days}-day trip" if total_days else "")
        )
        coord_hint = (
            f" near coordinates ({center_lat:.4f}, {center_lon:.4f})"
            if center_lat is not None and center_lon is not None
            else ""
        )
        slot_hint = (
            f"Focus on '{time_of_day}' activities."
            if time_of_day and time_of_day.lower() != "all"
            else "Assign balanced time_slot values across Morning, Afternoon, and Evening."
        )
        exclusion_rule = (
            f"CRITICAL: Do NOT repeat or slightly rename any of these already-scheduled places: {json.dumps(excluded)}."
            if excluded
            else ""
        )

        sys_prompt = (
            f"You are an expert local tour planner for '{destination}'{coord_hint}.\n"
            f"Generate {safe_count} real, distinct, non-overlapping sightseeing attractions, viewpoints, cultural sites, or experiences in '{destination}'{day_ctx}.\n"
            f"{slot_hint}\n"
            f"{exclusion_rule}\n"
            "Ensure every place has realistic latitude and longitude within 25 km of the destination center.\n"
            "Return valid JSON:\n"
            "{\n"
            "  \"attractions\": [\n"
            "    {\n"
            "      \"id\": \"act_dyn_1\",\n"
            "      \"title\": \"Unique real landmark name\",\n"
            "      \"category\": \"Sightseeing | Nature | Historical | Adventure | Culture | Relaxation\",\n"
            "      \"time_slot\": \"Morning | Afternoon | Evening\",\n"
            "      \"rating\": 4.7,\n"
            "      \"duration_hours\": 2.0,\n"
            "      \"estimated_cost_inr\": 200,\n"
            "      \"location_name\": \"Neighborhood or area name\",\n"
            f"      \"latitude\": {center_lat if center_lat is not None else 15.3},\n"
            f"      \"longitude\": {center_lon if center_lon is not None else 74.1},\n"
            "      \"is_outdoor\": true,\n"
            "      \"rain_alternative\": \"Nearby indoor museum or cafe\",\n"
            "      \"description\": \"Specific description of what travelers experience here.\"\n"
            "    }\n"
            "  ]\n"
            "}"
        )

        user_payload: Dict[str, Any] = {
            "destination": destination,
            "query": query,
            "day_number": day_number,
            "total_days": total_days,
            "interests": interests or [],
            "budget_per_activity_inr": budget_per_activity_inr,
            "time_of_day": time_of_day,
            "requested_count": safe_count,
            "exclude_places": excluded,
        }
        res = await self.generate_json(
            sys_prompt,
            json.dumps(user_payload),
            max_tokens=2200,
            temperature=temperature,
        )
        if not res or not isinstance(res, dict) or not isinstance(res.get("attractions"), list):
            return []

        unique_out: List[Dict[str, Any]] = []
        seen = set(excluded_lower)
        for idx, item in enumerate(res["attractions"]):
            if not isinstance(item, dict):
                continue
            title = str(item.get("title") or item.get("name") or "").strip()
            if not title or title.lower() in seen:
                continue
            seen.add(title.lower())
            unique_out.append({
                "id": str(item.get("id") or f"act_dyn_{day_number or 0}_{idx + 1}"),
                "title": title,
                "category": str(item.get("category") or "Sightseeing"),
                "time_slot": str(item.get("time_slot") or "Afternoon"),
                "rating": item.get("rating") or 4.5,
                "duration_hours": float(item.get("duration_hours") or 2.0),
                "estimated_cost_inr": int(float(item.get("estimated_cost_inr") or 150)),
                "location_name": str(item.get("location_name") or destination),
                "latitude": item.get("latitude"),
                "longitude": item.get("longitude"),
                "is_outdoor": bool(item.get("is_outdoor", True)),
                "rain_alternative": str(item.get("rain_alternative") or f"Indoor Cafe / Cultural Stop in {destination}"),
                "description": str(item.get("description") or f"Explore {title} in {destination}."),
                "day_number": day_number,
                "data_source": f"Groq LLM ({self.last_model_used or 'LLM'})",
                "data_status": "ESTIMATED DATA",
            })
        return unique_out

    async def generate_dynamic_variable_output(
        self,
        task: str,
        variables: Dict[str, Any],
        output_fields: Optional[List[str]] = None,
        temperature: float = 0.65,
        max_tokens: int = 1800,
    ) -> Optional[Dict[str, Any]]:
        """
        Generic Groq dynamic JSON generator driven by arbitrary caller variables.
        Useful for custom prompts, day-by-day variations, and variable parameter experiments.
        """
        if not self.is_active:
            return None

        fields_hint = (
            f"Include structured JSON keys matching: {json.dumps(output_fields)}."
            if output_fields
            else "Return a clean, descriptive JSON object tailored to the variables."
        )
        sys_prompt = (
            "You are TRAVELMATE AI's dynamic travel generation engine.\n"
            f"Task: {task}\n"
            "Strictly tailor every value to the caller's supplied variables so different inputs yield genuinely different outputs.\n"
            f"{fields_hint}"
        )
        user_prompt = json.dumps({"task": task, "variables": variables})
        return await self.generate_json(
            sys_prompt,
            user_prompt,
            max_tokens=max_tokens,
            temperature=temperature,
        )

    # ==========================================================================
    # HEURISTIC FALLBACK PARSER
    # ==========================================================================
    def _heuristic_extract_preferences(self, raw_prompt: str) -> Dict[str, Any]:
        text = raw_prompt.lower()
        extracted: Dict[str, Any] = {
            "starting_location": "New Delhi",
            "preferred_destination": None,
            "total_budget": 25000,
            "num_travellers": 2,
            "travel_type": "Couple",
            "preferred_transport": "Any",
            "interests": [],
            "accommodation_preference": "Mid-range",
            "additional_requirements": raw_prompt
        }

        # Check for destination mentions across major destinations
        dest_keywords = [
            "mahabaleshwar", "goa", "manali", "jaipur", "kerala", "ladakh", "dubai",
            "shimla", "rishikesh", "andaman", "kashmir", "ooty", "coorg", "munnar",
            "agra", "udaipur", "varanasi", "paris", "tokyo", "singapore", "london"
        ]
        for dest in dest_keywords:
            if dest in text:
                extracted["preferred_destination"] = dest.title()
                break

        from_match = re.search(r"from\s+([a-zA-Z\s]+?)(?:\s+to|\s+under|\s+with|\s+for|\.|$)", text)
        if from_match:
            extracted["starting_location"] = from_match.group(1).strip().title()

        if not extracted["preferred_destination"]:
            to_match = re.search(r"to\s+([a-zA-Z\s]+?)(?:\s+for|\s+under|\s+with|\s+in|\.|$)", text)
            if to_match:
                extracted["preferred_destination"] = to_match.group(1).strip().title()

        duration_match = re.search(r"(\d+)[\s-]*(?:day|days|night|nights)", text)
        if duration_match:
            days_count = int(duration_match.group(1))
            extracted["start_date"] = "2026-12-01"
            extracted["end_date"] = f"2026-12-{1 + days_count:02d}"

        budget_match = re.search(r"(?:budget|under|around|rs\.?|inr|₹)\s*(?:is|of|about)?\s*[:=]?\s*([0-9,]+)", text)
        if budget_match:
            clean_b = budget_match.group(1).replace(",", "").strip()
            if clean_b.isdigit() and len(clean_b) >= 4:
                extracted["total_budget"] = int(clean_b)

        traveller_match = re.search(r"(\d+)\s*(?:people|persons|travellers|travelers|friends|adults)", text)
        if traveller_match:
            extracted["num_travellers"] = int(traveller_match.group(1))

        if "solo" in text or "alone" in text:
            extracted["travel_type"] = "Solo"
            extracted["num_travellers"] = 1
        elif "family" in text or "kids" in text or "parents" in text:
            extracted["travel_type"] = "Family"
        elif "friend" in text or "buddies" in text:
            extracted["travel_type"] = "Friends"
        elif "honeymoon" in text or "couple" in text or "partner" in text:
            extracted["travel_type"] = "Couple"

        interests = []
        interest_keywords = {
            "Waterfalls": ["waterfall", "falls", "cascade", "stream"],
            "Mountains": ["mountain", "hill", "snow", "valley", "himalaya", "ghat"],
            "Adventure": ["trek", "adventure", "water sports", "hiking", "paragliding", "rafting", "boating"],
            "Photography": ["photo", "photography", "camera", "pictures", "viewpoint", "view point", "panoramas", "scenic"],
            "Beaches": ["beach", "sea", "ocean", "coastal", "coast"],
            "Historical Places": ["fort", "palace", "history", "heritage", "monument", "temple", "pratapgad", "taj mahal"],
            "Culture": ["culture", "traditional", "art", "dance", "spiritual"],
            "Food": ["food", "culinary", "cuisine", "taste", "dining", "seafood", "street food", "strawberry", "mapro", "thali"],
            "Shopping": ["shopping", "bazaar", "market", "handicraft"],
            "Nature": ["nature", "forest", "wildlife", "greenery", "waterfall", "scenic"]
        }
        for category, kws in interest_keywords.items():
            if any(k in text for k in kws):
                interests.append(category)

        if not interests:
            interests = ["Nature", "Food", "Culture"]
        extracted["interests"] = interests

        if "flight" in text or "fly" in text:
            extracted["preferred_transport"] = "Flight"
        elif "train" in text or "railway" in text:
            extracted["preferred_transport"] = "Train"
        elif "cab" in text or "car" in text or "drive" in text:
            extracted["preferred_transport"] = "Cab"

        if "luxury" in text or "5 star" in text or "resort" in text:
            extracted["accommodation_preference"] = "Luxury"
        elif "budget" in text or "hostel" in text or "cheap" in text:
            extracted["accommodation_preference"] = "Budget"

        return extracted

llm_service = LLMService()
