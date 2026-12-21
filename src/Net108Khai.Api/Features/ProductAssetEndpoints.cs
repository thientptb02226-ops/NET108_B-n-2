using System.Buffers.Binary;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc;

namespace Net108Khai.Api.Features;

public static class ProductAssetEndpoints
{
    public const int MaxModelBytes = 20 * 1024 * 1024;
    public const int MaxImageBytes = 5 * 1024 * 1024;
    private static readonly Regex FileName = new(@"\A[a-f0-9]{64}\.(png|jpg|webp|glb)\z", RegexOptions.CultureInvariant);

    public static void MapProductAssetEndpoints(this WebApplication app)
    {
        app.MapPost("/api/v1/admin/product-assets", Upload)
            .RequireAuthorization(policy => policy.RequireRole("Admin", "CatalogManager"))
            .RequireRateLimiting("account")
            .WithMetadata(new RequestSizeLimitAttribute(MaxModelBytes + 65536));
        app.MapGet("/api/v1/product-assets/{name}", Download);
    }

    private static string Root(IConfiguration configuration, IWebHostEnvironment environment) =>
        configuration["ProductAssets:RootPath"] ?? Path.Combine(environment.ContentRootPath, "App_Data", "product-assets");

    private static async Task<IResult> Upload(HttpRequest request, IConfiguration configuration,
        IWebHostEnvironment environment, CancellationToken ct)
    {
        if (request.ContentLength > MaxModelBytes + 65536) return Error(413, "upload_too_large", "File vượt quá giới hạn tải lên.");
        if (!request.HasFormContentType) return Error(400, "invalid_upload", "Chọn một file ảnh hoặc model GLB.");
        IFormCollection form;
        try { form = await request.ReadFormAsync(ct); }
        catch (InvalidDataException) { return Error(413, "upload_too_large", "File vượt quá giới hạn tải lên."); }
        catch (BadHttpRequestException) { return Error(400, "invalid_upload", "Không đọc được file tải lên."); }
        if (form.Files.Count != 1 || form.Files[0].Name != "file") return Error(400, "invalid_upload", "Mỗi lần chọn một file.");
        var file = form.Files[0];
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (extension == ".jpeg") extension = ".jpg";
        if (extension is not (".png" or ".jpg" or ".webp" or ".glb"))
            return Error(400, "unsupported_asset", "Chỉ nhận ảnh PNG, JPG, WebP hoặc model .glb.");
        var limit = extension == ".glb" ? MaxModelBytes : MaxImageBytes;
        if (file.Length <= 0 || file.Length > limit)
            return Error(413, "upload_too_large", extension == ".glb" ? "Model tối đa 20 MB." : "Ảnh tối đa 5 MB.");
        await using var stream = new MemoryStream((int)file.Length);
        await file.CopyToAsync(stream, ct);
        var bytes = stream.ToArray();
        if (!ValidContent(extension, bytes)) return Error(400, "invalid_asset", "File không đúng định dạng, bị hỏng hoặc GLB còn tham chiếu file bên ngoài.");
        var name = Convert.ToHexStringLower(SHA256.HashData(bytes)) + extension;
        var root = Root(configuration, environment);
        Directory.CreateDirectory(root);
        var destination = Path.Combine(root, name);
        if (!File.Exists(destination))
        {
            var temporary = Path.Combine(root, $"{Guid.NewGuid():N}.tmp");
            try
            {
                await File.WriteAllBytesAsync(temporary, bytes, ct);
                try { File.Move(temporary, destination, overwrite: false); }
                catch (IOException) when (File.Exists(destination)) { /* Identical concurrent upload. */ }
            }
            finally { if (File.Exists(temporary)) File.Delete(temporary); }
        }
        return Results.Ok(new { url = $"/api/v1/product-assets/{name}", kind = extension == ".glb" ? "model" : "image", size = bytes.Length });
    }

    private static IResult Download(string name, HttpResponse response, IConfiguration configuration, IWebHostEnvironment environment)
    {
        if (!FileName.IsMatch(name)) return Results.NotFound();
        var path = Path.Combine(Root(configuration, environment), name);
        if (!File.Exists(path)) return Results.NotFound();
        response.Headers.XContentTypeOptions = "nosniff";
        response.Headers.CacheControl = "public,max-age=31536000,immutable";
        return Results.File(path, Path.GetExtension(name) switch
        {
            ".png" => "image/png", ".jpg" => "image/jpeg", ".webp" => "image/webp", _ => "model/gltf-binary"
        }, enableRangeProcessing: true);
    }

    public static bool ValidContent(string extension, byte[] bytes)
    {
        var span = bytes.AsSpan();
        if (extension == ".png") return bytes.Length >= 24 && span[..8].SequenceEqual(new byte[] {137,80,78,71,13,10,26,10}) && span.Slice(12,4).SequenceEqual("IHDR"u8);
        if (extension == ".jpg") return bytes.Length >= 4 && bytes[0] == 255 && bytes[1] == 216 && bytes[2] == 255 && bytes[^2] == 255 && bytes[^1] == 217;
        if (extension == ".webp") return bytes.Length >= 16 && span[..4].SequenceEqual("RIFF"u8) && span.Slice(8,4).SequenceEqual("WEBP"u8) && BinaryPrimitives.ReadUInt32LittleEndian(span.Slice(4,4)) == bytes.Length - 8;
        if (extension != ".glb" || bytes.Length < 28 || !span[..4].SequenceEqual("glTF"u8) ||
            BinaryPrimitives.ReadUInt32LittleEndian(span.Slice(4,4)) != 2 ||
            BinaryPrimitives.ReadUInt32LittleEndian(span.Slice(8,4)) != bytes.Length) return false;
        var jsonLength = BinaryPrimitives.ReadUInt32LittleEndian(span.Slice(12,4));
        if (jsonLength > 4 * 1024 * 1024 || jsonLength % 4 != 0 || 20L + jsonLength + 8 > bytes.Length || !span.Slice(16,4).SequenceEqual("JSON"u8)) return false;
        try
        {
            using var document = JsonDocument.Parse(bytes.AsMemory(20, (int)jsonLength));
            var root = document.RootElement;
            if (root.GetProperty("asset").GetProperty("version").GetString() != "2.0" || root.GetProperty("meshes").GetArrayLength() == 0) return false;
            var offset = 20 + (int)jsonLength;
            var binLength = BinaryPrimitives.ReadUInt32LittleEndian(span.Slice(offset,4));
            if (binLength % 4 != 0 || offset + 8L + binLength != bytes.Length || !span.Slice(offset+4,4).SequenceEqual("BIN\0"u8)) return false;
            var buffers = root.GetProperty("buffers");
            if (buffers.GetArrayLength() != 1 || buffers[0].TryGetProperty("uri", out _) || buffers[0].GetProperty("byteLength").GetInt64() > binLength) return false;
            if (root.TryGetProperty("images", out var images) && images.EnumerateArray().Any(image => image.TryGetProperty("uri", out _))) return false;
            return true;
        }
        catch (Exception error) when (error is JsonException or KeyNotFoundException or InvalidOperationException or FormatException or OverflowException) { return false; }
    }

    private static IResult Error(int status, string code, string message) => Results.Json(new { code, message }, statusCode: status);
}
