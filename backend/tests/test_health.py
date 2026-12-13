from collections.abc import AsyncIterator

import pytest
from httpx import ASGITransport, AsyncClient

from revenueos.main import app

pytestmark = pytest.mark.anyio


@pytest.fixture
async def client() -> AsyncIterator[AsyncClient]:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        yield client


async def test_liveness_returns_ok(client: AsyncClient) -> None:
    response = await client.get("/health/live")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


async def test_liveness_rejects_post(client: AsyncClient) -> None:
    response = await client.post("/health/live")

    assert response.status_code == 405
