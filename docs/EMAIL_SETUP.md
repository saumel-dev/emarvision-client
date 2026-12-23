# Email setup

Configure these server-side environment variables in the deployment environment. This guide lists names and purposes only; never put credentials in source control or share them in logs.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `SMTP_HOST` | SMTP server hostname. Required for outbound email. |
| `SMTP_PORT` | SMTP server port; defaults to `465` when omitted. TLS is enabled for port `465`. |
| `SMTP_USER` | SMTP authentication username and fallback sender address. Required. |
| `SMTP_PASS` | SMTP authentication password or provider-issued credential. Required. |
| `EMAIL_FROM` | Optional sender address/header; falls back to `SMTP_USER`. Use an address authorized by your email provider. |
| `EMAIL_REPLY_TO` | Optional reply address for customer application and inquiry emails. Inquiry replies prefer the company support email when configured. |
| `ADMIN_NOTIFY_EMAIL` | Optional destination for new-application admin notifications. If missing or invalid, the server logs a warning and does not send this notification. |
| `EMAIL_NOTIFY_CUSTOMER_STAGE` | Customer stage-update email toggle. Disabled by default; set exactly to `true` to enable it. A non-empty customer note is also required when an admin updates an application. |
| `EMAIL_INQUIRY_AUTOREPLY` | Inquiry auto-reply toggle. Auto-replies are enabled unless this is exactly `false`. |
| `INQUIRY_RESPONSE_TIME` | Optional response-time text included in inquiry auto-replies. |
| `NEXT_PUBLIC_BASE_URL` | Public site origin used to build application tracking and admin links, and the site address shown in email content. |

Email is sent only when the required SMTP settings are present. Application submission is saved independently of background email delivery. A connection-stage SMTP failure may be retried once; other SMTP errors are not retried.

## Resend an application email

1. Sign in to the admin area and open the application details page.
2. In the **Email** panel, use **Resend email** when the status is `failed` or `skipped`.
3. Check that the SMTP configuration and recipient address are correct first. The resend action is unavailable while the email is already sent or being processed.

This sends the application email again and, when `ADMIN_NOTIFY_EMAIL` is configured, also attempts the admin notification. Inquiry auto-replies have a separate resend control on the admin inquiry details page.

## Domain authentication checklist

Obtain the exact DNS record names, types, and values from your email provider or domain administrator. Do not invent or copy generic SPF, DKIM, or DMARC record values from this guide.

- [ ] Verify the sending domain with the email provider.
- [ ] Publish the provider-supplied SPF record. Ensure there is only one SPF TXT record for the domain; ask the domain administrator/provider to merge any existing SPF policies safely.
- [ ] Publish and enable the provider-supplied DKIM records/selectors.
- [ ] Publish a DMARC TXT record using a policy and reporting address agreed with the domain administrator/provider. Start with the provider's recommended rollout and tighten enforcement after reviewing reports.
- [ ] Allow DNS propagation, then use the provider's verification tools to confirm SPF, DKIM, and DMARC pass for the actual sender domain.
- [ ] Send a test message to a mailbox you control and inspect its authentication results and headers.
