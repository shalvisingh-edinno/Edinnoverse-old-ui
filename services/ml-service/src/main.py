from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Edinnoverse ML Service", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "service": "ml-service"}


# TODO: Include routers
# from .routers import train, convert
# app.include_router(train.router, prefix="/ml/train", tags=["training"])
# app.include_router(convert.router, prefix="/ml/convert", tags=["conversion"])
# See: specs/api-contracts.md §7 (ML Pipeline Service)
# See: specs/integrations.md §5 (SageMaker), §6 (Edge Impulse)
