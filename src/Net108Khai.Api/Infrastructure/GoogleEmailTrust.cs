using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Google;

namespace Net108Khai.Api.Infrastructure;

public static class GoogleEmailTrust
{
    public const string VerifiedClaim = "urn:net108:google:email_verified";
    public const string HostedDomainClaim = "urn:net108:google:hosted_domain";

    public static void Configure(GoogleOptions options)
    {
        // These values come from Google's server-side v3 userinfo response, never the browser.
        options.ClaimActions.MapJsonKey(VerifiedClaim, "email_verified", ClaimValueTypes.Boolean);
        options.ClaimActions.MapJsonKey(HostedDomainClaim, "hd");
    }

    public static bool CanConfirm(string scheme, ClaimsPrincipal principal, string? localEmail)
    {
        var email = principal.FindFirstValue(ClaimTypes.Email);
        if (scheme != "Google" || principal.Identity?.IsAuthenticated != true || string.IsNullOrWhiteSpace(email) ||
            !string.Equals(email, localEmail, StringComparison.OrdinalIgnoreCase) ||
            !bool.TryParse(principal.FindFirstValue(VerifiedClaim), out var verified) || !verified) return false;
        // Google is authoritative for Gmail and verified Workspace mail, not third-party Google Account addresses.
        return email.EndsWith("@gmail.com", StringComparison.OrdinalIgnoreCase) ||
            !string.IsNullOrWhiteSpace(principal.FindFirstValue(HostedDomainClaim));
    }
}
