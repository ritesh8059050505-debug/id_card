"""Backend tests for ID Card Maker API.

Covers:
- Stats endpoint
- Students CRUD + bulk CSV upload
- Templates CRUD + duplicate
"""
import io
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    # Read from frontend/.env as fallback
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
    s = requests.Session()
    return s


# --------- Stats ---------
class TestStats:
    def test_stats_shape(self, session):
        r = session.get(f"{API}/stats", timeout=20)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "students" in data
        assert "templates" in data
        assert isinstance(data["students"], int)
        assert isinstance(data["templates"], int)


# --------- Students CRUD ---------
class TestStudents:
    created_id = None

    def test_create_student(self, session):
        payload = {
            "name": "TEST_Alice",
            "roll_no": "TR-001",
            "class_name": "10A",
            "dob": "2010-01-15",
            "blood_group": "O+",
            "address": "123 Test St",
            "phone": "9999999999",
        }
        r = session.post(f"{API}/students", json=payload, timeout=20)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["name"] == "TEST_Alice"
        assert data["roll_no"] == "TR-001"
        assert "id" in data and isinstance(data["id"], str)
        TestStudents.created_id = data["id"]

    def test_list_includes_created(self, session):
        r = session.get(f"{API}/students", timeout=20)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        ids = [s["id"] for s in data]
        assert TestStudents.created_id in ids

    def test_get_student(self, session):
        sid = TestStudents.created_id
        r = session.get(f"{API}/students/{sid}", timeout=20)
        assert r.status_code == 200
        assert r.json()["name"] == "TEST_Alice"

    def test_update_student(self, session):
        sid = TestStudents.created_id
        payload = {
            "name": "TEST_Alice_Updated",
            "roll_no": "TR-001",
            "class_name": "10B",
            "dob": "2010-01-15",
            "blood_group": "O+",
            "address": "456 Test Ave",
            "phone": "8888888888",
        }
        r = session.put(f"{API}/students/{sid}", json=payload, timeout=20)
        assert r.status_code == 200, r.text
        assert r.json()["name"] == "TEST_Alice_Updated"
        # Verify persistence
        r2 = session.get(f"{API}/students/{sid}", timeout=20)
        assert r2.json()["class_name"] == "10B"
        assert r2.json()["phone"] == "8888888888"

    def test_delete_student(self, session):
        sid = TestStudents.created_id
        r = session.delete(f"{API}/students/{sid}", timeout=20)
        assert r.status_code == 200
        r2 = session.get(f"{API}/students/{sid}", timeout=20)
        assert r2.status_code == 404


# --------- Bulk CSV ---------
class TestBulkCSV:
    def test_bulk_csv_with_aliases(self, session):
        csv_content = (
            "name,roll,class,dob,blood,address,mobile\n"
            "TEST_Bob,TR-100,9A,2011-02-20,A+,Street 1,1112223333\n"
            "TEST_Cara,TR-101,9B,2011-03-21,B+,Street 2,4445556666\n"
        )
        files = {"file": ("students.csv", io.BytesIO(csv_content.encode()), "text/csv")}
        r = session.post(f"{API}/students/bulk", files=files, timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["ok"] is True
        assert data["inserted"] == 2

        # Verify rows exist in list and aliases were mapped
        list_r = session.get(f"{API}/students", timeout=20)
        names = {s["name"]: s for s in list_r.json()}
        assert "TEST_Bob" in names
        assert names["TEST_Bob"]["class_name"] == "9A"
        assert names["TEST_Bob"]["phone"] == "1112223333"
        assert names["TEST_Bob"]["roll_no"] == "TR-100"
        assert names["TEST_Bob"]["blood_group"] == "A+"

        # cleanup
        for s in list_r.json():
            if s["name"].startswith("TEST_"):
                session.delete(f"{API}/students/{s['id']}", timeout=20)

    def test_bulk_unsupported_format(self, session):
        files = {"file": ("notes.txt", io.BytesIO(b"hello"), "text/plain")}
        r = session.post(f"{API}/students/bulk", files=files, timeout=20)
        assert r.status_code == 400


# --------- Templates CRUD ---------
class TestTemplates:
    created_id = None
    dup_id = None

    def test_create_template(self, session):
        payload = {
            "name": "TEST_Template",
            "width": 506,
            "height": 318,
            "background_color": "#FFFFFF",
            "elements": [
                {
                    "id": "el1",
                    "type": "text",
                    "x": 10, "y": 10, "width": 100, "height": 30,
                    "rotation": 0,
                    "text": "Hello",
                    "field": "name",
                    "font_size": 14,
                }
            ],
        }
        r = session.post(f"{API}/templates", json=payload, timeout=20)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["name"] == "TEST_Template"
        assert len(data["elements"]) == 1
        TestTemplates.created_id = data["id"]

    def test_list_templates(self, session):
        r = session.get(f"{API}/templates", timeout=20)
        assert r.status_code == 200
        ids = [t["id"] for t in r.json()]
        assert TestTemplates.created_id in ids

    def test_get_template(self, session):
        r = session.get(f"{API}/templates/{TestTemplates.created_id}", timeout=20)
        assert r.status_code == 200
        assert r.json()["name"] == "TEST_Template"

    def test_update_template(self, session):
        payload = {
            "name": "TEST_Template_Updated",
            "elements": [
                {"id": "el1", "type": "text", "x": 0, "y": 0, "width": 50, "height": 20, "rotation": 0, "text": "X"}
            ],
        }
        r = session.put(f"{API}/templates/{TestTemplates.created_id}", json=payload, timeout=20)
        assert r.status_code == 200
        assert r.json()["name"] == "TEST_Template_Updated"
        r2 = session.get(f"{API}/templates/{TestTemplates.created_id}", timeout=20)
        assert r2.json()["name"] == "TEST_Template_Updated"
        assert len(r2.json()["elements"]) == 1

    def test_duplicate_template(self, session):
        r = session.post(f"{API}/templates/{TestTemplates.created_id}/duplicate", timeout=20)
        assert r.status_code == 200
        data = r.json()
        assert data["id"] != TestTemplates.created_id
        assert "(Copy)" in data["name"]
        TestTemplates.dup_id = data["id"]

    def test_delete_template(self, session):
        for tid in [TestTemplates.created_id, TestTemplates.dup_id]:
            if tid:
                r = session.delete(f"{API}/templates/{tid}", timeout=20)
                assert r.status_code == 200
                r2 = session.get(f"{API}/templates/{tid}", timeout=20)
                assert r2.status_code == 404

    def test_delete_nonexistent_template(self, session):
        r = session.delete(f"{API}/templates/nonexistent-id-xyz", timeout=20)
        assert r.status_code == 404
