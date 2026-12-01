type MailEnv = { DB?: D1Database; RESEND_API_KEY?: string };
const host = 'smtp.resend.com';
const sender = 'info@lacqueras.com';
const destination = 'lacqueras@gmail.com';

export async function smtpEnabled(env: MailEnv) {
  if (!env.DB) return false;
  return (await env.DB.prepare("SELECT value FROM studio_settings WHERE key='smtp_enabled'").first<string>('value')) === 'true';
}

export async function smtpMail(env: MailEnv, mail: {to: string; subject: string; text: string; reply?: string}) {
  if (!env.RESEND_API_KEY) throw Error('Missing Resend credential');
  const {WorkerMailer,LogLevel} = await import('worker-mailer');
  await WorkerMailer.send({host, port:465, secure:true, startTls:false, authType:'plain',
    credentials:{username:'resend', password:env.RESEND_API_KEY}, logLevel:LogLevel.NONE,
    responseTimeoutMs:10000, socketTimeoutMs:15000}, {
    ...mail, from:{name:'Lacquera',email:sender}, subject:mail.subject.replace(/[\r\n]/g,' ')
  });
}

export async function smtpSettings(env: MailEnv, input?: Record<string,unknown>) {
  if (input) {
    if (!['enable','disable','test'].includes(String(input.action))) return Response.json({error:'Unknown action.'},{status:400});
    if (input.action !== 'disable' && !env.RESEND_API_KEY) return Response.json({error:'Configure RESEND_API_KEY in the Worker secrets first.'},{status:409});
    if (input.action === 'test') {
      const recipient = input.recipient === undefined ? destination : String(input.recipient).trim();
      if (recipient.length > 254 || !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(recipient)) return Response.json({error:'Enter a valid test email address.'},{status:400});
      try { await smtpMail(env,{to:recipient,subject:'Lacquera SMTP delivery test',text:'This test confirms that the Lacquera website can submit mail from info@lacqueras.com over SMTP.'}); }
      catch { return Response.json({error:'SMTP delivery failed. Check the Resend credential and sending domain.'},{status:502}); }
    } else {
      await env.DB!.prepare("INSERT INTO studio_settings(key,value) VALUES('smtp_enabled',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(input.action === 'enable')).run();
    }
  }
  return Response.json({enabled:await smtpEnabled(env),credential:!!env.RESEND_API_KEY,host,port:465,username:'resend',sender,destination});
}
