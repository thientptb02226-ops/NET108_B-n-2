using System.Net;
using System.Net.Mail;
using System.Security.Cryptography;
using System.Text;
using Lab3.Data;
using Lab3.Entities;
using Lab4.Web.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Lab4.Web.Controllers;

[AllowAnonymous]
public sealed class PasswordResetController(UserDal users, PasswordResetDal resets, ILogger<PasswordResetController> logger) : Controller
{
    [HttpGet]
    public IActionResult Forgot() => View(new ForgotPasswordForm());

    [HttpPost, ValidateAntiForgeryToken, EnableRateLimiting("login")]
    public async Task<IActionResult> Forgot(ForgotPasswordForm form)
    {
        if (!ModelState.IsValid) return View(form);
        var user = users.GetByEmail(form.Email.Trim());
        if (user is { Active: true })
        {
            var code = RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");
            try
            {
                resets.Issue(user.Id, HashCode(user.Id, code));
                await SendCode(user.Email, code);
            }
            catch (Exception ex) when (ex is InvalidOperationException or SmtpException)
            {
                logger.LogError(ex, "Cannot send password reset email");
                ModelState.AddModelError("", "Hệ thống gửi email chưa sẵn sàng. Vui lòng thử lại sau.");
                return View(form);
            }
        }
        TempData["Notice"] = "Nếu email có tài khoản đang hoạt động, mã xác thực đã được gửi. Mã có hiệu lực 10 phút.";
        return RedirectToAction(nameof(Reset), new { email = form.Email.Trim() });
    }

    [HttpGet]
    public IActionResult Reset(string? email) => View(new ResetPasswordForm { Email = email ?? "" });

    [HttpPost, ValidateAntiForgeryToken, EnableRateLimiting("login")]
    public IActionResult Reset(ResetPasswordForm form)
    {
        if (!ModelState.IsValid) return View(form);
        if (!form.NewPassword.Any(char.IsUpper) || !form.NewPassword.Any(char.IsLower) || !form.NewPassword.Any(char.IsDigit))
        {
            ModelState.AddModelError(nameof(form.NewPassword), "Mật khẩu cần chữ hoa, chữ thường và chữ số.");
            return View(form);
        }
        var user = users.GetByEmail(form.Email.Trim());
        var hash = user is null ? [] : HashCode(user.Id, form.Code);
        var newHash = user is null ? "" : new PasswordHasher<User>().HashPassword(user, form.NewPassword);
        if (user is null || !resets.Consume(user.Id, hash, newHash))
        {
            ModelState.AddModelError("", "Mã không hợp lệ, đã hết hạn hoặc đã quá số lần thử.");
            return View(form);
        }
        TempData["Notice"] = "Đã đặt lại mật khẩu. Hãy đăng nhập.";
        return RedirectToAction("Login", "Login");
    }

    private static byte[] HashCode(int userId, string code)
    {
        var pepper = Environment.GetEnvironmentVariable("LAB5_OTP_PEPPER");
        if (string.IsNullOrWhiteSpace(pepper) || pepper.Length < 32)
            throw new InvalidOperationException("LAB5_OTP_PEPPER must contain at least 32 characters.");
        return HMACSHA256.HashData(Encoding.UTF8.GetBytes(pepper), Encoding.UTF8.GetBytes($"{userId}:{code}"));
    }

    private static async Task SendCode(string email, string code)
    {
        var host = Environment.GetEnvironmentVariable("LAB5_SMTP_HOST") ?? throw new InvalidOperationException("SMTP host missing.");
        var from = Environment.GetEnvironmentVariable("LAB5_SMTP_FROM") ?? throw new InvalidOperationException("SMTP sender missing.");
        var port = int.TryParse(Environment.GetEnvironmentVariable("LAB5_SMTP_PORT"), out var parsed) ? parsed : 25;
        using var client = new SmtpClient(host, port) { EnableSsl = Environment.GetEnvironmentVariable("LAB5_SMTP_TLS") == "true" };
        var username = Environment.GetEnvironmentVariable("LAB5_SMTP_USER");
        if (!string.IsNullOrEmpty(username))
            client.Credentials = new NetworkCredential(username, Environment.GetEnvironmentVariable("LAB5_SMTP_PASSWORD"));
        using var message = new MailMessage(from, email, "Mã đặt lại mật khẩu Net108Khai", $"Mã của bạn: {code}. Hết hạn sau 10 phút.");
        await client.SendMailAsync(message);
    }
}
