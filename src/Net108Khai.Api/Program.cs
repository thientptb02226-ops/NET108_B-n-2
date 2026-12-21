using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using System.Security.Cryptography.X509Certificates;
using System.Net;
using System.Net.Mail;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;
using Net108Khai.Api.Features;
using Net108Khai.Api.Infrastructure;

var builder = WebApplication.CreateBuilder(args);
var trustedProxies = builder.Configuration.GetSection("ReverseProxy:KnownProxies").Get<string[]>() ?? [];
var trustedNetworks = builder.Configuration.GetSection("ReverseProxy:KnownNetworks").Get<string[]>() ?? [];
if (trustedProxies.Length > 0 || trustedNetworks.Length > 0)
{
    builder.Services.Configure<ForwardedHeadersOptions>(options =>
    {
        options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedHost;
        options.ForwardLimit = 2;
        foreach (var proxy in trustedProxies)
        {
            if (!IPAddress.TryParse(proxy, out var address))
                throw new InvalidOperationException($"Invalid trusted proxy address: {proxy}");
            options.KnownProxies.Add(address);
        }
        foreach (var cidr in trustedNetworks)
        {
            if (!System.Net.IPNetwork.TryParse(cidr, out var network))
                throw new InvalidOperationException($"Invalid trusted proxy network CIDR: {cidr}");
            options.KnownIPNetworks.Add(network);
        }
    });
}
var connectionString = builder.Configuration.GetConnectionString("Commerce")
    ?? throw new InvalidOperationException("ConnectionStrings:Commerce is required.");
var keyPath = builder.Configuration["DataProtection:KeyPath"]
    ?? (builder.Environment.IsDevelopment() ? ".artifacts/keys" : throw new InvalidOperationException("Production requires DataProtection:KeyPath."));
Directory.CreateDirectory(keyPath);
var protection = builder.Services.AddDataProtection().SetApplicationName("Net108Khai.Commerce")
    .PersistKeysToFileSystem(new DirectoryInfo(keyPath));
if (!builder.Environment.IsDevelopment())
{
    var certificatePath = builder.Configuration["DataProtection:CertificatePath"];
    var certificatePassword = builder.Configuration["DataProtection:CertificatePassword"];
    if (string.IsNullOrWhiteSpace(certificatePath) || string.IsNullOrWhiteSpace(certificatePassword))
        throw new InvalidOperationException("Production requires a DataProtection PKCS#12 certificate and password.");
    protection.ProtectKeysWithCertificate(X509CertificateLoader.LoadPkcs12FromFile(certificatePath, certificatePassword));
    var authCallback = builder.Configuration["Frontend:AuthCallbackUrl"];
    if (!string.IsNullOrWhiteSpace(authCallback) &&
        (!Uri.TryCreate(authCallback, UriKind.Absolute, out var callbackUri) || callbackUri.Scheme != Uri.UriSchemeHttps))
        throw new InvalidOperationException("Production frontend auth callback must use HTTPS.");
}

builder.Services.AddSingleton<CommerceTelemetry>();
builder.Services.AddSingleton(new CommercePricing(builder.Configuration));
builder.Services.AddSingleton<CommerceSqlTelemetry>();
builder.Services.AddSingleton<CommerceConnectionTelemetry>();
builder.Services.AddDbContext<CommerceDbContext>((services, options) => options.UseSqlServer(connectionString)
    .AddInterceptors(services.GetRequiredService<CommerceSqlTelemetry>(), services.GetRequiredService<CommerceConnectionTelemetry>()));
var authentication = builder.Services.AddAuthentication(IdentityConstants.BearerScheme)
    .AddBearerToken(IdentityConstants.BearerScheme)
    .AddCookie("ExternalCookie", options =>
    {
        options.Cookie.Name = "Net108Khai.External";
        options.Cookie.HttpOnly = true;
        options.Cookie.SecurePolicy = builder.Environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.ExpireTimeSpan = TimeSpan.FromMinutes(5);
    });
builder.Services.Configure<Microsoft.AspNetCore.Authentication.BearerToken.BearerTokenOptions>(
    IdentityConstants.BearerScheme, options =>
    {
        options.BearerTokenExpiration = TimeSpan.FromMinutes(15);
        options.RefreshTokenExpiration = TimeSpan.FromDays(7);
    });
foreach (var provider in new[] { "Google", "Facebook" })
{
    var clientId = builder.Configuration[$"OAuth:{provider}:ClientId"];
    var clientSecret = builder.Configuration[$"OAuth:{provider}:ClientSecret"];
    if (string.IsNullOrWhiteSpace(clientId) || string.IsNullOrWhiteSpace(clientSecret)) continue;
    if (provider == "Google") authentication.AddGoogle("Google", options =>
    {
        options.ClientId = clientId;
        options.ClientSecret = clientSecret;
        options.SignInScheme = "ExternalCookie";
        options.CallbackPath = "/signin-google";
        GoogleEmailTrust.Configure(options);
    });
    else authentication.AddFacebook("Facebook", options =>
    {
        options.AppId = clientId;
        options.AppSecret = clientSecret;
        options.SignInScheme = "ExternalCookie";
        options.CallbackPath = "/signin-facebook";
        options.Scope.Add("email");
        options.Fields.Add("email");
    });
}
builder.Services.AddAuthorization();
builder.Services.AddIdentityCore<CommerceUser>(options =>
    {
        options.User.RequireUniqueEmail = true;
        options.Password.RequiredLength = 12;
        options.Password.RequireDigit = true;
        options.Password.RequireUppercase = true;
        options.Password.RequireLowercase = true;
        options.Password.RequireNonAlphanumeric = true;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
        options.Lockout.MaxFailedAccessAttempts = 5;
        options.SignIn.RequireConfirmedEmail = true;
    })
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<CommerceDbContext>()
    .AddApiEndpoints();
builder.Services.AddTransient<SmtpIdentityEmailSender>();
builder.Services.AddTransient<IEmailSender<CommerceUser>>(sp => sp.GetRequiredService<SmtpIdentityEmailSender>());
builder.Services.AddSingleton<EmailCodeService>();
builder.Services.AddSingleton<GuestSessionService>();
builder.Services.Configure<Microsoft.AspNetCore.Identity.DataProtectionTokenProviderOptions>(options => options.TokenLifespan = TimeSpan.FromMinutes(15));
builder.Services.AddOpenApi(CommerceOpenApi.Configure);
builder.Services.AddProblemDetails(options => options.CustomizeProblemDetails = context =>
{
    if (System.Diagnostics.Activity.Current is { } activity)
        context.ProblemDetails.Extensions["traceId"] = activity.TraceId.ToHexString();
});
builder.Services.AddExceptionHandler<SafeExceptionHandler>();
// Replace unredacted framework request/SQL/provider logs with safe application events.
builder.Logging.AddFilter("Microsoft.AspNetCore", LogLevel.None);
builder.Logging.AddFilter("Microsoft.EntityFrameworkCore", LogLevel.None);
builder.Logging.AddFilter("System.Net.Http.HttpClient", LogLevel.None);
builder.Services.AddHttpClient("email", client => client.Timeout = TimeSpan.FromSeconds(15))
    .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });
builder.Services.AddHttpClient("ai", client => client.Timeout = Timeout.InfiniteTimeSpan)
    .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });
builder.Services.AddHttpClient("tryon", client => client.Timeout = TimeSpan.FromSeconds(140))
    .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });
builder.Services.AddTransient<AiSelectionGateway>();
builder.Services.AddTransient<AdminAiGateway>();
builder.Services.AddTransient<TryOnAiService>();
builder.Services.AddSingleton<IShippingCarrierAdapter, SimulatedCarrierAdapter>();
builder.Services.AddSingleton<IOrderNotificationSender, SimulatedNotificationSender>();
builder.Services.AddScoped<OrderFulfillmentAutomationService>();
builder.Logging.AddFilter("System.Net.Http.HttpClient.ai", LogLevel.Warning);
builder.Services.AddHostedService<OrderExpiryWorker>();
builder.Services.AddHostedService<ConversationRetentionWorker>();
builder.Services.AddHostedService<CommerceOutboxWorker>();
builder.Services.AddHostedService<OrderAutomationSweepWorker>();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("auth", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    options.AddPolicy("assistant", context => RateLimitPartition.GetFixedWindowLimiter(
        context.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value ?? context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    options.AddPolicy("ai-heavy", context => RateLimitPartition.GetFixedWindowLimiter(
        context.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value ?? context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 6, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    options.AddPolicy("account", context => RateLimitPartition.GetFixedWindowLimiter(
        context.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value ?? context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 60, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});
var origins = builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? [];
if (origins.Length > 0)
    builder.Services.AddCors(options => options.AddPolicy("frontend", policy =>
        policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod().AllowCredentials().WithExposedHeaders("X-Correlation-Id")));

var app = builder.Build();

if (args.Contains("--migrate", StringComparer.OrdinalIgnoreCase))
{
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<CommerceDbContext>();
    await db.Database.MigrateAsync();
    if (app.Environment.IsDevelopment() && app.Configuration.GetValue<bool>("Demo:SeedProducts"))
        await DemoData.SeedAsync(db);
    return;
}

if (args.Contains("--bootstrap-admin", StringComparer.OrdinalIgnoreCase))
{
    await using var scope = app.Services.CreateAsyncScope();
    await AdminBootstrap.RunAsync(scope.ServiceProvider, app.Configuration);
    return;
}

if (args.Contains("--grant-role", StringComparer.OrdinalIgnoreCase))
{
    await using var scope = app.Services.CreateAsyncScope();
    await AdminBootstrap.GrantRoleAsync(scope.ServiceProvider, app.Configuration);
    return;
}

if (args.Contains("--verify-db", StringComparer.OrdinalIgnoreCase))
{
    await using var scope = app.Services.CreateAsyncScope();
    await DatabaseDiagnostics.VerifyAsync(scope.ServiceProvider.GetRequiredService<CommerceDbContext>());
    return;
}

var emailProvider = app.Configuration["Email:Provider"]?.Trim().ToLowerInvariant() ?? "smtp";
if (emailProvider == "resend")
{
    var resendFrom = app.Configuration["Email:From"] ?? app.Configuration["Smtp:From"];
    if (string.IsNullOrWhiteSpace(app.Configuration["Email:ResendApiKey"]) || string.IsNullOrWhiteSpace(resendFrom))
        throw new InvalidOperationException("Email:Provider=resend requires Email:ResendApiKey and Email:From (or Smtp:From).");
}
else if (string.IsNullOrWhiteSpace(app.Configuration["Smtp:Host"]) ||
         string.IsNullOrWhiteSpace(app.Configuration["Smtp:From"]) ||
         (!app.Environment.IsDevelopment() &&
          (string.IsNullOrWhiteSpace(app.Configuration["Smtp:User"]) || string.IsNullOrWhiteSpace(app.Configuration["Smtp:Password"]))))
{
    throw new InvalidOperationException("SMTP Host and From are required; production also requires User and Password.");
}

app.UseMiddleware<CommerceTelemetryMiddleware>();
app.UseExceptionHandler(new ExceptionHandlerOptions
{
    StatusCodeSelector = SafeExceptionHandler.StatusCode,
    SuppressDiagnosticsCallback = _ => true
});

if (trustedProxies.Length > 0 || trustedNetworks.Length > 0) app.UseForwardedHeaders();
if (origins.Length > 0) app.UseCors("frontend");
app.UseAuthentication();
app.Use(async (context, next) =>
{
    if (context.User.Identity?.IsAuthenticated == true)
    {
        var identityOptions = context.RequestServices.GetRequiredService<Microsoft.Extensions.Options.IOptions<IdentityOptions>>().Value;
        var userId = context.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        var stamp = context.User.FindFirst(identityOptions.ClaimsIdentity.SecurityStampClaimType)?.Value;
        var db = context.RequestServices.GetRequiredService<CommerceDbContext>();
        var user = userId is null ? null : await db.Users.AsNoTracking().Where(x => x.Id == userId)
            .Select(x => new { x.SecurityStamp, x.EmailConfirmed, x.LockoutEnabled, x.LockoutEnd }).SingleOrDefaultAsync();
        if (user is null || stamp is null || !user.EmailConfirmed ||
            (user.LockoutEnabled && user.LockoutEnd > DateTimeOffset.UtcNow) ||
            !string.Equals(stamp, user.SecurityStamp, StringComparison.Ordinal))
        {
            await context.ChallengeAsync();
            return;
        }
    }
    await next(context);
});
app.UseRateLimiter();
app.UseAuthorization();

app.MapGet("/health/live", () => Results.Ok(new { status = "live" }));
app.MapGet("/health/ready", async (CommerceDbContext db, CancellationToken ct) =>
{
    try
    {
        await db.Products.AnyAsync(ct);
        return Results.Ok(new { status = "ready" });
    }
    catch { return Results.StatusCode(StatusCodes.Status503ServiceUnavailable); }
});
if (app.Environment.IsDevelopment()) app.MapOpenApi();

var identityRoutes = app.MapGroup("/api/v1/auth").RequireRateLimiting("auth");
identityRoutes.AddEndpointFilter(async (invocation, next) =>
{
    var query = invocation.HttpContext.Request.Query;
    if (query.ContainsKey("useCookies") || query.ContainsKey("useSessionCookies"))
        return Results.BadRequest(new { error = "cookie_mode_unsupported" });
    var authPath = invocation.HttpContext.Request.Path.Value?.TrimEnd('/');
    if (string.Equals(authPath, "/api/v1/auth/refresh", StringComparison.OrdinalIgnoreCase))
    {
        var refresh = invocation.Arguments.OfType<Microsoft.AspNetCore.Identity.Data.RefreshRequest>().Single();
        if (string.IsNullOrEmpty(refresh.RefreshToken) || refresh.RefreshToken.Length > 16384) return Results.Unauthorized();
        var options = invocation.HttpContext.RequestServices.GetRequiredService<Microsoft.Extensions.Options.IOptionsMonitor<
            Microsoft.AspNetCore.Authentication.BearerToken.BearerTokenOptions>>().Get(IdentityConstants.BearerScheme);
        var ticket = options.RefreshTokenProtector.Unprotect(refresh.RefreshToken);
        var users = invocation.HttpContext.RequestServices.GetRequiredService<UserManager<CommerceUser>>();
        var user = ticket is null ? null : await users.GetUserAsync(ticket.Principal);
        if (user is null || !await users.IsEmailConfirmedAsync(user) || await users.IsLockedOutAsync(user))
            return Results.Unauthorized();
    }
    if (string.Equals(authPath, "/api/v1/auth/resetPassword", StringComparison.OrdinalIgnoreCase))
    {
        var reset = invocation.Arguments.OfType<Microsoft.AspNetCore.Identity.Data.ResetPasswordRequest>().Single();
        return await invocation.HttpContext.RequestServices.GetRequiredService<EmailCodeService>()
            .RedeemAsync(reset.Email, reset.ResetCode, EmailCodeService.ResetPurpose, reset.NewPassword,
                invocation.HttpContext.RequestAborted);
    }
    return await next(invocation);
});
identityRoutes.MapIdentityApi<CommerceUser>();
app.MapQrLoginEndpoints();
app.MapAccountEndpoints();
app.MapPaymentWebhookEndpoints();
app.MapAddressEndpoints();
app.MapCommerceEndpoints();
app.MapOrderProductSnapshotEndpoints();
app.MapProductAssetEndpoints();
app.MapLibraryAudioEndpoints();
app.MapLibraryContentEndpoints();
app.MapCheckoutQuoteEndpoints();
app.MapCheckoutBatchEndpoints();
app.MapReadingSampleEndpoints();
app.MapShipmentEndpoints();
app.MapNotificationEndpoints();
app.MapReturnEndpoints();
app.MapKnowledgeEndpoints();
app.MapAdvertisementEndpoints();
app.MapAdminStaffEndpoints();
app.MapAdminOverviewEndpoints();
app.MapWarehouseEndpoints();
app.MapInventoryReconciliationEndpoints();
app.MapStockDocumentEndpoints();
app.MapSellerApplicationEndpoints();
app.MapAssistantEndpoints();
app.MapAiNativeStorefrontEndpoints();
app.MapAdminAssistantEndpoints();
app.MapAdminAutomationEndpoints();
app.MapVoucherEndpoints();
app.MapShopChatEndpoints();
app.MapLoyaltyEndpoints();
app.MapConversationEndpoints();
app.MapSupportHandoffEndpoints();
app.MapAssistantReadTools();
app.MapAssistantActionEndpoints();
app.MapAssistantReturnEndpoints();
app.MapAssistantCartEndpoints();
app.MapAiInvocationEndpoints();
app.MapTryOnEndpoints();
app.MapGet("/api/v1/admin/observability", (string? component, int? traceLimit, CommerceTelemetry telemetry) =>
    component is not null and not ("api" or "db" or "tool" or "provider") || traceLimit is < 0 or > 256
        ? Results.Problem(statusCode: 400, title: "invalid_query")
        : Results.Ok(telemetry.Snapshot(component, traceLimit ?? 100)))
    .RequireAuthorization(policy => policy.RequireRole("Admin")).RequireRateLimiting("account");

app.Run();

public partial class Program;
