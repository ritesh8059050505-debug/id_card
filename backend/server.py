from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import io
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Any, Dict
import uuid
from datetime import datetime, timezone
import pandas as pd

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")


# ---------- Models ----------
class Student(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str = ""
    roll_no: str = ""
    class_name: str = ""
    dob: str = ""
    blood_group: str = ""
    address: str = ""
    phone: str = ""
    photo: str = ""  # base64 data URL
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class StudentCreate(BaseModel):
    name: str = ""
    roll_no: str = ""
    class_name: str = ""
    dob: str = ""
    blood_group: str = ""
    address: str = ""
    phone: str = ""
    photo: str = ""


class TemplateElement(BaseModel):
    id: str
    type: str  # 'text' | 'photo' | 'logo'
    x: float
    y: float
    width: float
    height: float
    rotation: float = 0
    # text-specific
    text: Optional[str] = ""
    field: Optional[str] = ""  # binds to Student field like 'name', 'roll_no'
    font_size: Optional[int] = 14
    font_weight: Optional[str] = "normal"
    color: Optional[str] = "#09090B"
    align: Optional[str] = "left"
    font_family: Optional[str] = "Manrope"
    # image-specific
    image_url: Optional[str] = ""  # base64 data URL for logo
    border_radius: Optional[int] = 0


class Template(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str = "Untitled Template"
    width: int = 506
    height: int = 318
    background_color: str = "#FFFFFF"
    background_image: str = ""
    elements: List[Dict[str, Any]] = []
    back_enabled: bool = False
    back_background_color: str = "#FFFFFF"
    back_background_image: str = ""
    back_elements: List[Dict[str, Any]] = []
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class TemplateCreate(BaseModel):
    name: str = "Untitled Template"
    width: int = 506
    height: int = 318
    background_color: str = "#FFFFFF"
    background_image: str = ""
    elements: List[Dict[str, Any]] = []
    back_enabled: bool = False
    back_background_color: str = "#FFFFFF"
    back_background_image: str = ""
    back_elements: List[Dict[str, Any]] = []


class TemplateUpdate(BaseModel):
    name: Optional[str] = None
    width: Optional[int] = None
    height: Optional[int] = None
    background_color: Optional[str] = None
    background_image: Optional[str] = None
    elements: Optional[List[Dict[str, Any]]] = None
    back_enabled: Optional[bool] = None
    back_background_color: Optional[str] = None
    back_background_image: Optional[str] = None
    back_elements: Optional[List[Dict[str, Any]]] = None


# ---------- Helpers ----------
def clean_doc(doc: dict) -> dict:
    if doc and "_id" in doc:
        doc.pop("_id")
    return doc


# ---------- Routes ----------
@api_router.get("/")
async def root():
    return {"message": "ID Card Maker API"}


@api_router.get("/stats")
async def get_stats():
    students_count = await db.students.count_documents({})
    templates_count = await db.templates.count_documents({})
    return {
        "students": students_count,
        "templates": templates_count,
    }


# Students
@api_router.get("/students", response_model=List[Student])
async def list_students():
    docs = await db.students.find({}, {"_id": 0}).sort("created_at", -1).to_list(5000)
    return docs


@api_router.post("/students", response_model=Student)
async def create_student(payload: StudentCreate):
    student = Student(**payload.model_dump())
    await db.students.insert_one(student.model_dump())
    return student


@api_router.get("/students/{student_id}", response_model=Student)
async def get_student(student_id: str):
    doc = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Student not found")
    return doc


@api_router.put("/students/{student_id}", response_model=Student)
async def update_student(student_id: str, payload: StudentCreate):
    update = payload.model_dump()
    res = await db.students.update_one({"id": student_id}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(404, "Student not found")
    doc = await db.students.find_one({"id": student_id}, {"_id": 0})
    return doc


@api_router.delete("/students/{student_id}")
async def delete_student(student_id: str):
    res = await db.students.delete_one({"id": student_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Student not found")
    return {"ok": True}


@api_router.delete("/students")
async def delete_all_students():
    res = await db.students.delete_many({})
    return {"ok": True, "deleted": res.deleted_count}


@api_router.post("/students/bulk")
async def bulk_upload_students(file: UploadFile = File(...)):
    """Accept CSV or Excel. Expected columns: name, roll_no, class_name (or class), dob, blood_group, address, phone."""
    filename = (file.filename or "").lower()
    content = await file.read()
    try:
        if filename.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(content))
        elif filename.endswith(".xlsx") or filename.endswith(".xls"):
            df = pd.read_excel(io.BytesIO(content))
        else:
            raise HTTPException(400, "Unsupported file format. Upload CSV or Excel.")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(400, f"Failed to parse file: {e}")

    # Normalize columns
    df.columns = [str(c).strip().lower().replace(" ", "_") for c in df.columns]
    rename_map = {
        "class": "class_name",
        "classname": "class_name",
        "rollno": "roll_no",
        "roll": "roll_no",
        "rollnumber": "roll_no",
        "bloodgroup": "blood_group",
        "blood": "blood_group",
        "date_of_birth": "dob",
        "dateofbirth": "dob",
        "mobile": "phone",
        "phone_no": "phone",
        "contact": "phone",
        "full_name": "name",
        "student_name": "name",
    }
    df = df.rename(columns=rename_map)

    allowed = ["name", "roll_no", "class_name", "dob", "blood_group", "address", "phone"]
    rows = []
    for _, row in df.iterrows():
        item = {k: ("" if pd.isna(row.get(k, "")) else str(row.get(k, "")).strip()) for k in allowed}
        if not any(item.values()):
            continue
        s = Student(**item)
        rows.append(s.model_dump())

    if rows:
        await db.students.insert_many(rows)
    return {"ok": True, "inserted": len(rows)}


# Templates
@api_router.get("/templates", response_model=List[Template])
async def list_templates():
    docs = await db.templates.find({}, {"_id": 0}).sort("updated_at", -1).to_list(1000)
    return docs


@api_router.post("/templates", response_model=Template)
async def create_template(payload: TemplateCreate):
    template = Template(**payload.model_dump())
    await db.templates.insert_one(template.model_dump())
    return template


@api_router.get("/templates/{template_id}", response_model=Template)
async def get_template(template_id: str):
    doc = await db.templates.find_one({"id": template_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Template not found")
    return doc


@api_router.put("/templates/{template_id}", response_model=Template)
async def update_template(template_id: str, payload: TemplateUpdate):
    update = {k: v for k, v in payload.model_dump().items() if v is not None}
    update["updated_at"] = datetime.now(timezone.utc).isoformat()
    res = await db.templates.update_one({"id": template_id}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(404, "Template not found")
    doc = await db.templates.find_one({"id": template_id}, {"_id": 0})
    return doc


@api_router.delete("/templates/{template_id}")
async def delete_template(template_id: str):
    res = await db.templates.delete_one({"id": template_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Template not found")
    return {"ok": True}


@api_router.post("/templates/{template_id}/duplicate", response_model=Template)
async def duplicate_template(template_id: str):
    doc = await db.templates.find_one({"id": template_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Template not found")
    doc["id"] = str(uuid.uuid4())
    doc["name"] = f"{doc.get('name', 'Template')} (Copy)"
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    doc["updated_at"] = doc["created_at"]
    await db.templates.insert_one(doc)
    return doc


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
