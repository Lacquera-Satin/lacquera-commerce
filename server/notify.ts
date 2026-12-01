import {smtpMail,smtpEnabled} from './smtp';
// Owner notifications: push a short alert to the studio owner's phone when a customer
// sends a new inquiry or message. Two independent channels, each enabled only when its
// secrets exist, so an unconfigured channel is simply skipped:
//   Telegram: TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID
//   Email (Resend): RESEND_API_KEY  (+ optional NOTIFY_EMAIL_FROM, sent to ADMIN_EMAIL)
// A failed alert must never break the customer's request, and customer text is never logged.

export type NotifyEnv = {
  DB?: D1Database;
  ADMIN_EMAIL?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  RESEND_API_KEY?: string;
  NOTIFY_EMAIL_FROM?: string;
};

export type Alert = {
  kind: 'inquiry' | 'message';
  name: string;
  email: string;
  subject: string;
  message: string;
  context?: string;
};

const STUDIO_URL = 'https://lacqueras.com/studio/';
const DEFAULT_FROM = 'Lacquera Alerts <onboarding@resend.dev>';
const TIMEOUT_MS = 8000;

const oneLine = (s: string, max: number) => s.replace(/\s+/g, ' ').trim().slice(0, max);
const block = (s: string, max: number) => {
  const t = s.replace(/\r/g, '').trim();
  return t.length > max ? t.slice(0, max).trimEnd() + '…' : t;
};

export function buildAlert(a: Alert) {
  const who = oneLine(a.name, 100) || 'A visitor';
  const subject = oneLine(a.subject, 120) || 'A new project';
  const title = a.kind === 'inquiry' ? 'New Lacquera inquiry' : 'New message on Lacquera';
  const lines = [
    title,
    `From: ${who}${a.email ? ' <' + oneLine(a.email, 160) + '>' : ''}`,
    `Subject: ${subject}`,
    '',
    block(a.message, 700),
  ];
  if (a.context && a.context.trim()) lines.push('', 'Details:', block(a.context, 900));
  lines.push('', 'Reply in the studio inbox: ' + STUDIO_URL);
  return {title: `[Lacquera] ${a.kind === 'inquiry' ? 'New inquiry' : 'New message'}: ${subject} (${who})`.slice(0, 200), text: lines.join('\n').slice(0, 3800)};
}

async function post(channel: string, url: string, init: RequestInit) {
  try {
    const response = await fetch(url, {...init, signal: AbortSignal.timeout(TIMEOUT_MS)});
    if (!response.ok) console.error('Notification failed', channel, response.status);
    return response.ok;
  } catch {
    console.error('Notification failed', channel, 'network');
    return false;
  }
}

export async function notifyOwner(env: NotifyEnv, alert: Alert): Promise<{telegram: boolean | null; email: boolean | null}> {
  const {title, text} = buildAlert(alert);
  const jobs: Promise<boolean>[] = [];
  const result: {telegram: boolean | null; email: boolean | null} = {telegram: null, email: null};
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    jobs.push(post('telegram', `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true}),
    }).then(ok => (result.telegram = ok)));
  }
  if (env.RESEND_API_KEY && env.ADMIN_EMAIL) {
    const replyTo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(alert.email) ? {reply_to: alert.email} : {};
    if (await smtpEnabled(env)) {
      jobs.push(smtpMail(env,{to:env.ADMIN_EMAIL,subject:title,text,reply:replyTo.reply_to}).then(()=>result.email=true,()=>result.email=false));
    } else jobs.push(post('email', 'https://api.resend.com/emails', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Authorization: `Bearer ${env.RESEND_API_KEY}`},
      body: JSON.stringify({from: env.NOTIFY_EMAIL_FROM || DEFAULT_FROM, to: [env.ADMIN_EMAIL], subject: title, text, ...replyTo}),
    }).then(ok => (result.email = ok)));
  }
  await Promise.all(jobs);
  return result;
}
