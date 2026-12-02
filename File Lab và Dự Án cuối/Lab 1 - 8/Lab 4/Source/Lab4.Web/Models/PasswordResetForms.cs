using System.ComponentModel.DataAnnotations;

namespace Lab4.Web.Models;

public sealed class ForgotPasswordForm
{
    [Required, EmailAddress] public string Email { get; set; } = "";
}

public sealed class ResetPasswordForm
{
    [Required, EmailAddress] public string Email { get; set; } = "";
    [Required, RegularExpression(@"^\d{6}$", ErrorMessage = "Mã gồm 6 chữ số.")]
    public string Code { get; set; } = "";
    [Required, MinLength(12), DataType(DataType.Password)] public string NewPassword { get; set; } = "";
}
