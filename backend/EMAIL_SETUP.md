# Verification emails on Render

Render's free web services block outgoing SMTP ports. To send account verification and password-reset codes, configure Brevo's transactional email API over HTTPS.

1. Create a Brevo account, complete its transactional email activation if requested, and register a verified sender. Brevo may require a domain you control for reliable sending.
2. Create a Brevo API key. In the Render service environment, add `BREVO_API_KEY` as a secret and `BREVO_SENDER_EMAIL` as the exact verified sender address. Never commit the key or put it in a browser-facing frontend.
3. Deploy the backend with these values. An API key takes precedence over the optional local SMTP fallback.
4. Request a verification code to an address you control and confirm that it arrives, then complete sign-up. Check Brevo's transactional activity and the Render logs for delivery or provider errors. Never expose verification codes or the API key in logs or bug reports.

The API reports accepted requests, not guaranteed inbox delivery. Brevo may require account validation, sender verification, domain authentication, and available sending quota. The code remains valid for ten minutes.
