using System.ComponentModel.DataAnnotations;

namespace Lab4.Web.Models;

public sealed class EmployeeForm
{
    [Required, EmailAddress, MaxLength(100)] public string Email { get; set; } = "";
    [Required, MaxLength(60)] public string FullName { get; set; } = "";
    [RegularExpression(@"^\d{10}$", ErrorMessage = "Số điện thoại cần có 10 chữ số.")]
    public string? Phone { get; set; }
    public bool IsManager { get; set; }
    public bool Active { get; set; } = true;
    [MinLength(12), DataType(DataType.Password)] public string? NewPassword { get; set; }
}
