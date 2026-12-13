from fastapi import FastAPI

app = FastAPI(title="RevenueOS", openapi_url=None)


@app.get("/health/live")
async def liveness() -> dict[str, str]:
    return {"status": "ok"}
