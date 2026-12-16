from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Edinnoverse Analytics Service", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "service": "analytics-service"}


# TODO: Include routers
# from .routers import student, school, teacher
# app.include_router(student.router, prefix="/analytics/student", tags=["student"])
# See: specs/api-contracts.md §11 (Analytics Service)
