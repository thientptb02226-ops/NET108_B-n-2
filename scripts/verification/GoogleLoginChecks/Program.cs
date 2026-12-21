using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;
using Net108Khai.Api.Features;
using Net108Khai.Api.Infrastructure;

void Check(bool condition, string message) { if (!condition) throw new Exception(message); }
var googleOptions = new GoogleOptions(); GoogleEmailTrust.Configure(googleOptions);
using (var payload = JsonDocument.Parse("""{"sub":"mapped-subject","email":"mapped@gmail.com","email_verified":true}"""))
{
    var identity = new ClaimsIdentity("Google");
    foreach (var action in googleOptions.ClaimActions) action.Run(payload.RootElement, identity, "Google");
    var principal = new ClaimsPrincipal(identity);
    Check(GoogleEmailTrust.CanConfirm("Google", principal, "mapped@gmail.com"), "Real Google claim mapping did not preserve email_verified.");
    Check(!GoogleEmailTrust.CanConfirm("Facebook", principal, "mapped@gmail.com") &&
        !GoogleEmailTrust.CanConfirm("Google", principal, "different@gmail.com"), "Google trust ignored provider/email binding.");
}
var database = "net108khai_oauthtest_" + Guid.NewGuid().ToString("N")[..12];
var connection = $"Server=(localdb)\\MSSQLLocalDB;Database={database};Integrated Security=True;TrustServerCertificate=True";
var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = "Development" });
builder.Logging.ClearProviders();
builder.WebHost.UseUrls("http://127.0.0.1:0");
builder.Configuration["Frontend:AuthCallbackUrl"] = "http://localhost:3000/auth/callback";
builder.Services.AddDbContext<CommerceDbContext>(o => o.UseSqlServer(connection));
builder.Services.AddAuthentication(IdentityConstants.BearerScheme).AddBearerToken(IdentityConstants.BearerScheme).AddCookie("ExternalCookie");
builder.Services.AddAuthorization();
builder.Services.AddSingleton<EmailCodeService>();
builder.Services.AddIdentityCore<CommerceUser>(o => { o.SignIn.RequireConfirmedEmail = true; o.User.RequireUniqueEmail = true; })
    .AddRoles<IdentityRole>().AddEntityFrameworkStores<CommerceDbContext>().AddApiEndpoints();
var sender = new CaptureEmail();
builder.Services.AddSingleton<IEmailSender<CommerceUser>>(sender);
builder.Services.AddRateLimiter(o => o.AddFixedWindowLimiter("auth", l => { l.PermitLimit = 200; l.Window = TimeSpan.FromMinutes(1); }));
var app = builder.Build();
app.UseAuthentication(); app.UseAuthorization(); app.UseRateLimiter();
app.MapGroup("/api/v1/auth").MapIdentityApi<CommerceUser>();
app.MapAccountEndpoints();
// Test host only: inject fixture provider tickets through the real protected ExternalCookie scheme.
var profiles = new Dictionary<string, (string Scheme, string Subject, string Email, bool? Verified, string? Domain)>();
app.MapPost("/fixture-session/{key}", async (string key, Microsoft.AspNetCore.Http.HttpContext context) =>
{
    if (!profiles.TryGetValue(key, out var p)) { context.Response.StatusCode = 404; return; }
    var claims = new List<Claim> { new(ClaimTypes.NameIdentifier, p.Subject), new(ClaimTypes.Email, p.Email) };
    if (p.Verified is { } verified) claims.Add(new("urn:net108:google:email_verified", verified ? "true" : "false"));
    if (p.Domain is not null) claims.Add(new("urn:net108:google:hosted_domain", p.Domain));
    var properties = new AuthenticationProperties(); properties.Items["provider"] = p.Scheme;
    await context.SignInAsync("ExternalCookie", new ClaimsPrincipal(new ClaimsIdentity(claims, p.Scheme)), properties);
});
using var handler = new HttpClientHandler { AllowAutoRedirect = false, CookieContainer = new CookieContainer() };
using var client = new HttpClient(handler);
try
{
    await using (var scope = app.Services.CreateAsyncScope()) await scope.ServiceProvider.GetRequiredService<CommerceDbContext>().Database.MigrateAsync();
    await app.StartAsync(); client.BaseAddress = new Uri(app.Urls.Single());
    async Task<Uri> Callback(string key, string scheme, string subject, string email, bool? verified, string? domain = null)
    {
        profiles[key] = (scheme, subject, email, verified, domain);
        var session = await client.PostAsync("/fixture-session/" + key, null); session.EnsureSuccessStatusCode();
        var response = await client.GetAsync("/api/v1/auth/external/" + scheme.ToLowerInvariant() + "/callback");
        Check(response.StatusCode == HttpStatusCode.Redirect && response.Headers.Location is not null, "Expected a frontend callback redirect.");
        return response.Headers.Location!;
    }
    async Task<string> NewCode(string key, string email)
    {
        var before = sender.Confirmations;
        var location = await Callback(key, "Google", key, email, true);
        var query = QueryHelpers.ParseQuery(location.Query);
        Check(query.TryGetValue("code", out var code) && !string.IsNullOrEmpty(code), "Verified Gmail must sign in directly without an email OTP.");
        Check(sender.Confirmations == before, "Verified Gmail unexpectedly sent an OTP.");
        return code.ToString();
    }
    var gmail = "google-fixture-" + Guid.NewGuid().ToString("N") + "@gmail.com";
    var firstCode = await NewCode("first", gmail);
    var exchange = await client.PostAsJsonAsync("/api/v1/auth/external/exchange", new { code = firstCode });
    Check(exchange.IsSuccessStatusCode, "Google exchange failed.");
    var tokens = await exchange.Content.ReadFromJsonAsync<JsonElement>();
    Check(tokens.GetProperty("accessToken").GetString() is { Length: > 0 }, "No bearer token was issued.");
    var replay = await client.PostAsJsonAsync("/api/v1/auth/external/exchange", new { code = firstCode });
    Check(replay.StatusCode == HttpStatusCode.BadRequest, "Google exchange ticket was reusable.");

    await using (var scope = app.Services.CreateAsyncScope())
    {
        var users = scope.ServiceProvider.GetRequiredService<UserManager<CommerceUser>>();
        var user = (await users.FindByEmailAsync(gmail))!;
        Check(user.EmailConfirmed && user.PasswordHash is null && (await users.GetLoginsAsync(user)).Single().ProviderKey == "first", "Google identity was not stored correctly.");
        user.EmailConfirmed = false; Check((await users.UpdateAsync(user)).Succeeded, "Could not prepare pending Google fixture.");
    }
    await NewCode("first", gmail); // Existing pending Google accounts should no longer be trapped behind OTP.

    foreach (var p in new[] {
        (Key:"unverified", Scheme:"Google", Email:"unverified@gmail.com", Verified:(bool?)false, Domain:(string?)null),
        (Key:"missing", Scheme:"Google", Email:"missing@gmail.com", Verified:(bool?)null, Domain:(string?)null),
        (Key:"third-party", Scheme:"Google", Email:"owner@example.test", Verified:(bool?)true, Domain:(string?)null),
        (Key:"facebook", Scheme:"Facebook", Email:"facebook@gmail.com", Verified:(bool?)true, Domain:(string?)null) })
    {
        var before = sender.Confirmations;
        var location = await Callback(p.Key, p.Scheme, p.Key, p.Email, p.Verified, p.Domain);
        var query = QueryHelpers.ParseQuery(location.Query);
        Check(query["status"] == "verify_email" && !query.ContainsKey("code") && sender.Confirmations == before + 1, "Untrusted provider/email bypassed verification: " + p.Key);
    }
    var workspace = await Callback("workspace", "Google", "workspace", "member@workspace.example.test", true, "workspace.example.test");
    Check(QueryHelpers.ParseQuery(workspace.Query).ContainsKey("code"), "Verified Google Workspace email required an unnecessary OTP.");

    var passwordEmail = "password-fixture@example.test";
    var count = sender.Confirmations;
    var registration = await client.PostAsJsonAsync("/api/v1/auth/register", new { email = passwordEmail, password = "FixturePassword!123" });
    Check(registration.IsSuccessStatusCode && sender.Confirmations == count + 1, "Password registration no longer sends a confirmation email.");
    var login = await client.PostAsJsonAsync("/api/v1/auth/login", new { email = passwordEmail, password = "FixturePassword!123" });
    Check(login.StatusCode == HttpStatusCode.Unauthorized, "Unconfirmed password registration could sign in.");
    var collision = await Callback("collision", "Google", "collision", passwordEmail, true, "example.test");
    Check(QueryHelpers.ParseQuery(collision.Query)["error"] == "account_exists_use_password", "Google silently linked an existing password account.");

    var mismatch = await Callback("first", "Google", "first", "another@gmail.com", true);
    Check(QueryHelpers.ParseQuery(mismatch.Query)["error"] == "provider_email_mismatch", "A changed provider email confirmed the wrong local address.");
    await using (var scope = app.Services.CreateAsyncScope())
    {
        var users = scope.ServiceProvider.GetRequiredService<UserManager<CommerceUser>>();
        var user = (await users.FindByEmailAsync(gmail))!;
        user.EmailConfirmed = false; user.LockoutEnabled = true; user.LockoutEnd = DateTimeOffset.UtcNow.AddHours(1);
        Check((await users.UpdateAsync(user)).Succeeded, "Could not prepare locked fixture.");
    }
    var locked = await Callback("first", "Google", "first", gmail, true);
    Check(QueryHelpers.ParseQuery(locked.Query)["error"] == "account_locked", "Google bypassed account lockout.");
    await using (var scope = app.Services.CreateAsyncScope())
        Check(!(await scope.ServiceProvider.GetRequiredService<UserManager<CommerceUser>>().FindByEmailAsync(gmail))!.EmailConfirmed,
            "Locked Google account was modified before rejecting login.");
    var missingSession = await client.GetAsync("/api/v1/auth/external/google/callback");
    Check(QueryHelpers.ParseQuery(missingSession.Headers.Location!.Query)["error"] == "external_auth_failed", "Missing external cookie was accepted.");
    Console.WriteLine("PASS: verified Gmail/Workspace direct sign-in and pending-account recovery; protected provider cookie, one-time exchange, email mismatch/collision/lockout guards; unverified/third-party/Facebook and password registration still require confirmation.");
}
finally
{
    await app.StopAsync(); await app.DisposeAsync(); SqlConnection.ClearAllPools();
    if (!System.Text.RegularExpressions.Regex.IsMatch(database, "^net108khai_oauthtest_[a-f0-9]{12}$")) throw new Exception("Unexpected fixture DB name.");
    await using var sql = new SqlConnection("Server=(localdb)\\MSSQLLocalDB;Database=master;Integrated Security=True;TrustServerCertificate=True");
    await sql.OpenAsync(); await using var command = sql.CreateCommand();
    command.CommandText = $"IF DB_ID(N'{database}') IS NOT NULL BEGIN ALTER DATABASE [{database}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [{database}] END";
    await command.ExecuteNonQueryAsync();
}

sealed class CaptureEmail : IEmailSender<CommerceUser>
{
    public int Confirmations { get; private set; }
    public Task SendConfirmationLinkAsync(CommerceUser user, string email, string link) { Confirmations++; return Task.CompletedTask; }
    public Task SendPasswordResetLinkAsync(CommerceUser user, string email, string link) => Task.CompletedTask;
    public Task SendPasswordResetCodeAsync(CommerceUser user, string email, string code) => Task.CompletedTask;
}
