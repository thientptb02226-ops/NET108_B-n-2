"""Local SMTP and HTTP smoke test for the Assignment password reset flow."""

import email
import email.policy
import html
import http.cookiejar
import os
import re
import secrets
import socketserver
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LAB = next(ROOT.glob('File Lab*')) / 'Lab 1 - 8'
DLL = LAB / 'Lab 4/Source/Lab4.Web/bin/Debug/net10.0/Lab4.Web.dll'
BASE = 'http://127.0.0.1:5095'
MAIL = []


class SmtpHandler(socketserver.StreamRequestHandler):
    def handle(self):
        self.wfile.write(b'220 localhost ESMTP\r\n')
        while line := self.rfile.readline():
            command = line.decode('ascii', 'replace').strip().upper()
            if command.startswith(('EHLO', 'HELO')):
                self.wfile.write(b'250 localhost\r\n')
            elif command.startswith(('MAIL FROM:', 'RCPT TO:', 'RSET')):
                self.wfile.write(b'250 OK\r\n')
            elif command == 'DATA':
                self.wfile.write(b'354 End with dot\r\n')
                data = bytearray()
                while chunk := self.rfile.readline():
                    if chunk == b'.\r\n':
                        break
                    data.extend(chunk)
                MAIL.append(bytes(data))
                self.wfile.write(b'250 Queued\r\n')
            elif command == 'QUIT':
                self.wfile.write(b'221 Bye\r\n')
                break
            else:
                self.wfile.write(b'250 OK\r\n')


def request(opener, path, fields=None):
    data = None if fields is None else urllib.parse.urlencode(fields).encode()
    try:
        response = opener.open(BASE + path, data=data, timeout=5)
    except urllib.error.HTTPError as exc:
        response = exc
    return response.status, response.read().decode('utf-8', 'replace')


def token(html):
    match = re.search(r'name="__RequestVerificationToken"[^>]*value="([^"]+)"', html)
    if not match:
        raise AssertionError('Antiforgery token missing')
    return match.group(1)


def main():
    if not DLL.exists():
        raise SystemExit('Build Assignment solution first.')
    server = socketserver.ThreadingTCPServer(('127.0.0.1', 0), SmtpHandler)
    from threading import Thread
    Thread(target=server.serve_forever, daemon=True).start()
    tag = secrets.token_hex(5)
    user_email = f'lab5-smoke-{tag}@example.invalid'
    manager_email = f'lab5-smoke-manager-{tag}@example.invalid'
    old_password = 'OriginalAa1!' + secrets.token_hex(8)
    new_password = 'ChangedAa1!' + secrets.token_hex(8)
    env = os.environ.copy()
    env.update({
        'LAB3_SQL_CONNECTION': r'Server=(localdb)\MSSQLLocalDB;Database=Net108KhaiLab3;Integrated Security=True;Encrypt=True;TrustServerCertificate=True',
        'LAB4_MANAGER_EMAIL': manager_email,
        'LAB4_MANAGER_PASSWORD': 'ManagerAa1!' + secrets.token_hex(8),
        'LAB4_EMPLOYEE_EMAIL': user_email,
        'LAB4_EMPLOYEE_PASSWORD': old_password,
        'LAB5_OTP_PEPPER': secrets.token_hex(32),
        'LAB5_SMTP_HOST': '127.0.0.1',
        'LAB5_SMTP_PORT': str(server.server_address[1]),
        'LAB5_SMTP_FROM': 'noreply@example.invalid',
        'ASPNETCORE_ENVIRONMENT': 'Development',
    })
    subprocess.run(['dotnet', str(DLL), '--seed-users'], env=env, check=True, stdout=subprocess.DEVNULL)
    process = subprocess.Popen(['dotnet', str(DLL), '--urls', BASE], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    try:
        for _ in range(40):
            try:
                if request(opener, '/PasswordReset/Forgot')[0] == 200:
                    break
            except (urllib.error.URLError, TimeoutError):
                time.sleep(.25)
        else:
            raise AssertionError('Web did not start')
        _, form = request(opener, '/PasswordReset/Forgot')
        status, body = request(opener, '/PasswordReset/Forgot', {'Email': user_email, '__RequestVerificationToken': token(form)})
        assert status == 200 and 'Đặt lại mật khẩu' in body, 'Forgot flow failed'
        for _ in range(20):
            if MAIL:
                break
            time.sleep(.1)
        assert len(MAIL) == 1, 'SMTP did not receive one message'
        parsed = email.message_from_bytes(MAIL[0], policy=email.policy.default)
        code = re.search(r'\b\d{6}\b', parsed.get_body(preferencelist=('plain',)).get_content()).group()
        _, reset_form = request(opener, '/PasswordReset/Reset?email=' + urllib.parse.quote(user_email))
        fields = {'Email': user_email, 'Code': '999999' if code != '999999' else '000000', 'NewPassword': new_password, '__RequestVerificationToken': token(reset_form)}
        status, body = request(opener, '/PasswordReset/Reset', fields)
        assert status == 200 and 'không hợp lệ' in html.unescape(body), 'Wrong OTP was accepted'
        fields['Code'] = code
        status, body = request(opener, '/PasswordReset/Reset', fields)
        assert status == 200 and 'Đăng nhập' in body, 'Correct OTP did not redirect to login'
        status, body = request(opener, '/PasswordReset/Reset', fields)
        assert status == 200 and 'không hợp lệ' in html.unescape(body), 'OTP was reusable'
        _, login_form = request(opener, '/Login/Login')
        status, body = request(opener, '/Login/Login', {'Email': user_email, 'Password': new_password, '__RequestVerificationToken': token(login_form)})
        assert status == 200 and 'Danh mục' in body, 'New password cannot log in'
        print('PASS: local SMTP OTP delivery, wrong code rejection, one-time use, new password login.')
    finally:
        process.terminate()
        try: process.wait(timeout=5)
        except subprocess.TimeoutExpired: process.kill()
        server.shutdown(); server.server_close()
        try:
            info = subprocess.check_output(['sqllocaldb', 'info', 'MSSQLLocalDB'], text=True, errors='replace')
            pipe = re.search(r'Instance pipe name:\s*(\S+)', info).group(1)
            cleanup = ("DELETE FROM password_reset_codes WHERE user_id IN "
                       f"(SELECT id FROM users WHERE email IN ('{user_email}','{manager_email}')); "
                       f"DELETE FROM users WHERE email IN ('{user_email}','{manager_email}');")
            subprocess.run(['sqlcmd', '-S', pipe, '-E', '-b', '-d', 'Net108KhaiLab3', '-Q', cleanup],
                           check=True, stdout=subprocess.DEVNULL)
        except (OSError, AttributeError, subprocess.CalledProcessError):
            print('Note: temporary smoke accounts could not be removed; inspect LocalDB.')


if __name__ == '__main__':
    main()
