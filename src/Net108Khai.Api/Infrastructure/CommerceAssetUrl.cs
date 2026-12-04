namespace Net108Khai.Api.Infrastructure;

public static class CommerceAssetUrl
{
    public static bool Valid(string? url) => url is { Length: > 0 and <= 500 } &&
        !url.Any(char.IsControl) && !url.Contains('\\') && !url.Any(char.IsWhiteSpace) &&
        ((url.StartsWith('/') && !url.StartsWith("//") && !url.Contains("..") &&
            !url.Contains('%') && !url.Contains(':')) ||
         (Uri.TryCreate(url, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps &&
            string.IsNullOrEmpty(uri.UserInfo)));

    public static bool ValidImage(string? url) => Valid(url) &&
        (!url!.StartsWith('/') || url.StartsWith("/assets/", StringComparison.Ordinal) ||
            System.Text.RegularExpressions.Regex.IsMatch(url, @"\A/api/v1/product-assets/[a-f0-9]{64}\.(png|jpg|webp)\z"));

    public static bool ValidModel(string? url) => string.IsNullOrEmpty(url) ||
        (!url.StartsWith("/assets/models/demo-", StringComparison.OrdinalIgnoreCase) &&
         System.Text.RegularExpressions.Regex.IsMatch(url,
             @"\A(?:/assets/models/[A-Za-z0-9_-]+|/assets/store-models/models/[A-Za-z0-9_-]+|/api/v1/product-assets/[a-f0-9]{64})\.glb\z"));
}
