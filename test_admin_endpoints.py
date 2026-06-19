import httpx
import time

BASE_URL = "http://127.0.0.1:8000/api"

def run_admin_tests():
    print("=" * 60)
    print("Testing Argon2 Auth and Admin Management Endpoints")
    print("=" * 60)

    client = httpx.Client()

    # Generate unique emails
    admin_email = f"admin_{int(time.time())}@example.com"
    researcher_email = f"researcher_{int(time.time())}@example.com"
    password = "secure_admin_pass_123"

    # 1. Register Admin User
    print("\n[1/6] Registering Admin...")
    r = client.post(f"{BASE_URL}/auth/register", json={
        "email": admin_email,
        "password": password,
        "display_name": "System Admin",
        "role": "admin"
    })
    assert r.status_code == 200
    print("Admin registered!")

    # 2. Register Researcher User
    print("\n[2/6] Registering Researcher...")
    r = client.post(f"{BASE_URL}/auth/register", json={
        "email": researcher_email,
        "password": password,
        "display_name": "Junior Researcher",
        "role": "researcher"
    })
    assert r.status_code == 200
    print("Researcher registered!")

    # 3. Login as Admin
    print("\n[3/6] Logging in as Admin...")
    r = client.post(f"{BASE_URL}/auth/login", data={
        "username": admin_email,
        "password": password
    })
    assert r.status_code == 200
    admin_token = r.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    print("Admin logged in successfully!")

    # 4. List Users (Admin authorization check)
    print("\n[4/6] Listing all users from Admin credentials...")
    r = client.get(f"{BASE_URL}/auth/users", headers=admin_headers)
    assert r.status_code == 200
    users = r.json()
    emails = [u["email"] for u in users]
    print(f"Registered users found: {emails}")
    assert admin_email in emails
    assert researcher_email in emails

    # 5. Change Researcher Role to Viewer
    print("\n[5/6] Changing researcher's role to 'viewer'...")
    r = client.put(
        f"{BASE_URL}/auth/users/{researcher_email}/role", 
        json={"role": "viewer"}, 
        headers=admin_headers
    )
    assert r.status_code == 200
    print(f"Role change response: {r.json()}")
    assert r.json()["role"] == "viewer"

    # 6. Deactivate Researcher Account
    print("\n[6/6] Deactivating researcher account...")
    r = client.put(
        f"{BASE_URL}/auth/users/{researcher_email}/status", 
        json={"is_active": False}, 
        headers=admin_headers
    )
    assert r.status_code == 200
    print(f"Deactivation response: {r.json()}")
    assert r.json()["is_active"] is False

    # Attempt login as deactivated researcher to verify restriction
    print("\nChecking login block for deactivated user...")
    r = client.post(f"{BASE_URL}/auth/login", data={
        "username": researcher_email,
        "password": password
    })
    print(f"Response status: {r.status_code}, detail: {r.json()}")
    assert r.status_code == 400
    assert "deactivated" in r.json()["detail"].lower()
    print("Login correctly blocked for deactivated user!")

    print("\n" + "=" * 60)
    print("ALL AUTH AND ADMIN ENDPOINT TESTS PASSED!")
    print("=" * 60)

if __name__ == "__main__":
    run_admin_tests()
