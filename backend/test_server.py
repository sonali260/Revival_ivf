import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

try:
    import uvicorn
    from main import app
    print("Main app imported successfully!", flush=True)
    uvicorn.run(app, host="127.0.0.1", port=8001, log_level="debug")
except Exception as e:
    import traceback
    traceback.print_exc()
