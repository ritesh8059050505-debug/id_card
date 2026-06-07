"""Backend tests for back-side, custom-size and background-image template fields."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    try:
        with open("/app/frontend/.env") as f:
            for line in f:
                if line.startswith("REACT_APP_BACKEND_URL="):
                    BASE_URL = line.split("=", 1)[1].strip().rstrip("/")
                    break
    except Exception:
        pass
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def session():
    return requests.Session()


@pytest.fixture(scope="module")
def created_ids():
    return []


class TestBackSideFields:
    def test_create_with_back_fields(self, session, created_ids):
        payload = {
            "name": "TEST_BackSide",
            "width": 400,
            "height": 400,
            "background_color": "#EEEEEE",
            "background_image": "data:image/png;base64,iVBORw0KGgo=",
            "elements": [
                {"id": "f1", "type": "text", "x": 5, "y": 5, "width": 80, "height": 20,
                 "rotation": 0, "text": "FRONT", "field": ""}
            ],
            "back_enabled": True,
            "back_background_color": "#222222",
            "back_background_image": "data:image/png;base64,AAAA",
            "back_elements": [
                {"id": "b1", "type": "text", "x": 1, "y": 1, "width": 60, "height": 18,
                 "rotation": 0, "text": "BACK", "field": ""}
            ],
        }
        r = session.post(f"{API}/templates", json=payload, timeout=20)
        assert r.status_code == 200, r.text
        d = r.json()
        created_ids.append(d["id"])
        # Persistence assertions
        assert d["width"] == 400
        assert d["height"] == 400
        assert d["back_enabled"] is True
        assert d["back_background_color"] == "#222222"
        assert d["back_background_image"] == "data:image/png;base64,AAAA"
        assert len(d["back_elements"]) == 1
        assert d["back_elements"][0]["text"] == "BACK"
        assert d["background_image"] == "data:image/png;base64,iVBORw0KGgo="

    def test_get_returns_all_back_fields(self, session, created_ids):
        tid = created_ids[-1]
        r = session.get(f"{API}/templates/{tid}", timeout=20)
        assert r.status_code == 200
        d = r.json()
        for k in ("back_enabled", "back_background_color", "back_background_image",
                  "back_elements", "background_image", "width", "height"):
            assert k in d, f"missing field {k}"
        assert d["back_enabled"] is True
        assert len(d["back_elements"]) == 1

    def test_update_back_only_keeps_front(self, session, created_ids):
        tid = created_ids[-1]
        # Update only back-side fields
        r = session.put(f"{API}/templates/{tid}", json={
            "back_background_color": "#FF00FF",
            "back_elements": [
                {"id": "b2", "type": "text", "x": 2, "y": 2, "width": 50, "height": 18,
                 "rotation": 0, "text": "BACK2", "field": ""}
            ],
        }, timeout=20)
        assert r.status_code == 200
        d = r.json()
        # Front should be intact
        assert len(d["elements"]) == 1
        assert d["elements"][0]["text"] == "FRONT"
        assert d["background_color"] == "#EEEEEE"
        # Back updated
        assert d["back_background_color"] == "#FF00FF"
        assert d["back_elements"][0]["text"] == "BACK2"
        # back_enabled untouched
        assert d["back_enabled"] is True

    def test_update_front_only_keeps_back(self, session, created_ids):
        tid = created_ids[-1]
        r = session.put(f"{API}/templates/{tid}", json={
            "elements": [
                {"id": "f2", "type": "text", "x": 9, "y": 9, "width": 70, "height": 20,
                 "rotation": 0, "text": "FRONT2", "field": ""}
            ],
            "width": 506,
            "height": 318,
        }, timeout=20)
        assert r.status_code == 200
        d = r.json()
        assert d["elements"][0]["text"] == "FRONT2"
        assert d["width"] == 506
        # Back preserved
        assert d["back_enabled"] is True
        assert d["back_elements"][0]["text"] == "BACK2"
        assert d["back_background_color"] == "#FF00FF"

    def test_legacy_template_defaults(self, session, created_ids):
        # Create using minimal payload, omitting all back_* fields
        r = session.post(f"{API}/templates", json={"name": "TEST_Legacy"}, timeout=20)
        assert r.status_code == 200
        d = r.json()
        created_ids.append(d["id"])
        assert d["back_enabled"] is False
        assert d["back_elements"] == []
        assert d["back_background_color"] == "#FFFFFF"
        assert d["back_background_image"] == ""
        assert d["width"] == 506
        assert d["height"] == 318

        # GET should still return defaults
        r2 = session.get(f"{API}/templates/{d['id']}", timeout=20)
        d2 = r2.json()
        assert d2["back_enabled"] is False
        assert d2["back_elements"] == []

    def test_toggle_back_enabled_and_disable(self, session, created_ids):
        tid = created_ids[-1]  # the legacy template
        r = session.put(f"{API}/templates/{tid}", json={"back_enabled": True}, timeout=20)
        assert r.status_code == 200
        assert r.json()["back_enabled"] is True
        r = session.put(f"{API}/templates/{tid}", json={"back_enabled": False}, timeout=20)
        assert r.status_code == 200
        assert r.json()["back_enabled"] is False

    def test_cleanup(self, session, created_ids):
        for tid in created_ids:
            session.delete(f"{API}/templates/{tid}", timeout=20)
