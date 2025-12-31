import os
import sys
from datetime import datetime
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from pydantic import BaseModel, Field
from pydantic.functional_validators import field_validator

from pymongo import MongoClient

# =====================================================
# BASE DIR (PYINSTALLER SAFE)
# =====================================================
def get_base_dir():
    if getattr(sys, "frozen", False):
        return sys._MEIPASS
    return os.path.dirname(os.path.abspath(__file__))

BASE_DIR = get_base_dir()

# =====================================================
# APP
# =====================================================
app = FastAPI()

# =====================================================
# CORS
# =====================================================
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.options("/{path:path}")
async def options_handler(path: str):
    return JSONResponse(
        status_code=200,
        content={"message": "OK"},
        headers={
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "POST, GET, OPTIONS, DELETE",
            "Access-Control-Allow-Headers": "*",
        },
    )

# =====================================================
# DB
# =====================================================
try:
    client = MongoClient(
        "mongodb://localhost:27017",
        serverSelectionTimeoutMS=3000
    )
    client.server_info()
    db = client["Task_DB"]
    collection = db["tasks"]
    print("MongoDB connected")
except Exception as e:
    print("MongoDB NOT running:", e)
    collection = None

# =====================================================
# UTILS
# =====================================================
from pdf_generator import generate_task_pdf
from qr_utils import QR_IMAGE_PATH

# =====================================================
# MODEL
# =====================================================
class TaskModel(BaseModel):
    department: str
    category: str                      # ✅ USER INPUT
    date: str
    start_time: str                    # HH:MM or HH:MM AM/PM
    task: str
    end_time: str = Field(default="01:00 PM")
    created_at: datetime = Field(default_factory=datetime.utcnow)

    @field_validator("department")
    @classmethod
    def dep_required(cls, v):
        if not v.strip():
            raise ValueError("Department required")
        return v

    @field_validator("category")
    @classmethod
    def category_required(cls, v):
        if not v.strip():
            raise ValueError("Category required")
        return v

    @field_validator("date")
    @classmethod
    def date_format(cls, v):
        datetime.strptime(v, "%Y-%m-%d")
        return v

    @field_validator("start_time")
    @classmethod
    def time_format(cls, v):
        v = v.strip()

        try:
            t = datetime.strptime(v, "%I:%M %p")
            return t.strftime("%H:%M")
        except ValueError:
            pass

        try:
            datetime.strptime(v, "%H:%M")
            return v
        except ValueError:
            raise ValueError("Time must be HH:MM or HH:MM AM/PM")

    @field_validator("task")
    @classmethod
    def task_required(cls, v):
        if not v.strip():
            raise ValueError("Task required")
        return v

# =====================================================
# API : SAVE TASK (OK BUTTON)
# =====================================================
@app.post("/api/save-task")
async def save_task(task: TaskModel):
    if collection is None:
        raise HTTPException(status_code=500, detail="MongoDB not running")

    data = task.model_dump()
    collection.insert_one(data)

    return {"message": "Task saved successfully"}

# =====================================================
# API : GENERATE PDF (STORE + PDF)
# =====================================================
@app.post("/api/generate-pdf")
async def generate_pdf(task: TaskModel):
    data = task.model_dump()

    # ✅ STORE DATA (for history)
    if collection is not None:
        collection.insert_one(data)

    submission_time_pdf = datetime.strptime(
        data["start_time"], "%H:%M"
    ).strftime("%I:%M %p")

    filename = f"task_{int(datetime.utcnow().timestamp())}.pdf"

    pdf_path = generate_task_pdf(
        data={
            "department": data["department"],
            "category": data["category"],        # ✅ USER CATEGORY
            "deadline_date": data["date"],
            "deadline_time": data["end_time"],
            "submission_date": data["date"],
            "submission_time": submission_time_pdf,
            "task": data["task"],
        },
        qr_path=QR_IMAGE_PATH,
        output_file=filename,
    )

    return FileResponse(
        pdf_path,
        media_type="application/pdf",
        filename=filename,
    )

# =====================================================
# HISTORY (AM/PM FIX FOR UI)
# =====================================================
@app.get("/tasks/history/filter")
async def get_history(
    department: Optional[str] = Query(None),
    date: Optional[str] = Query(None),
):
    if collection is None:
        return []

    query = {}
    if department:
        query["department"] = {"$regex": department, "$options": "i"}
    if date:
        query["date"] = date

    records = []
    for doc in collection.find(query):
        doc["id"] = str(doc["_id"])
        del doc["_id"]

        try:
            doc["start_time"] = datetime.strptime(
                doc["start_time"], "%H:%M"
            ).strftime("%I:%M %p")
        except:
            pass

        records.append(doc)

    return records

# =====================================================
# DELETE
# =====================================================
@app.delete("/tasks/{task_id}")
async def delete_task(task_id: str):
    if collection is None:
        return {"message": "MongoDB not running"}

    from bson import ObjectId
    result = collection.delete_one({"_id": ObjectId(task_id)})

    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")

    return {"message": "Deleted"}

# =====================================================
# FRONTEND (STATIC BUILD)
# =====================================================
FRONTEND_DIR = os.path.join(
    BASE_DIR,
    "frontend",
    "task-pdf-ui",
    "dist"
)

app.mount(
    "/",
    StaticFiles(directory=FRONTEND_DIR, html=True),
    name="frontend",
)

# =====================================================
# RUN
# =====================================================
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
    app,
    host="127.0.0.1",
    port=8001,
    log_config=None,   # 🔥 IMPORTANT FIX
    access_log=False
)