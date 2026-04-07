#!/usr/bin/env python3
"""
data is saved automatically to faraday_data.json in the same folder
Requires Python 3 — no extra packages needed.
"""

import http.server
import json
import mimetypes
import os
import sys
import threading
import time
import webbrowser
from urllib.parse import urlparse

# ── Config ────────────────────────────────────────────────────────────────────
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_FILE  = os.path.join(SCRIPT_DIR, "faraday_data.json")
PORT       = 6780
TIMEOUT    = 15   # seconds without a heartbeat before shutting down

last_heartbeat = time.time()

# Files the browser is allowed to request
ALLOWED_FILES = {"index.html", "styles.css", "script.js"}


# ── HTTP Request Handler ──────────────────────────────────────────────────────
class faradayHandler(http.server.BaseHTTPRequestHandler):

    def log_message(self, format, *args):
        pass  # silence request logs

    def do_GET(self):
        parsed = urlparse(self.path)
        path   = parsed.path.lstrip("/") or "index.html"

        # ── Serve static files (html / css / js) ──────────────────────────────
        if path in ALLOWED_FILES:
            file_path = os.path.join(SCRIPT_DIR, path)
            if not os.path.exists(file_path):
                self.send_error(404, f"File not found: {path}")
                return
            mime, _ = mimetypes.guess_type(file_path)
            with open(file_path, "rb") as f:
                data = f.read()
            self.send_response(200)
            self.send_header("Content-Type", mime or "text/plain")
            self.end_headers()
            self.wfile.write(data)

        # ── Load saved calendar data ───────────────────────────────────────────
        elif parsed.path == "/load":
            if os.path.exists(DATA_FILE):
                with open(DATA_FILE, "r", encoding="utf-8") as f:
                    data = f.read()
            else:
                data = json.dumps({"events": [], "crossedDays": []})
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(data.encode("utf-8"))

        # ── Heartbeat — resets the shutdown timer ──────────────────────────────
        elif parsed.path == "/heartbeat":
            global last_heartbeat
            last_heartbeat = time.time()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"ok":true}')

        else:
            self.send_response(404)
            self.end_headers()

    def do_POST(self):
        # ── Save calendar data ─────────────────────────────────────────────────
        if self.path == "/save":
            length = int(self.headers.get("Content-Length", 0))
            body   = self.rfile.read(length)
            try:
                data = json.loads(body)
                with open(DATA_FILE, "w", encoding="utf-8") as f:
                    json.dump(data, f, ensure_ascii=False, indent=2)
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(b'{"ok":true}')
            except Exception as e:
                self.send_response(500)
                self.end_headers()
                self.wfile.write(str(e).encode())
        else:
            self.send_response(404)
            self.end_headers()


# ── Main ──────────────────────────────────────────────────────────────────────
def main():
    # Check that the required files are present
    missing = [f for f in ALLOWED_FILES if not os.path.exists(os.path.join(SCRIPT_DIR, f))]
    if missing:
        print(f"ERROR: Missing files: {', '.join(missing)}")
        print("Make sure index.html, styles.css, and script.js are in the same folder as this script.")
        input("Press Enter to exit...")
        sys.exit(1)

    server = http.server.HTTPServer(("127.0.0.1", PORT), faradayHandler)

    print(f"""
  Running at http://127.0.0.1:{PORT}
  Data saved to: {DATA_FILE}
  Opening your browser...
  (Closes automatically when you close the browser tab)
    """)

    # Open browser after a short delay
    threading.Timer(0.8, lambda: webbrowser.open(f"http://127.0.0.1:{PORT}")).start()

    # Watchdog — shuts down the server when the browser tab is closed
    def watchdog():
        global last_heartbeat
        time.sleep(20)  # grace period for the browser to load and send first heartbeat
        while True:
            time.sleep(5)
            if time.time() - last_heartbeat > TIMEOUT:
                server.shutdown()
                sys.exit(0)

    threading.Thread(target=watchdog, daemon=True).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.shutdown()


if __name__ == "__main__":
    main()
