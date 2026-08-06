from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_envelope():
    response = client.get('/health')
    assert response.status_code == 200
    body = response.json()
    assert body['success'] is True
    assert body['data']['status'] == 'ok'


def test_path_validation_for_same_source_target():
    response = client.get('/api/path', params={'source': 'api-gateway', 'target': 'api-gateway'})
    assert response.status_code == 400
    body = response.json()
    assert body['success'] is False
    assert 'must be different' in body['error']


def test_spof_endpoint_envelope(monkeypatch):
    from app.services import graph_service

    monkeypatch.setattr(
        graph_service,
        'single_points_of_failure',
        lambda: [{'service': 'auth-service', 'fragility_score': 0.9}],
    )

    response = client.get('/api/spof')
    assert response.status_code == 200
    body = response.json()
    assert body['success'] is True
    assert body['data'][0]['service'] == 'auth-service'
