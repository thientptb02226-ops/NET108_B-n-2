"""Local SMTP capture for auth-email-code-smoke.ps1; never forwards mail."""
import email.policy
import json
import re
import socketserver
import sys
import threading
from email.parser import BytesParser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

messages = {}
message_lock = threading.Lock()


class Smtp(socketserver.StreamRequestHandler):
    def handle(self):
        self.wfile.write(b"220 localhost capture\r\n")
        while line := self.rfile.readline(8192):
            command = line.decode("ascii", errors="replace").strip().upper()
            if command.startswith("EHLO") or command.startswith("HELO"):
                self.wfile.write(b"250 localhost\r\n")
            elif command == "DATA":
                self.wfile.write(b"354 End with dot\r\n")
                body = bytearray()
                while data := self.rfile.readline(8192):
                    if data == b".\r\n":
                        break
                    body.extend(data[1:] if data.startswith(b"..") else data)
                    if len(body) > 100000:
                        return
                parsed = BytesParser(policy=email.policy.default).parsebytes(body)
                part = parsed.get_body(preferencelist=("html", "plain"))
                content = part.get_content() if part else ""
                match = re.search(r"<strong>([0-9]{6})</strong>", content)
                if match:
                    with message_lock:
                        for address in parsed.get_all("To", []):
                            for recipient in address.addresses:
                                messages[recipient.addr_spec] = match.group(1)
                self.wfile.write(b"250 Accepted\r\n")
            elif command == "QUIT":
                self.wfile.write(b"221 Bye\r\n")
                return
            else:
                self.wfile.write(b"250 OK\r\n")


class Http(BaseHTTPRequestHandler):
    def do_GET(self):
        query = parse_qs(urlparse(self.path).query)
        with message_lock:
            code = messages.get(query.get("email", [""])[0])
        payload = json.dumps({"code": code}).encode()
        self.send_response(200)
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def log_message(self, *_args):
        pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


smtp = Server(("127.0.0.1", int(sys.argv[1])), Smtp)
threading.Thread(target=smtp.serve_forever, daemon=True).start()
ThreadingHTTPServer(("127.0.0.1", int(sys.argv[2])), Http).serve_forever()
