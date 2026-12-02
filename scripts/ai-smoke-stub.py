"""Local OpenAI-compatible response stub for scripts/ai-smoke.ps1."""

import json
import sys
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


port = int(sys.argv[1])
variant_id = sys.argv[2]


class Handler(BaseHTTPRequestHandler):
    fresh_requests = 0
    total_requests = 0

    def do_GET(self):
        if self.path != "/state":
            self.send_error(404)
            return
        payload = json.dumps({"freshRequests": Handler.fresh_requests, "requests": Handler.total_requests}).encode()
        self.send_response(200)
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_POST(self):
        Handler.total_requests += 1
        if self.path != "/v1/chat/completions":
            self.send_error(404)
            return
        if self.headers.get("Transfer-Encoding", "").lower() == "chunked":
            chunks = []
            total = 0
            while True:
                length = int(self.rfile.readline().split(b";", 1)[0], 16)
                if length == 0:
                    self.rfile.readline()
                    break
                total += length
                if total > 65536:
                    self.send_error(413)
                    return
                chunks.append(self.rfile.read(length))
                self.rfile.read(2)
            body = b"".join(chunks)
        else:
            length = int(self.headers.get("Content-Length", "0"))
            if length > 65536:
                self.send_error(413)
                return
            body = self.rfile.read(length)
        request = json.loads(body)
        if request.get("max_tokens") != 256:
            self.send_error(400)
            return
        prompt = request["messages"][-1]["content"]
        if "fresh-provider" in prompt:
            Handler.fresh_requests += 1
            time.sleep(2)
        if "timeout-provider" in prompt:
            time.sleep(5)
        if "error-provider" in prompt:
            self.send_error(503)
            return
        if "redirect-provider" in prompt:
            self.send_response(307)
            self.send_header("Location", "/redirect-target")
            self.end_headers()
            return
        if "malformed-provider" in prompt:
            payload = b"not json"
        elif "oversized-provider" in prompt:
            payload = b"x" * 70000
        else:
            selection = json.dumps({"variantIds": [variant_id, "00000000-0000-0000-0000-000000000001"]})
            envelope = {"choices": [{"message": {"content": selection}}]}
            if "missing-usage-provider" not in prompt:
                envelope["usage"] = {"prompt_tokens": 10, "completion_tokens": 4, "total_tokens": 14}
            if "invalid-usage-provider" in prompt:
                envelope["usage"] = {"prompt_tokens": "not-a-number", "completion_tokens": -1, "total_tokens": 0}
            payload = json.dumps(envelope).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        if "streamed-oversized-provider" not in prompt:
            self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        try:
            self.wfile.write(payload)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def log_message(self, *_args):
        pass


ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
