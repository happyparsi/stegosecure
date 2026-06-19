import httpx
import io
import time

BASE_URL = "http://127.0.0.1:8000/api"

def run_tests():
    print("=" * 60)
    print("Starting StegoSecure End-to-End API Integration Test")
    print("=" * 60)

    client = httpx.Client()

    # 1. Health Check
    print("\n[1/6] Testing API Health Check...")
    try:
        r = client.get(f"{BASE_URL}/health")
        print(f"Status Code: {r.status_code}")
        print(f"Response: {r.json()}")
        assert r.status_code == 200
        assert r.json().get("status") == "healthy"
        print("Health check PASSED!")
    except Exception as e:
        print(f"Health check FAILED: {e}")
        return

    # Generate a unique email
    email = f"test_{int(time.time())}@example.com"
    password = "securepassword123"

    # 2. Register User
    print("\n[2/6] Testing User Registration...")
    register_payload = {
        "email": email,
        "password": password,
        "display_name": "Integration Test User",
        "role": "researcher"
    }
    r = client.post(f"{BASE_URL}/auth/register", json=register_payload)
    print(f"Status Code: {r.status_code}")
    print(f"Response: {r.json()}")
    assert r.status_code == 200
    print("User registration PASSED!")

    # 3. Login
    print("\n[3/6] Testing User Login (OAuth2 form-data)...")
    login_data = {
        "username": email,
        "password": password
    }
    r = client.post(f"{BASE_URL}/auth/login", data=login_data)
    print(f"Status Code: {r.status_code}")
    login_resp = r.json()
    print(f"Response: {login_resp}")
    assert r.status_code == 200
    token = login_resp.get("access_token")
    assert token is not None
    print("User login PASSED!")

    headers = {"Authorization": f"Bearer {token}"}

    # 4. Create Project
    print("\n[4/6] Testing Project Creation...")
    project_payload = {
        "name": "Integration Test Project",
        "description": "A steganography project created by the test script"
    }
    r = client.post(f"{BASE_URL}/projects/", json=project_payload, headers=headers)
    print(f"Status Code: {r.status_code}")
    project_resp = r.json()
    print(f"Response: {project_resp}")
    assert r.status_code == 200
    project_id = project_resp.get("id")
    assert project_id is not None
    print("Project creation PASSED!")

    # 5. Image Embedding (Dummy files)
    print("\n[5/6] Testing Image Embedding (Multipart Upload)...")
    
    # Create dummy bytes files
    cover_image_bytes = b"DUMMY_IMAGE_BYTES_REPRESENTING_PNG_COVER_FILE_12345"
    payload_file_bytes = b"SECRET_PAYLOAD_DATA_TO_HIDE"

    files = {
        "cover_image": ("cover.png", io.BytesIO(cover_image_bytes), "image/png"),
        "payload_file": ("secret.txt", io.BytesIO(payload_file_bytes), "text/plain")
    }
    
    params = {
        "project_id": project_id,
        "password": "crypto_password",
        "edge_detector": "sobel",
        "embed_strength": 1.0,
        "kdf": "pbkdf2"
    }

    r = client.post(f"{BASE_URL}/embed/", files=files, params=params, headers=headers)
    print(f"Status Code: {r.status_code}")
    embed_resp = r.json()
    print(f"Response: {embed_resp}")
    assert r.status_code == 200
    stego_image_url = embed_resp.get("stego_image_url")
    assert stego_image_url is not None
    print("Image embedding PASSED!")

    # 6. Fetch Stego Image
    print("\n[6/6] Testing Access to Stego Image...")
    # The URL returned is "/local_store/filename" - we append it to the base endpoint path
    # First, parse the filename
    filename = stego_image_url.split("/")[-1]
    r = client.get(f"{BASE_URL}/embed/local_store/{filename}", headers=headers)
    print(f"Status Code: {r.status_code}")
    print(f"Content Length: {len(r.content)} bytes")
    assert r.status_code == 200
    assert r.content == cover_image_bytes
    print("Fetch stego image PASSED!")

    print("\n" + "=" * 60)
    print("ALL TESTS PASSED SUCCESSFULLY! The platform is fully functional.")
    print("=" * 60)

if __name__ == "__main__":
    run_tests()
