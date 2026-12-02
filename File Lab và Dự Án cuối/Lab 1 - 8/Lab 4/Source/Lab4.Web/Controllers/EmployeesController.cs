using System.Security.Claims;
using Lab3.Data;
using Lab3.Entities;
using Lab4.Web.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace Lab4.Web.Controllers;

[Authorize(Policy = "ManagerOnly")]
public sealed class EmployeesController(UserDal users) : Controller
{
    public IActionResult Index() => View(users.GetAll());

    public IActionResult Create() => View("Form", new EmployeeForm());

    [HttpPost, ValidateAntiForgeryToken]
    public IActionResult Create(EmployeeForm form)
    {
        Validate(form, true);
        if (!ModelState.IsValid) return View("Form", form);
        var draft = ToUser(0, form, "");
        try
        {
            users.Insert(draft with { Password = new PasswordHasher<User>().HashPassword(draft, form.NewPassword!) });
            return RedirectToAction(nameof(Index));
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627)
        {
            ModelState.AddModelError(nameof(form.Email), "Email đã được sử dụng.");
            return View("Form", form);
        }
    }

    public IActionResult Edit(int id)
    {
        var user = users.GetById(id);
        return user is null ? NotFound() : View("Form", new EmployeeForm
        { Email = user.Email, FullName = user.FullName, Phone = user.Phone,
          IsManager = user.Role, Active = user.Active });
    }

    [HttpPost, ValidateAntiForgeryToken]
    public IActionResult Edit(int id, EmployeeForm form)
    {
        var current = users.GetById(id);
        if (current is null) return NotFound();
        Validate(form, false);
        if (id.ToString() == User.FindFirstValue(ClaimTypes.NameIdentifier) && (!form.Active || !form.IsManager))
            ModelState.AddModelError("", "Không thể tự khóa tài khoản hoặc bỏ quyền quản lý của chính mình.");
        if (!ModelState.IsValid) return View("Form", form);
        var updated = ToUser(id, form, current.Password);
        if (!string.IsNullOrEmpty(form.NewPassword))
            updated = updated with { Password = new PasswordHasher<User>().HashPassword(updated, form.NewPassword) };
        try { users.Update(updated); return RedirectToAction(nameof(Index)); }
        catch (SqlException ex) when (ex.Number is 2601 or 2627)
        {
            ModelState.AddModelError(nameof(form.Email), "Email đã được sử dụng.");
            return View("Form", form);
        }
    }

    [HttpPost, ValidateAntiForgeryToken]
    public IActionResult Deactivate(int id)
    {
        if (id.ToString() == User.FindFirstValue(ClaimTypes.NameIdentifier)) return BadRequest();
        var user = users.GetById(id);
        if (user is null) return NotFound();
        users.Update(user with { Active = false });
        return RedirectToAction(nameof(Index));
    }

    private void Validate(EmployeeForm form, bool create)
    {
        if (create && string.IsNullOrWhiteSpace(form.NewPassword))
            ModelState.AddModelError(nameof(form.NewPassword), "Cần nhập mật khẩu ban đầu.");
        if (!string.IsNullOrWhiteSpace(form.NewPassword) &&
            (!form.NewPassword.Any(char.IsUpper) || !form.NewPassword.Any(char.IsLower) || !form.NewPassword.Any(char.IsDigit)))
            ModelState.AddModelError(nameof(form.NewPassword), "Mật khẩu cần chữ hoa, chữ thường và chữ số.");
    }
    private static User ToUser(int id, EmployeeForm form, string hash) =>
        new(id, form.Email.Trim(), hash, form.FullName.Trim(), form.Phone?.Trim(), form.IsManager, form.Active);
}
