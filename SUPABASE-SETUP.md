# Enix Design — Supabase setup

See `README.md` for local configuration, GitHub Actions deployment and administrator-role setup.

For a new Supabase project:
1. Run `supabase-schema.sql` in Supabase SQL Editor.
2. Run `supabase-admin-security.sql` immediately afterward to replace broad authenticated-user access with admin-role-only access.
3. Create the owner's Auth user and grant trusted `app_metadata` `{ "role": "admin" }` in the Supabase Dashboard.
4. For local development, copy `config.example.js` to `config.js` and fill in the Project URL and publishable/anon key.
5. For GitHub Pages, add repository Actions variables `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`; the workflow generates `config.js` at build time.

Never put an `sb_secret_` or `service_role` key in browser code. Publishable/anon keys are intended for browser use and must be protected by Row Level Security.

## Email notifications for contact-form enquiries (EmailJS)

The contact form saves every enquiry in the Supabase `messages` table, then calls the `send-contact-email` Edge Function. That function finds every Supabase Auth user whose trusted `app_metadata.role` is `admin` and sends each one an EmailJS notification. The admin list is looked up on every submission, so newly promoted administrators are included automatically. Resend is not used.

### Set up EmailJS (free plan)

1. Create an account at https://www.emailjs.com/ and connect the email account you want Enix Design to send through (for example, Gmail or Outlook). EmailJS is an email service connector; it sends through the account you connect.
2. Create one template named **Enix Contact Notification**. Set **To Email** to `{{to_email}}` (essential so every administrator receives a separate notification), **Reply To** to `{{from_email}}`, and use `{{from_name}}`, `{{from_email}}`, `{{subject}}`, and `{{message}}` in the subject/body. Example subject: `New Website Enquiry from {{from_name}}`. If EmailJS currently has your Gmail address hard-coded in To Email, change it to `{{to_email}}`; otherwise notifications will go only to that fixed address.
3. From the EmailJS dashboard, copy your **Public Key**, **Service ID**, and **Contact Template ID**. The free plan currently includes 200 requests per month and 2 templates.
4. In Supabase Dashboard → **Edge Functions** → **Secrets**, add these three values (do not put them in website files or GitHub):
   - `EMAILJS_PUBLIC_KEY`
   - `EMAILJS_SERVICE_ID`
   - `EMAILJS_CONTACT_TEMPLATE_ID`
   Supabase normally supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` automatically.
5. In Supabase Dashboard → **Edge Functions**, open `send-contact-email`, replace its code with `supabase/functions/send-contact-email/index.ts`, and deploy it. Keep JWT verification disabled for this function. If it does not exist yet, create it with that exact name first.
6. Test the public contact form and confirm the enquiry is saved in Admin → Messages and notification emails arrive.

The Vercel address `https://enix-design.vercel.app` does not need to be a custom domain you own for EmailJS to send. You still need to connect a real email service/account inside EmailJS. EmailJS's free plan is limited to 200 requests per month; once the monthly quota is reached, additional requests are dropped until the quota resets.

## Reply to client enquiries by email

The Messages tab provides a **Reply via email** link for each enquiry. It opens the administrator's default email app with the sender and subject filled in; the administrator writes and sends the reply from that app. No reply Edge Function, EmailJS reply template, or reply-history table is needed.

### 4. Publish the website update

Upload the updated website files from this ZIP to your GitHub repository and let Vercel redeploy. Keep your existing Vercel environment variables unchanged. Do not upload private keys or `.env` files.

### Test

Sign in to `/admin.html` with an account whose `app_metadata.role` is `admin`. Open Messages, select **Reply via email**, write your response in the email app, and send it.
