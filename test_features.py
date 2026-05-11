"""
Quick test script to verify CheckMyBill.AI features are working.
Run this AFTER ensuring all Docker containers are running.
"""
import requests
import time

BASE_URL = "http://localhost:8000"
STREAMLIT_URL = "http://localhost:8501"


def check_services():
    """Check if all services are running."""
    print("=" * 60)
    print("Checking Services...")
    print("=" * 60)
    
    # Check backend health
    try:
        resp = requests.get(f"{BASE_URL}/health", timeout=5)
        if resp.status_code == 200:
            print("✅ Backend API: RUNNING")
        else:
            print(f"❌ Backend API: ERROR ({resp.status_code})")
            return False
    except Exception as e:
        print(f"❌ Backend API: UNREACHABLE - {e}")
        return False
    
    # Check Streamlit
    try:
        resp = requests.get(STREAMLIT_URL, timeout=5)
        if resp.status_code == 200:
            print("✅ Streamlit Frontend: RUNNING")
        else:
            print(f"❌ Streamlit Frontend: ERROR ({resp.status_code})")
    except Exception as e:
        print(f"⚠️  Streamlit Frontend: UNREACHABLE - {e}")
    
    print()
    return True


def test_registration(email="test@example.com", password="TestPass123"):
    """Test user registration."""
    print("=" * 60)
    print("Testing User Registration...")
    print("=" * 60)
    
    try:
        payload = {"email": email, "password": password}
        resp = requests.post(f"{BASE_URL}/auth/register", json=payload, timeout=10)
        
        if resp.status_code == 200:
            print(f"✅ Registration SUCCESS: {email}")
            return True
        elif resp.status_code == 400:
            print(f"⚠️  User already exists: {email}")
            return True  # Still valid
        else:
            print(f"❌ Registration FAILED: {resp.status_code} - {resp.text}")
            return False
    except Exception as e:
        print(f"❌ Registration ERROR: {e}")
        return False


def test_login(email="test@example.com", password="TestPass123"):
    """Test user login and get JWT token."""
    print("=" * 60)
    print("Testing User Login...")
    print("=" * 60)
    
    try:
        payload = {"email": email, "password": password}
        resp = requests.post(f"{BASE_URL}/auth/login", json=payload, timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            token = data.get("access_token")
            if token:
                print(f"✅ Login SUCCESS: {email}")
                print(f"🔑 Token received: {token[:50]}...")
                return token
            else:
                print("❌ No token in response")
                return None
        else:
            print(f"❌ Login FAILED: {resp.status_code} - {resp.text}")
            return None
    except Exception as e:
        print(f"❌ Login ERROR: {e}")
        return None


def test_bill_upload(token, test_file_path=None):
    """Test bill upload with inline processing."""
    print("=" * 60)
    print("Testing Bill Upload...")
    print("=" * 60)
    
    if not test_file_path:
        print("⚠️  No test file provided. Skipping upload test.")
        print("💡 To test upload, provide a PDF or image file path.")
        return None
    
    try:
        headers = {"Authorization": f"Bearer {token}"}
        files = {"file": open(test_file_path, "rb")}
        
        resp = requests.post(
            f"{BASE_URL}/bill/upload",
            files=files,
            headers=headers,
            timeout=60
        )
        
        if resp.status_code == 200:
            result = resp.json()
            print("✅ Upload SUCCESS!")
            
            # Show parsed info
            parsed = result.get("parsed", {})
            print(f"📊 Total Amount: ${parsed.get('total_amount', 'N/A')}")
            print(f"🏥 Hospital: {parsed.get('hospital', 'N/A')}")
            print(f"📅 Date: {parsed.get('date', 'N/A')}")
            
            fraud_flags = result.get("fraud_flags", [])
            if fraud_flags:
                print(f"🚨 Fraud Flags: {len(fraud_flags)} detected")
                for flag in fraud_flags[:3]:
                    print(f"   - {flag.get('rule', 'Unknown')}: {flag.get('detail', '')}")
            else:
                print("✅ No fraud flags detected")
            
            return True
        else:
            print(f"❌ Upload FAILED: {resp.status_code}")
            print(f"   Response: {resp.text}")
            return False
    except Exception as e:
        print(f"❌ Upload ERROR: {e}")
        return False


def test_get_bills(token):
    """Test retrieving user's bills."""
    print("=" * 60)
    print("Testing Bill Retrieval...")
    print("=" * 60)
    
    try:
        headers = {"Authorization": f"Bearer {token}"}
        resp = requests.get(f"{BASE_URL}/bill/list", headers=headers, timeout=10)
        
        if resp.status_code == 200:
            bills = resp.json()
            if bills:
                print(f"✅ Found {len(bills)} bill(s)")
                for bill in bills[:5]:
                    print(f"   📄 Bill #{bill['id']} - ${bill.get('total_amount', 'N/A')}")
            else:
                print("ℹ️  No bills found. Upload a bill first.")
            return True
        else:
            print(f"❌ Retrieval FAILED: {resp.status_code}")
            return False
    except Exception as e:
        print(f"❌ Retrieval ERROR: {e}")
        return False


def run_all_tests():
    """Run complete test suite."""
    print("\n")
    print("🚀 " + "=" * 58)
    print("🚀 CheckMyBill.AI Feature Verification Tests")
    print("🚀 " + "=" * 58)
    print()
    
    # Step 1: Check services
    if not check_services():
        print("\n❌ Services not running. Start Docker containers first!")
        print("   Command: docker-compose up -d")
        return
    
    # Step 2: Test registration
    test_registration()
    
    # Step 3: Test login
    token = test_login()
    if not token:
        print("\n❌ Cannot proceed without valid login.")
        return
    
    # Step 4: Test bill retrieval
    test_get_bills(token)
    
    # Step 5: Test upload (optional)
    print()
    print("=" * 60)
    print("Optional: Test Bill Upload")
    print("=" * 60)
    test_file = input("Enter test file path (or press Enter to skip): ").strip()
    if test_file:
        test_bill_upload(token, test_file)
    
    # Summary
    print()
    print("=" * 60)
    print("✅ Test Suite Complete!")
    print("=" * 60)
    print()
    print("Next Steps:")
    print("1. Open http://localhost:8501 in your browser")
    print("2. Login with: test@example.com / TestPass123")
    print("3. Upload a medical bill to test full workflow")
    print("4. View analysis, fraud flags, and generate dispute letters")
    print()


if __name__ == "__main__":
    run_all_tests()
