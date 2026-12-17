"""Error mapping: approved codes (DEC-013) and no leaking of internals."""

from collections.abc import Callable

from fastapi.testclient import TestClient

from app.errors import ProviderError, ProviderNotConfiguredError, ProviderTimeoutError
from conftest import FakeProvider

VALID_BODY = {"messages": [{"role": "user", "content": "xin chào"}]}


def _post(client: TestClient, body: dict[str, object] | None = None) -> tuple[int, dict]:
    response = client.post("/ai/chat", json=body or VALID_BODY)

    return response.status_code, response.json()


def test_timeout_maps_to_504(client_factory: Callable[..., TestClient]) -> None:
    status, body = _post(client_factory(FakeProvider(error=ProviderTimeoutError())))

    assert status == 504
    assert body["error"]["code"] == "EXTERNAL_PROVIDER_TIMEOUT"


def test_provider_failure_maps_to_502(client_factory: Callable[..., TestClient]) -> None:
    status, body = _post(client_factory(FakeProvider(error=ProviderError("upstream failed"))))

    assert status == 502
    assert body["error"]["code"] == "EXTERNAL_PROVIDER_ERROR"


def test_missing_provider_key_maps_to_503(client_factory: Callable[..., TestClient]) -> None:
    status, body = _post(client_factory(FakeProvider(error=ProviderNotConfiguredError())))

    assert status == 503
    assert body["error"]["code"] == "SERVICE_UNAVAILABLE"


def test_empty_messages_return_validation_details(
    client_factory: Callable[..., TestClient],
) -> None:
    status, body = _post(client_factory(FakeProvider()), {"messages": []})

    assert status == 400
    assert body["error"]["code"] == "VALIDATION_ERROR"
    assert any(detail["field"].startswith("messages") for detail in body["error"]["details"])


def test_invalid_role_is_rejected(client_factory: Callable[..., TestClient]) -> None:
    status, body = _post(
        client_factory(FakeProvider()),
        {"messages": [{"role": "root", "content": "xin chào"}]},
    )

    assert status == 400
    assert body["error"]["code"] == "VALIDATION_ERROR"


def test_completion_is_limited_to_8192_tokens(
    client_factory: Callable[..., TestClient],
) -> None:
    status, body = _post(
        client_factory(FakeProvider()),
        {**VALID_BODY, "max_tokens": 99_999},
    )

    assert status == 400
    assert body["error"]["code"] == "VALIDATION_ERROR"


def test_unexpected_exception_is_hidden(client_factory: Callable[..., TestClient]) -> None:
    client = client_factory(
        FakeProvider(error=RuntimeError("db password=hunter2")),
        raise_server_exceptions=False,
    )

    response = client.post("/ai/chat", json=VALID_BODY)
    body = response.json()

    assert response.status_code == 500
    assert body["error"]["code"] == "INTERNAL_SERVER_ERROR"
    assert "hunter2" not in response.text
    assert "RuntimeError" not in response.text
