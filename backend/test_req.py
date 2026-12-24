import urllib.request
import urllib.error
import json
import traceback

def make_req(name, url, method="GET", data=None, token=None):
    print(f"--- Testing {name} ({method} {url}) ---")
    headers = {}
    body = None
    if data is not None:
        headers["Content-Type"] = "application/json"
        body = json.dumps(data).encode("utf-8")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            content = resp.read().decode("utf-8", errors="replace")
            print(f"[SUCCESS] {name}: Status {resp.status}")
            try:
                parsed = json.loads(content)
                return resp.status, parsed
            except Exception:
                print(f"[RAW TEXT] {content[:200]}")
                return resp.status, content
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace")
        print(f"[HTTP ERROR] {name}: Status {e.code}, Body: {err_body[:200]}")
        return e.code, err_body
    except Exception as e:
        print(f"[EXCEPTION] {name}: {type(e).__name__}: {e}")
        return None, str(e)

if __name__ == "__main__":
    # Test 1: Health
    make_req("Health", "http://127.0.0.1:8001/health")

    # Test 2: Doctor login
    s, doc_res = make_req("Doctor Login", "http://127.0.0.1:8001/doctors/login", "POST", {
        "email": "doctor@revivalivf.com",
        "password": "RevivalIVF@123"
    })
    doc_token = doc_res.get("access_token") if isinstance(doc_res, dict) else None

    # Test 3: Patient login
    s, pat_res = make_req("Patient Login", "http://127.0.0.1:8001/patients/login", "POST", {
        "email": "patient@revivalivf.com",
        "password": "PatientIVF@123"
    })
    pat_token = pat_res.get("access_token") if isinstance(pat_res, dict) else None

    if doc_token:
        # Test 4: Doctor Patients
        make_req("Doctor Patients", "http://127.0.0.1:8001/doctors/patients", token=doc_token)
        # Test 5: Doctor Patient 1 Embryos
        make_req("Doctor Embryos", "http://127.0.0.1:8001/doctors/patients/1/embryos", token=doc_token)
        # Test 6: Embryos comparison
        make_req("Embryos Comparison", "http://127.0.0.1:8001/patients/1/embryos/comparison", token=doc_token)

    if pat_token:
        # Test 7: Patient Medical Summary
        make_req("Patient Medical Summary", "http://127.0.0.1:8001/patients/me/medical-summary", token=pat_token)
        # Test 8: Patient Appointments
        make_req("Patient Appointments", "http://127.0.0.1:8001/patients/me/appointments", token=pat_token)
