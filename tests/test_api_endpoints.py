import pytest
import httpx
from unittest.mock import AsyncMock, patch

from backend.main import app


@pytest.mark.asyncio
async def test_health_endpoint():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        r = await client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "healthy"
    assert len(body["agents_available"]) == 8


@pytest.mark.asyncio
async def test_destinations_and_digital_twin_and_safety():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        r1 = await client.get("/api/destinations?interests=Beaches,Food&budget=35000")
        assert r1.status_code == 200
        assert len(r1.json()["data"]) >= 1

        r2 = await client.get("/api/digital-twin/goa?weather=Rain")
        assert r2.status_code == 200
        assert r2.json()["data"]["weather_preset"] == "rainy"

        r3 = await client.get("/api/safety/Jaipur")
        assert r3.status_code == 200
        assert r3.json()["data"]["destination_name"] == "Jaipur"

        r4 = await client.get("/api/smart-tourism/Goa?travellers=2")
        assert r4.status_code == 200
        assert "risk" in r4.json()["data"]

        r5 = await client.get("/api/surprise-me")
        assert r5.status_code == 200
        assert r5.json()["data"]["mystery_revealed"] is True


@pytest.mark.asyncio
async def test_saved_trips_auth_crud_and_ownership(isolated_repo, tmp_path, sample_plan):
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        # 1. Unauthenticated requests must fail with 401
        r_unauth = await client.get("/api/saved-trips")
        assert r_unauth.status_code == 401

        # 2. Register User A & verify password is not stored in plaintext
        r_reg_a = await client.post("/api/auth/register", json={
            "name": "Alice Traveler",
            "email": "alice@example.com",
            "password": "StrongPassword123",
        })
        assert r_reg_a.status_code == 201
        token_a = r_reg_a.json()["data"]["token"]
        headers_a = {"Authorization": f"Bearer {token_a}"}

        users_raw = (tmp_path / "test_users.json").read_text(encoding="utf-8")
        assert "StrongPassword123" not in users_raw
        assert "pbkdf2_sha256$" in users_raw

        # 3. Profile check (/api/auth/me) & CRUD as User A
        r_me = await client.get("/api/auth/me", headers=headers_a)
        assert r_me.status_code == 200
        assert r_me.json()["data"]["user"]["email"] == "alice@example.com"

        r_post = await client.post("/api/saved-trips", json=sample_plan, headers=headers_a)
        assert r_post.status_code == 200
        trip_id = r_post.json()["data"]["id"]

        r_get = await client.get(f"/api/saved-trips/{trip_id}", headers=headers_a)
        assert r_get.status_code == 200

        # 4. Register User B -> must receive 403 accessing/deleting User A's trip & empty list
        r_reg_b = await client.post("/api/auth/register", json={
            "name": "Bob Explorer",
            "email": "bob@example.com",
            "password": "AnotherPassword456",
        })
        assert r_reg_b.status_code == 201
        headers_b = {"Authorization": f"Bearer {r_reg_b.json()['data']['token']}"}

        assert (await client.get("/api/saved-trips", headers=headers_b)).json()["data"] == []
        assert (await client.get(f"/api/saved-trips/{trip_id}", headers=headers_b)).status_code == 403
        assert (await client.delete(f"/api/saved-trips/{trip_id}", headers=headers_b)).status_code == 403

        # 5. User A duplicate, delete, and 404 checks
        r_dup = await client.post(f"/api/saved-trips/{trip_id}/duplicate", headers=headers_a)
        assert r_dup.status_code == 200

        r_del = await client.delete(f"/api/saved-trips/{trip_id}", headers=headers_a)
        assert r_del.status_code == 200

        r_404 = await client.get("/api/saved-trips/nonexistent_id", headers=headers_a)
        assert r_404.status_code == 404

        r_del_404 = await client.delete("/api/saved-trips/nonexistent_id", headers=headers_a)
        assert r_del_404.status_code == 404

        # 6. Logout revokes token
        r_logout = await client.post("/api/auth/logout", headers=headers_a)
        assert r_logout.status_code == 200
        assert (await client.get("/api/auth/me", headers=headers_a)).status_code == 401


@pytest.mark.asyncio
async def test_auth_validation_and_login_failures(isolated_repo):
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        assert (await client.post("/api/auth/register", json={"name": "A", "email": "bad", "password": "123"})).status_code == 400
        await client.post("/api/auth/register", json={"name": "Test User", "email": "dup@example.com", "password": "password123"})
        # Duplicate email -> 409
        assert (await client.post("/api/auth/register", json={"name": "Test User", "email": "dup@example.com", "password": "password123"})).status_code == 409
        # Wrong password -> 401
        assert (await client.post("/api/auth/login", json={"email": "dup@example.com", "password": "wrongpassword"})).status_code == 401
        # Valid login -> 200
        r_ok = await client.post("/api/auth/login", json={"email": "dup@example.com", "password": "password123"})
        assert r_ok.status_code == 200
        assert "token" in r_ok.json()["data"]


@pytest.mark.asyncio
async def test_journey_studio_endpoints(sample_plan):
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        r1 = await client.get("/api/journey/facilities?destination=Goa")
        assert r1.status_code == 200
        assert len(r1.json()["data"]["living_facilities"]) >= 1

        r2 = await client.post("/api/journey/calculate-route", json={
            "start_location": "Mumbai",
            "destination": "Goa",
            "intermediate_stops": ["Pune", "Kolhapur"],
            "travel_mode": "car",
        })
        assert r2.status_code == 200
        assert r2.json()["data"]["total_distance_km"] > 0

        r3 = await client.post("/api/journey/optimize", json={
            "start_location": "Mumbai",
            "destination": "Goa",
            "intermediate_stops": ["Kolhapur", "Pune"],
            "travel_mode": "car",
        })
        assert r3.status_code == 200
        assert r3.json()["data"]["requires_user_approval"] is True

        r4 = await client.post("/api/journey/save", json={"title": "Test Route", "stops": ["Pune"]})
        assert r4.status_code == 200
        token = r4.json()["share_token"]

        r5 = await client.get(f"/api/journey/get/{token}")
        assert r5.status_code == 200

        r6 = await client.get("/api/journey/get/INVALID_TOKEN_999")
        assert r6.status_code == 404

        # Custom journey with known destination
        r7 = await client.post("/api/journey/create-custom", json={
            "destination_name": "Goa",
            "starting_location": "Mumbai",
            "start_date": "2026-12-10",
            "end_date": "2026-12-12",
            "num_travellers": 2,
            "total_budget": 25000,
        })
        assert r7.status_code == 200


@pytest.mark.asyncio
async def test_replanning_lifecycle_and_validation_errors(sample_plan):
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        # Missing current_plan -> 400
        r_bad = await client.post("/api/replan", json={"modification_type": "budget"})
        assert r_bad.status_code == 400

        r_bad_sim = await client.post("/api/replanning/simulate-event", json={"event_type": "weather"})
        assert r_bad_sim.status_code == 400

        r_sim = await client.post("/api/replanning/simulate-event", json={
            "event_type": "weather",
            "current_plan": sample_plan,
        })
        assert r_sim.status_code == 200
        prop_id = r_sim.json()["proposal"]["proposal_id"]

        r_app = await client.post("/api/replanning/approve", json={
            "proposal_id": prop_id,
            "current_plan": sample_plan,
        })
        assert r_app.status_code == 200
        version_id = r_app.json()["version_id"]

        r_hist = await client.get("/api/replanning/history")
        assert r_hist.status_code == 200
        assert len(r_hist.json()["data"]) >= 1

        r_rest = await client.post(f"/api/replanning/restore/{version_id}")
        assert r_rest.status_code == 200

        r_rest_404 = await client.post("/api/replanning/restore/BAD_VERSION")
        assert r_rest_404.status_code == 404

        r_whatif = await client.post("/api/replanning/what-if", json={
            "scenario": {"what_if_type": "add_day"},
            "current_plan": sample_plan,
        })
        assert r_whatif.status_code == 200
        assert r_whatif.json()["data"]["is_simulation"] is True


@pytest.mark.asyncio
async def test_companion_and_assistant_endpoints(sample_plan):
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        # Empty message -> 400
        r_empty = await client.post("/api/companion/chat", json={"message": "   "})
        assert r_empty.status_code == 400

        r_ctx = await client.get("/api/companion/context")
        assert r_ctx.status_code == 200

        with patch("backend.services.companion_service.llm_service.generate_dynamic_companion_reply", AsyncMock(return_value="Try Britto's in Goa.")):
            r_chat = await client.post("/api/companion/chat", json={
                "message": "Find vegetarian restaurants near my hotel",
                "current_plan": sample_plan,
            })
        assert r_chat.status_code == 200
        assert r_chat.json()["plan_context"]["destination_name"] == "Goa"

        # Assistant missing message -> 400
        r_ass_empty = await client.post("/api/assistant/chat", json={"message": ""})
        assert r_ass_empty.status_code == 400
