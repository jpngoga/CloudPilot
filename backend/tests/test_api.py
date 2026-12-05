def test_root_endpoint(client):
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["status"] == "online"


def test_deployment_history_is_empty(client):
    response = client.get("/deployments")

    assert response.status_code == 200
    assert response.json() == []


def test_invalid_deployment_is_rejected(client):
    response = client.post(
        "/deployments",
        json={
            "project_name": "A",
            "image": "",
            "container_name": "x",
        },
    )

    assert response.status_code == 422