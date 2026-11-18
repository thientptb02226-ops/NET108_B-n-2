"""Local OpenAI-compatible response stub for scripts/ai-smoke.ps1."""

import json
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


port = int(sys.argv[1])
sku = sys.argv[2]


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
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
        prompt = request["messages"][-1]["content"]
        if "malformed-provider" in prompt:
            payload = b"not json"
        else:
            selection = json.dumps({"skus": [sku, "INVENTED-SKU"]})
            payload = json.dumps({"choices": [{"message": {"content": selection}}]}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def log_message(self, *_args):
        pass


ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
