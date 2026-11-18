using System.ComponentModel.DataAnnotations;

namespace Lab4.Web.Models;

public sealed class DrinkForm
{
    [Range(1, int.MaxValue, ErrorMessage = "Chọn danh mục.")]
    public int CategoryId { get; set; }

    [Required(ErrorMessage = "Nhập tên sản phẩm.")]
    [StringLength(250)]
    public string Name { get; set; } = "";

    [Range(0, int.MaxValue, ErrorMessage = "Giá không được âm.")]
    public int Price { get; set; }

    [StringLength(250)]
    public string? Image { get; set; }

    public string? Description { get; set; }
    public bool Active { get; set; } = true;
}
