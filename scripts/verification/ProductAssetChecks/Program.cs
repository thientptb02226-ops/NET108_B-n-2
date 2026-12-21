using System.Buffers.Binary;
using System.Net;
using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting.Server;
using Microsoft.AspNetCore.Hosting.Server.Features;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;
using Net108Khai.Api.Features;
using Net108Khai.Api.Infrastructure;

var repository = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../../"));
if (!File.Exists(Path.Combine(repository, "AGENTS.md"))) repository = Directory.GetCurrentDirectory();
var testRoot = Path.Combine(repository, ".artifacts", "product-assets-" + Guid.NewGuid().ToString("N"));
var builder = WebApplication.CreateBuilder();
builder.Logging.ClearProviders();
builder.WebHost.UseUrls("http://127.0.0.1:0");
builder.Configuration["ProductAssets:RootPath"] = testRoot;
builder.Services.AddAuthentication("test").AddScheme<AuthenticationSchemeOptions, TestAuth>("test", _ => { });
builder.Services.AddAuthorization();
builder.Services.AddRateLimiter(options => options.AddFixedWindowLimiter("account", limiter =>
{ limiter.PermitLimit = 100; limiter.Window = TimeSpan.FromMinutes(1); }));
await using var app = builder.Build();
app.UseAuthentication(); app.UseRateLimiter(); app.UseAuthorization(); app.MapProductAssetEndpoints();
await app.StartAsync();
var address = app.Services.GetRequiredService<IServer>().Features.Get<IServerAddressesFeature>()!.Addresses.Single();
using var client = new HttpClient { BaseAddress = new Uri(address) };
void Check(bool condition, string message) { if (!condition) throw new Exception(message); }
async Task<HttpResponseMessage> Upload(byte[] bytes, string name, string? role = "Admin")
{
    using var body = new MultipartFormDataContent(); body.Add(new ByteArrayContent(bytes), "file", name);
    using var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/product-assets") { Content = body };
    if (role is not null) request.Headers.Add("X-Test-Role", role);
    return await client.SendAsync(request);
}
try
{
    var glb = File.ReadAllBytes(Path.Combine(repository, "Chatbot-Frontend/public/assets/models/pastel_pen_blue.glb"));
    var image = File.ReadAllBytes(Path.Combine(repository, "Chatbot-Frontend/public/assets/models/pastel_pen_blue.png"));
    Check((await Upload(glb, "pen.glb", null)).StatusCode == HttpStatusCode.Unauthorized, "Anonymous upload must return 401");
    Check((await Upload(glb, "pen.glb", "Customer")).StatusCode == HttpStatusCode.Forbidden, "Customer upload must return 403");
    var upload = await Upload(glb, "../../pen.glb"); Check(upload.IsSuccessStatusCode, "Admin GLB upload");
    var saved = JsonDocument.Parse(await upload.Content.ReadAsStringAsync()).RootElement;
    var url = saved.GetProperty("url").GetString()!;
    Check(CommerceAssetUrl.ValidModel(url), "Uploaded model URL must pass product save validation");
    var downloaded = await client.GetAsync(url);
    Check(downloaded.Content.Headers.ContentType!.MediaType == "model/gltf-binary", "Model MIME");
    Check((await downloaded.Content.ReadAsByteArrayAsync()).SequenceEqual(glb), "Stored GLB bytes unchanged");
    Check(downloaded.Headers.GetValues("X-Content-Type-Options").Single() == "nosniff", "Download nosniff");
    using var range = new HttpRequestMessage(HttpMethod.Get, url); range.Headers.Range = new RangeHeaderValue(0, 3);
    var partial = await client.SendAsync(range); Check(partial.StatusCode == HttpStatusCode.PartialContent, "Range download");
    var repeated = await Upload(glb, "pen.glb", "CatalogManager");
    Check(JsonDocument.Parse(await repeated.Content.ReadAsStringAsync()).RootElement.GetProperty("url").GetString() == url, "Duplicate upload is idempotent");
    var uploadedImage = await Upload(image, "photo.png"); Check(uploadedImage.IsSuccessStatusCode, "Image upload");
    var imageUrl = JsonDocument.Parse(await uploadedImage.Content.ReadAsStringAsync()).RootElement.GetProperty("url").GetString()!;
    Check(CommerceAssetUrl.ValidImage(imageUrl), "Uploaded image URL must pass save validation");
    Check((await client.GetByteArrayAsync(imageUrl)).SequenceEqual(image), "Image download");
    Check((await Upload(image, "photo.svg")).StatusCode == HttpStatusCode.BadRequest, "SVG not accepted");
    Check((await Upload(image, "fake.glb")).StatusCode == HttpStatusCode.BadRequest, "Spoofed extension rejected");
    Check((await Upload(new byte[0], "empty.png")).StatusCode == HttpStatusCode.RequestEntityTooLarge, "Empty file rejected");
    Check((await Upload(new byte[ProductAssetEndpoints.MaxImageBytes + 1], "large.png")).StatusCode == HttpStatusCode.RequestEntityTooLarge, "Large image rejected");
    Check((await Upload(new byte[ProductAssetEndpoints.MaxModelBytes + 1], "large.glb")).StatusCode == HttpStatusCode.RequestEntityTooLarge, "Large GLB rejected");
    var jsonLength = (int)BinaryPrimitives.ReadUInt32LittleEndian(glb.AsSpan(12,4));
    var json = JsonNode.Parse(glb.AsSpan(20,jsonLength))!; json["buffers"]![0]!["uri"] = "https://example.test/external.bin";
    var jsonBytes = System.Text.Encoding.UTF8.GetBytes(json.ToJsonString());
    var paddedLength = (jsonBytes.Length + 3) / 4 * 4;
    var bin = glb.AsSpan(20+jsonLength).ToArray(); var external = new byte[20+paddedLength+bin.Length];
    glb.AsSpan(0,20).CopyTo(external); BinaryPrimitives.WriteUInt32LittleEndian(external.AsSpan(8,4),(uint)external.Length);
    BinaryPrimitives.WriteUInt32LittleEndian(external.AsSpan(12,4),(uint)paddedLength);
    external.AsSpan(20,paddedLength).Fill(32); jsonBytes.CopyTo(external,20); bin.CopyTo(external,20+paddedLength);
    Check((await Upload(external,"external.glb")).StatusCode == HttpStatusCode.BadRequest, "GLB external resources rejected");
    Check((await client.GetAsync("/api/v1/product-assets/anything.txt")).StatusCode == HttpStatusCode.NotFound, "Unregistered paths rejected");
    Check(!CommerceAssetUrl.ValidModel("/api/v1/product-assets/../secret.glb"), "Model traversal rejected");
    Check(!CommerceAssetUrl.ValidImage("/api/v1/product-assets/anything.svg"), "Image traversal/type restriction");
    Check(Directory.GetFiles(testRoot).Length == 2, "Only two valid deduplicated files stored");
    Console.WriteLine("PASS: real HTTP upload/download, 401/403, Admin/CatalogManager, MIME/ranges, exact bytes, duplicate, invalid types, spoofing, empty/oversized files, external GLB rejection and product URL validators.");
}
finally
{
    await app.StopAsync();
    var boundary = Path.GetFullPath(Path.Combine(repository,".artifacts")) + Path.DirectorySeparatorChar;
    if (Directory.Exists(testRoot) && Path.GetFullPath(testRoot).StartsWith(boundary,StringComparison.OrdinalIgnoreCase)) Directory.Delete(testRoot,true);
}

sealed class TestAuth(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
    : AuthenticationHandler<AuthenticationSchemeOptions>(options,logger,encoder)
{
    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var role = Request.Headers["X-Test-Role"].ToString();
        if (role.Length == 0) return Task.FromResult(AuthenticateResult.NoResult());
        var user = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier,"test-user"),new Claim(ClaimTypes.Role,role)],"test"));
        return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(user,"test")));
    }
}
