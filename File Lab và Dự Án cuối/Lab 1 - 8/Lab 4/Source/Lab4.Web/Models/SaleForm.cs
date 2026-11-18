using System.ComponentModel.DataAnnotations;

namespace Lab4.Web.Models;

public sealed class SaleForm
{
    [Range(1, int.MaxValue, ErrorMessage = "Chọn sản phẩm.")]
    public int DrinkId { get; set; }

    [Range(1, 1000, ErrorMessage = "Số lượng phải từ 1 đến 1000.")]
    public int Quantity { get; set; } = 1;
}
