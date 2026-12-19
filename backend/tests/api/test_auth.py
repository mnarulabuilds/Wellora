def test_bootstrap_issues_token_and_me(raw_client):
    res = raw_client.post("/auth/bootstrap")
    assert res.status_code == 200
    body = res.json()
    assert body["token_type"] == "bearer"
    assert body["token"]
    assert body["user_id"]
    me = raw_client.get("/auth/me", headers={"Authorization": f"Bearer {body['token']}"})
    assert me.status_code == 200
    assert me.json()["user_id"] == body["user_id"]


def test_user_data_requires_auth(raw_client):
    assert raw_client.get("/users/profile").status_code == 401
    assert (
        raw_client.post(
            "/log_activity", json={"activity_type": "water", "details": "x", "value": 1}
        ).status_code
        == 401
    )
    assert raw_client.post("/analyze_query", json={"text": "hello"}).status_code == 401


def test_client_supplied_user_id_is_ignored(client, other_auth, user_id):
    other_client, other = other_auth
    client.post("/users/profile", json={"name": "Owner", "age": 30, "weight": 70, "height": 170})
    other_client.post(
        "/log_activity",
        json={"user_id": user_id, "activity_type": "water", "details": "Stolen", "value": 1},
    )
    owner_logs = client.get("/activity_logs").json()
    other_logs = other_client.get("/activity_logs").json()
    assert owner_logs["count"] == 0
    assert other_logs["count"] == 1
    assert other["user_id"] != user_id


def test_docs_disabled_by_default(raw_client):
    assert raw_client.get("/docs").status_code == 404
    assert raw_client.get("/openapi.json").status_code == 404


def test_security_headers_present(raw_client):
    res = raw_client.get("/health")
    assert res.headers["x-content-type-options"] == "nosniff"
    assert res.headers["x-frame-options"] == "DENY"


def test_auth_rate_limit(raw_client, monkeypatch):
    from wellora.core.config import settings

    monkeypatch.setattr(settings, "rate_limit_auth", 2)
    assert raw_client.post("/auth/bootstrap").status_code == 200
    assert raw_client.post("/auth/bootstrap").status_code == 200
    assert raw_client.post("/auth/bootstrap").status_code == 429
