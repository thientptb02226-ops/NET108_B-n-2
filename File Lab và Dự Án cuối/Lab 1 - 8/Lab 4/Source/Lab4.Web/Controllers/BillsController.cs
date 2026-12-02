using System.Security.Claims;
using Lab3.Data;
using Lab4.Web.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace Lab4.Web.Controllers;

[Authorize(Policy = "EmployeeOrManager")]
public sealed class BillsController(BillDal bills, BillDetailDal details, DrinkDal drinks, UserDal users) : Controller
{
    public IActionResult Index() => View(bills.GetAll());

    public IActionResult Details(int id)
    {
        var bill = bills.GetById(id);
        if (bill is null) return NotFound();
        ViewBag.Lines = details.GetAll().Where(line => line.BillId == id).ToList();
        ViewBag.Creator = users.GetById(bill.UserId)?.FullName ?? $"#{bill.UserId}";
        ViewBag.DrinkNames = drinks.GetAll().ToDictionary(drink => drink.Id, drink => drink.Name);
        return View(bill);
    }

    public IActionResult Create()
    {
        LoadDrinks();
        return View(new SaleForm());
    }

    [HttpPost, ValidateAntiForgeryToken]
    public IActionResult Create(SaleForm form)
    {
        if (form.DrinkId > 0 && drinks.GetById(form.DrinkId) is not { Active: true })
            ModelState.AddModelError(nameof(form.DrinkId), "Sản phẩm không có sẵn.");
        if (!ModelState.IsValid) { LoadDrinks(); return View(form); }
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        try
        {
            var id = bills.CreateSale(userId, form.DrinkId, form.Quantity);
            return RedirectToAction(nameof(Details), new { id });
        }
        catch (SqlException ex) when (ex.Number is 50001 or 50002 or 547)
        {
            ModelState.AddModelError("", "Không thể tạo hóa đơn: sản phẩm không còn bán hoặc tổng tiền không hợp lệ.");
            LoadDrinks();
            return View(form);
        }
    }

    [Authorize(Policy = "ManagerOnly")]
    public IActionResult Edit(int id)
    {
        var bill = bills.GetById(id);
        return bill is null ? NotFound() : View(bill);
    }

    [HttpPost, ValidateAntiForgeryToken, Authorize(Policy = "ManagerOnly")]
    public IActionResult Edit(int id, string status)
    {
        if (status is not ("paid" or "cancelled")) return BadRequest();
        return bills.UpdateStatus(id, status) ? RedirectToAction(nameof(Details), new { id }) : BadRequest("Chỉ hóa đơn mới được đổi trạng thái.");
    }

    [Authorize(Policy = "ManagerOnly")]
    public IActionResult Delete(int id)
    {
        var bill = bills.GetById(id);
        return bill is null ? NotFound() : View(bill);
    }

    [HttpPost, ActionName("Delete"), ValidateAntiForgeryToken, Authorize(Policy = "ManagerOnly")]
    public IActionResult DeleteConfirmed(int id) => bills.DeleteNew(id)
        ? RedirectToAction(nameof(Index)) : BadRequest("Chỉ được xóa hóa đơn mới.");

    [Authorize(Policy = "ManagerOnly")]
    public IActionResult Statistics(DateOnly? from, DateOnly? to)
    {
        var start = from ?? DateOnly.FromDateTime(DateTime.Today.AddDays(-30));
        var end = to ?? DateOnly.FromDateTime(DateTime.Today);
        if (start > end) { ModelState.AddModelError("", "Ngày bắt đầu phải trước hoặc bằng ngày kết thúc."); return View(); }
        ViewBag.From = start;
        ViewBag.To = end;
        ViewBag.TopDrinks = bills.GetTopDrinks(start, end);
        ViewBag.RevenueByDate = bills.GetRevenueByDate(start, end);
        return View(bills.GetSalesSummary());
    }

    private void LoadDrinks() => ViewBag.Drinks = drinks.GetAll().Where(drink => drink.Active).ToList();
}
