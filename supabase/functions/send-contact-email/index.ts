const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });


Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const emailjsPublicKey = Deno.env.get('EMAILJS_PUBLIC_KEY');
  const emailjsServiceId = Deno.env.get('EMAILJS_SERVICE_ID');
  const emailjsTemplateId = Deno.env.get('EMAILJS_CONTACT_TEMPLATE_ID');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!emailjsPublicKey || !emailjsServiceId || !emailjsTemplateId || !supabaseUrl || !serviceRoleKey) {
    console.error('Missing EmailJS settings or Supabase function configuration.');
    return json({ error: 'Email service is not configured.' }, 500);
  }

  try {
    const payload = await req.json();
    const name = String(payload.name || '').trim().slice(0, 120);
    const email = String(payload.email || '').trim().slice(0, 254);
    const topic = String(payload.topic || 'General enquiry').trim().slice(0, 160);
    const message = String(payload.message || '').trim().slice(0, 10000);
    if (!name || !/^\S+@\S+\.\S+$/.test(email) || !message) {
      return json({ error: 'Please provide a name, valid email address and message.' }, 400);
    }

    // Resolve recipients from trusted Supabase Auth app_metadata on every submission.
    // This means newly promoted admins are included automatically, without editing a fixed email list.
    const adminEmails = new Set<string>();
    for (let page = 1; page <= 20; page++) {
      const usersResponse = await fetch(
        `${supabaseUrl.replace(/\/$/, '')}/auth/v1/admin/users?page=${page}&per_page=1000`,
        { headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` } },
      );
      if (!usersResponse.ok) {
        const details = await usersResponse.text().catch(() => '');
        console.error('Could not retrieve administrator list:', usersResponse.status, details);
        return json({ error: 'Could not determine the administrator email recipients.' }, 502);
      }
      const usersPayload = await usersResponse.json();
      const users = Array.isArray(usersPayload.users) ? usersPayload.users : [];
      for (const user of users) {
        const role = user.app_metadata?.role;
        const userEmail = typeof user.email === 'string' ? user.email.trim() : '';
        if (role === 'admin' && /^\S+@\S+\.\S+$/.test(userEmail)) {
          adminEmails.add(userEmail);
        }
      }
      if (users.length < 1000) break;
    }

    const recipients = [...adminEmails];
    if (!recipients.length) {
      console.error('No users with app_metadata.role=admin and a valid email were found.');
      return json({ error: 'No administrator email addresses are configured.' }, 500);
    }

    // Send one EmailJS request per administrator so every admin receives an individual notification.
    // The template's To Email field must use {{to_email}}.
    for (const recipient of recipients) {
      const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: emailjsServiceId,
          template_id: emailjsTemplateId,
          user_id: emailjsPublicKey,
          template_params: {
            to_email: recipient,
            // Match the variable names in the EmailJS Contact template.
            from_name: name,
            from_email: email,
            subject: topic,
            message,
            reply_to: email,
            // Keep aliases for templates created from the earlier setup guide.
            sender_name: name,
            sender_email: email,
            topic,
          },
        }),
      });
      if (!response.ok) {
        const details = await response.text().catch(() => '');
        console.error('EmailJS contact notification failed:', response.status, details);
        return json({ error: 'EmailJS could not send the notification to every administrator.' }, 502);
      }
    }
    return json({ success: true, recipientCount: recipients.length });
  } catch (error) {
    console.error('Contact email function error:', error);
    return json({ error: 'Could not process this message.' }, 500);
  }
});
