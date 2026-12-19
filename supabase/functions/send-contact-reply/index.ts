const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: Record<string, unknown>, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', {headers:corsHeaders});
  if (req.method !== 'POST') return json({error:'Method not allowed'},405);
  const url=Deno.env.get('SUPABASE_URL'), service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const emailjsPublicKey=Deno.env.get('EMAILJS_PUBLIC_KEY'), emailjsServiceId=Deno.env.get('EMAILJS_SERVICE_ID'), emailjsTemplateId=Deno.env.get('EMAILJS_REPLY_TEMPLATE_ID');
  if(!url||!service||!emailjsPublicKey||!emailjsServiceId||!emailjsTemplateId) return json({error:'Email service is not configured.'},500);
  const auth=req.headers.get('Authorization')||'';
  if(!auth.startsWith('Bearer ')) return json({error:'Please sign in as an administrator.'},401);
  try {
    const userRes=await fetch(`${url}/auth/v1/user`,{headers:{apikey:service,Authorization:auth}});
    if(!userRes.ok) return json({error:'Your session is invalid. Please sign in again.'},401);
    const user=await userRes.json();
    if(user.app_metadata?.role!=='admin') return json({error:'Only administrators can send replies.'},403);
    const payload=await req.json(); const messageId=String(payload.messageId||''); const reply=String(payload.reply||'').trim().slice(0,10000);
    if(!/^[0-9a-f-]{36}$/i.test(messageId)||!reply) return json({error:'A message and reply are required.'},400);
    const headers={apikey:service,Authorization:`Bearer ${service}`,'Content-Type':'application/json'};
    const msgRes=await fetch(`${url}/rest/v1/messages?id=eq.${messageId}&select=id,sender_name,sender_email,topic,message`,{headers});
    if(!msgRes.ok) return json({error:'Could not load the original enquiry.'},502);
    const rows=await msgRes.json();const msg=rows[0];if(!msg)return json({error:'This enquiry could not be found.'},404);
    const emailRes=await fetch('https://api.emailjs.com/api/v1.0/email/send',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        service_id:emailjsServiceId,template_id:emailjsTemplateId,user_id:emailjsPublicKey,
        template_params:{to_email:msg.sender_email,client_name:msg.sender_name,topic:msg.topic||'Your Enix Design enquiry',reply_message:reply,reply,reply_to:user.email||'',admin_email:user.email||'Enix Design'}
      })
    });
    if(!emailRes.ok){const details=await emailRes.text().catch(()=> '');console.error('EmailJS reply failed',emailRes.status,details);return json({error:'EmailJS could not send this reply.'},502);}
    const saveRes=await fetch(`${url}/rest/v1/message_replies`,{method:'POST',headers:{...headers,Prefer:'return=minimal'},body:JSON.stringify({message_id:messageId,reply_text:reply,replied_by:user.id,replied_by_email:user.email||null})});
    if(!saveRes.ok){console.error('Reply history save failed',await saveRes.text());return json({success:true,warning:'Email sent, but conversation history could not be saved. Apply the reply-system SQL migration.'});}
    await fetch(`${url}/rest/v1/messages?id=eq.${messageId}`,{method:'PATCH',headers:{...headers,Prefer:'return=minimal'},body:JSON.stringify({status:'replied'})});
    return json({success:true});
  } catch(err){console.error('Reply function error',err);return json({error:'Could not send this reply.'},500);}
});
