# iMessage Relay Rollout Plan

Last reviewed: 2026-08-15

This plan activates scheduled report delivery through Fatih's always-on Mac
Mini. It assumes the domain transfer to Cloudflare is complete and that Remote
Login is already enabled. Family members do not enter credentials or tokens;
machine-to-machine secrets stay in the Mac Mini/Vercel configuration.

## Target architecture

```text
Vercel weekly cron
  -> report generator
  -> private, expiring report link
  -> Cloudflare public hostname (relay.ustunfatih.com)
  -> Mac Mini cloudflared connector
  -> localhost:3847 relay
  -> Messages.app via AppleScript
  -> family recipient
```

Email remains the automatic fallback at every delivery stage.

## Task board

| ID | Task | Owner | Depends on | Status | Acceptance gate |
| --- | --- | --- | --- | --- | --- |
| IM-01 | Confirm recipients, relay hostname, and data boundary | Fatih + Codex | — | Complete | Barış and Şengül are confirmed; numbers are entered privately, never pasted into chat or committed; `relay.ustunfatih.com` is confirmed |
| IM-02 | Audit Mac Mini runtime and Messages session | Fatih + Codex | IM-01 | Pending local access | Hostname/IP confirmed; this development Mac needs an authorized SSH key or the checks must be run locally on the Mini |
| IM-03 | Install and harden the local relay service | Codex | IM-02 | Code complete; Mini install pending | Relay starts at login, requires a non-placeholder secret, binds only to localhost, and `/health` works |
| IM-04 | Grant Messages automation and run local smoke test | Fatih + Codex | IM-03 | Pending | A harmless test message is sent; AppleScript permission is granted to the actual relay process |
| IM-05 | Replace the stale local tunnel with a managed Mac Mini connector | Fatih + Codex | IM-04 | Route configured; origin health pending | `relay.ustunfatih.com` routes only to `http://localhost:3847`; dashboard status is Healthy |
| IM-06 | Install `cloudflared` as a boot service | Codex | IM-05 | Installed; reboot verification pending | Mac Mini reconnects after restart without opening a terminal; no router port-forwarding is needed |
| IM-07 | Move contacts and delivery preferences out of Git | Codex | IM-01 | Code complete; Vercel env pending | Vercel reads private recipient configuration; tracked files contain no phone numbers or personal delivery addresses |
| IM-08 | Harden relay input, logging, and rate limits | Codex | IM-03 | Code complete | Invalid/oversized requests are rejected; phone numbers are redacted; bearer secret is never logged |
| IM-09 | Replace public report files with expiring links | Codex | — | Viewer code complete; cleanup/deploy pending | Raw report HTML is not indefinitely public; an expired link returns an error; fallback email does not require Blob upload |
| IM-10 | Configure Vercel production variables and deploy | Fatih + Codex | IM-05, IM-07, IM-08, IM-09 | Pending | `RELAY_URL`, `RELAY_AUTH_TOKEN`, contact configuration, and report-link secret are present only in production environment variables |
| IM-11 | Run staged delivery tests | Fatih + Codex | IM-10 | Pending | Owner test passes, then Barış, then Şengül; summary/link order is correct; email fallback passes with relay stopped |
| IM-12 | Document operations and rollback | Codex | IM-11 | Pending | There is a short runbook for checking health, reading redacted logs, rotating the relay secret, and disabling iMessage delivery |

Implementation update (2026-08-15): relay hardening, private recipient overrides,
and signed private report links are implemented in the application. A read-only
request to `https://relay.ustunfatih.com/health` currently returns Cloudflare
`502`, so the public route exists but the Mac Mini origin is not serving on
`127.0.0.1:3847` yet.

## Phase A — Decisions and safe inputs

### IM-01 — Confirm recipients and hostname

Decisions:

- Initial iMessage recipients: Barış and Şengül. Fatih stays on email until
  explicitly added.
- Use a single-level hostname such as `relay.example.com` unless the chosen
  certificate plan supports a deeper subdomain.
- Phone numbers are supplied through a private Vercel environment variable or
  directly on the Mac Mini; they are not sent in chat, stored in Git, or printed
  in logs.

Required private inputs:

- Verify the Mac Mini local hostname (`fatihs-mac-mini.local` was provided, but
  it did not resolve from the current development machine; Bonjour visibility
  may be the reason, so confirm it on the Mini).
- Confirm the desired relay hostname: `relay.ustunfatih.com` is the recommended
  default.
- Barış and Şengül phone numbers in international format (`+90...`).

### IM-02 — Audit the Mac Mini

On the Mac Mini, verify:

1. Remote Login accepts the owner account.
2. The Mac stays awake while powered and restarts after a power outage.
3. The owner account remains signed in to Messages and can send a normal
   iMessage manually.
4. Homebrew, Node.js (18+), and `cloudflared` are available.
5. The machine has outbound DNS/HTTPS and Cloudflare Tunnel connectivity.

Do not expose SSH through the public tunnel. Remote Login is for administration
on the local network only.

## Phase B — Local relay

### IM-03 — Install and harden the relay

Use `mac-relay/server.js` and `mac-relay/install.sh` as the starting point, but
complete these checks before any public route exists:

- Generate a long random `RELAY_AUTH_TOKEN` on the Mac Mini.
- Do not allow the installer to write `CHANGE_ME` into a loaded LaunchAgent.
- Keep the Node server bound to `127.0.0.1`; Cloudflare is the only external
  path.
- Add a request body-size limit, strict method/content-type checks, and phone
  number validation.
- Redact phone numbers and secrets from success/error logs.
- Keep the existing retry and email fallback behavior.

### IM-04 — Messages automation smoke test

- Start the relay locally and call `/health`.
- Send one harmless test message to Fatih's own number first.
- Grant Automation permission to the process that actually runs the LaunchAgent,
  not only to an interactive Terminal session.
- Confirm that a locked screen is fine but a logged-out Messages account is not.

Do not use a real financial report for the first smoke test.

## Phase C — Cloudflare Tunnel

### IM-05 — Replace the stale tunnel connector

The original `harcama-relay` entry was a stale locally managed dashboard
configuration. It should remain retired until the new connector is healthy;
do not delete the old entry until the replacement has been validated.

Use a new remotely managed tunnel so the connector configuration lives in
Cloudflare and can be maintained from the dashboard:

1. Install the Mac binary on the Mini:

   ```bash
   brew install cloudflared
   cloudflared --version
   ```

2. In Cloudflare Dashboard → Networking → Tunnels, create
   `harcama-relay-macmini`.
3. Add Published application route `relay.ustunfatih.com` →
   `http://127.0.0.1:3847`.
4. Copy the installation command shown by Cloudflare and run it on the Mini.
   Never send that command/token in chat.
5. Confirm the new tunnel is Healthy and the route points to the correct local
   service.
6. Only after the new path works, remove the stale `harcama-relay` route/tunnel.

This avoids depending on a missing local credentials JSON file. Cloudflare
recommends remotely managed tunnels for setups where configuration should be
maintained from the dashboard.

The public hostname is intentionally machine-to-machine. Do not add a family
login or Cloudflare Access prompt; the relay bearer secret remains the hidden
server credential and the endpoint is rate-limited.

### IM-06 — Make the connector durable

- Install `cloudflared` as a macOS boot service, not a terminal process.
- Reboot the Mac Mini and verify that the tunnel reconnects automatically.
- Confirm the router has no inbound port-forwarding for the relay.
- Record the Cloudflare tunnel name and hostname in the private operations
  record, not in application source.

Cloudflare Tunnel uses outbound connections from the host; the origin should not
need a public IP or inbound firewall rule.

## Phase D — Application integration and privacy

### IM-07 — Private recipient configuration

Add an environment-backed override, for example:

```json
{
  "orange": { "phone": "+90...", "deliveryMethod": "imessage" },
  "purple": { "phone": "+90...", "deliveryMethod": "imessage" }
}
```

Merge it with the tracked, non-sensitive flag/name defaults. Remove real phone
numbers and personal delivery addresses from the tracked configuration after the
production variables are ready.

### IM-08 — Relay request hardening

- Reject missing/extra fields and non-JSON requests.
- Cap request body and message lengths.
- Escape AppleScript input safely, including phone and message backslashes.
- Keep the bearer comparison constant-time if practical for this service.
- Rate-limit by time window and log only recipient names/hashed identifiers.
- Return generic external errors; keep detailed errors in local redacted logs.

### IM-09 — Expiring report links

The previous delivery path uploaded HTML with `access: 'public'`. The delivery
implementation now uses a private/expiring design:

- Store the report privately in Blob.
- Generate a short-lived, signed opaque viewer URL.
- Add a server viewer route that validates expiry/signature and streams the
  private report.
- Delete/expire old artifacts on a scheduled cleanup.
- Keep email delivery inline so a failed link upload still falls back cleanly.

The link must work with one tap and must not ask family members for a password.

## Phase E — Production configuration and rollout

### IM-10 — Vercel production variables

Set only in the Vercel production environment:

- `RELAY_URL=https://relay.ustunfatih.com`
- `RELAY_AUTH_TOKEN=<same secret as the Mac Mini LaunchAgent>`
- private recipient configuration
- `REPORT_LINK_SECRET`, optional `REPORT_LINK_BASE_URL`, and Blob storage secret
- existing email fallback variables

Redeploy after setting variables. Verify that preview/development environments
cannot accidentally send to real family numbers.

### IM-11 — Staged delivery

1. Send a synthetic owner report to Fatih.
2. Verify the summary arrives before the link and the link opens once tapped.
3. Verify an expired link is rejected.
4. Enable Barış only and send a real scheduled report.
5. Enable Şengül only after Barış succeeds.
6. Stop the relay or tunnel and verify the same report is delivered by email.
7. Re-enable the relay and verify retries do not duplicate messages.

### IM-12 — Operations and rollback

Document:

- local health check and Cloudflare dashboard status;
- where redacted relay logs live;
- how to rotate `RELAY_AUTH_TOKEN` on both sides;
- how to disable iMessage by changing delivery configuration back to email;
- what to do when Messages is signed out, the Mac sleeps, or the tunnel is down.

## Recommended execution order

1. IM-01: confirm the hostname and recipients privately.
2. IM-02–IM-04: prepare and locally test the Mac Mini.
3. IM-05–IM-06: create and make the Cloudflare Tunnel durable.
4. IM-07–IM-09: finish application privacy/hardening work before real reports.
5. IM-10: configure Vercel and deploy.
6. IM-11: staged owner → Barış → Şengül rollout.
7. IM-12: record the operating runbook and declare iMessage production-ready.

## References

- [Create a remotely managed Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/)
- [Run `cloudflared` as a macOS service](https://developers.cloudflare.com/tunnel/advanced/local-management/as-a-service/macos/)
- [Cloudflare Tunnel connectivity pre-checks](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/troubleshoot-tunnels/connectivity-prechecks/)
