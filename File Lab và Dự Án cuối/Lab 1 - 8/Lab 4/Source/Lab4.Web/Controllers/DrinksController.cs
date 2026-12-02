using Lab3.Data;
using Lab3.Entities;
using Lab4.Web.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace Lab4.Web.Controllers;

[Authorize(Policy = "EmployeeOrManager")]
public sealed class DrinksController(DrinkDal drinks, CategoryDal categories) : Controller
{
    public IActionResult Index(int? categoryId, string? name)
    {
        ViewBag.Categories = categories.GetAll();
        ViewBag.CategoryId = categoryId;
        ViewBag.Name = name;
        return View(drinks.Search(categoryId, name));
    }

    public IActionResult Details(int id)
    {
        var drink = drinks.GetById(id);
        return drink is null ? NotFound() : View(drink);
    }

    [Authorize(Policy = "ManagerOnly")]
    public IActionResult Create()
    {
        LoadCategories();
        return View(new DrinkForm());
    }

    [HttpPost, ValidateAntiForgeryToken, Authorize(Policy = "ManagerOnly")]
    public IActionResult Create(DrinkForm form)
    {
        Validate(form);
        if (!ModelState.IsValid) { LoadCategories(); return View(form); }
        var id = drinks.Insert(ToEntity(0, form));
        return RedirectToAction(nameof(Details), new { id });
    }

    [Authorize(Policy = "ManagerOnly")]
    public IActionResult Edit(int id)
    {
        var drink = drinks.GetById(id);
        if (drink is null) return NotFound();
        LoadCategories();
        return View(new DrinkForm { CategoryId = drink.CategoryId, Name = drink.Name, Price = drink.Price,
            Image = drink.Image, Description = drink.Description, Active = drink.Active });
    }

    [HttpPost, ValidateAntiForgeryToken, Authorize(Policy = "ManagerOnly")]
    public IActionResult Edit(int id, DrinkForm form)
    {
        Validate(form);
        if (!ModelState.IsValid) { LoadCategories(); return View(form); }
        return drinks.Update(ToEntity(id, form)) ? RedirectToAction(nameof(Details), new { id }) : NotFound();
    }

    [Authorize(Policy = "ManagerOnly")]
    public IActionResult Delete(int id)
    {
        var drink = drinks.GetById(id);
        return drink is null ? NotFound() : View(drink);
    }

    [HttpPost, ActionName("Delete"), ValidateAntiForgeryToken, Authorize(Policy = "ManagerOnly")]
    public IActionResult DeleteConfirmed(int id)
    {
        try { return drinks.Delete(id) ? RedirectToAction(nameof(Index)) : NotFound(); }
        catch (SqlException ex) when (ex.Number == 547)
        {
            ModelState.AddModelError("", "Sản phẩm đã có trong hóa đơn, không thể xóa. Hãy chuyển sang trạng thái ẩn.");
            var drink = drinks.GetById(id);
            return drink is null ? NotFound() : View("Delete", drink);
        }
    }

    private void Validate(DrinkForm form)
    {
        if (string.IsNullOrWhiteSpace(form.Name)) ModelState.AddModelError(nameof(form.Name), "Nhập tên sản phẩm.");
        if (form.CategoryId > 0 && categories.GetById(form.CategoryId) is null)
            ModelState.AddModelError(nameof(form.CategoryId), "Danh mục không tồn tại.");
    }

    private void LoadCategories() => ViewBag.Categories = categories.GetAll();
    private static Drink ToEntity(int id, DrinkForm form) => new(id, form.CategoryId, form.Name.Trim(),
        form.Price, string.IsNullOrWhiteSpace(form.Image) ? null : form.Image.Trim(),
        string.IsNullOrWhiteSpace(form.Description) ? null : form.Description.Trim(), form.Active);
}
