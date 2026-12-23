// Sending the sign-in code through Resend (https://resend.com/docs/api-reference/emails/send-email). The key comes
// from RESEND_API_KEY. Without a key nothing is sent; on a development machine, DEV_PRINT_CODE=1 prints the code
// in the terminal instead. That switch is refused when NODE_ENV=production, because it writes a credential to the
// log (ASVS 7.1.1).
//
// Resend accepts 10 requests per second per account. On launch day far more codes are requested than that, so
// sends wait in a paced queue (MAIL_PER_SECOND, 8 by default) and a 429 from Resend is retried. With more than
// MAIL_QUEUE_MAX waiting, the person gets "too many people right now" instead of a random failure.
//
// On top of that, a ceiling for the whole site (MAIL_PER_HOUR and MAIL_PER_DAY): per-IP and per-address limits look at
// one request at a time, and bots that change IP and address on every request walk past them and spend the whole
// provider quota (it happened to a sibling site in Nov 2026). The ceiling looks at the sum. Past it, nothing is sent,
// the person is told to try later and the owner gets one log line per day.

import { MAIL, siteLang } from './i18n.mjs';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Pacing: each send waits for its turn; `false` when the queue is already full. */
export function createPacer({ perSecond = 8, queueMax = 600, now = () => Date.now(), wait = sleep } = {}) {
  let next = 0;
  let waiting = 0;
  return {
    get waiting() {
      return waiting;
    },
    async turn() {
      if (waiting >= queueMax) return false;
      waiting++;
      const t = now();
      const delay = Math.max(0, next - t);
      next = Math.max(t, next) + 1000 / perSecond;
      try {
        if (delay) await wait(delay);
      } finally {
        waiting--;
      }
      return true;
    },
  };
}

/**
 * The site-wide ceiling: `room()` counts one send and says yes, or says no once the hour or the day is full. Counted in
 * memory only (a restart starts over; the provider's own quota is the last line). `onFull` runs at most once a day.
 */
export function createCeiling({ perHour = 300, perDay = 2000, now = () => new Date(), onFull = () => {} } = {}) {
  const c = { hour: '', inHour: 0, day: '', inDay: 0, warned: '' };
  return {
    room() {
      const d = now();
      const day = d.toISOString().slice(0, 10);
      const hour = day + 'T' + d.getUTCHours();
      if (c.day !== day) Object.assign(c, { day, inDay: 0 });
      if (c.hour !== hour) Object.assign(c, { hour, inHour: 0 });
      if (c.inHour >= perHour || c.inDay >= perDay) {
        if (c.warned !== day) {
          c.warned = day;
          try { onFull({ inHour: c.inHour, inDay: c.inDay, perHour, perDay }); } catch { /* the warning never breaks a request */ }
        }
        return false;
      }
      c.inHour++;
      c.inDay++;
      return true;
    },
  };
}

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function createMailer({
  key = process.env.RESEND_API_KEY,
  from = process.env.MAIL_FROM || '',
  siteName = process.env.SITE_NAME || 'Secure Node Starter',
  siteUrl = process.env.SITE_URL || '',
  devPrint = process.env.DEV_PRINT_CODE === '1' && process.env.NODE_ENV !== 'production',
  lang = siteLang(),
  fetchImpl = globalThis.fetch,
  pacer = createPacer({ perSecond: Number(process.env.MAIL_PER_SECOND) || 8, queueMax: Number(process.env.MAIL_QUEUE_MAX) || 600 }),
  ceiling = createCeiling({
    perHour: Number(process.env.MAIL_PER_HOUR) || 300,
    perDay: Number(process.env.MAIL_PER_DAY) || 2000,
    onFull: (n) => console.error(`[mail] site-wide ceiling reached (${n.inHour}/${n.perHour} this hour, ${n.inDay}/${n.perDay} today): sends refused until it resets`),
  }),
  wait = sleep,
} = {}) {
  const active = Boolean(key && key.startsWith('re_') && from);

  /** One send through Resend, when its turn comes; a 429 is retried up to 3 times. */
  async function send(body) {
    if (!ceiling.room()) return { ok: false, reason: 'ceiling' };
    if (!(await pacer.turn())) return { ok: false, reason: 'queue' };
    for (let attempt = 1; ; attempt++) {
      let r;
      try {
        r = await fetchImpl('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from, ...body }),
          signal: AbortSignal.timeout(15000),
        });
      } catch (e) {
        console.error('[mail] network error:', e.message);
        return { ok: false, reason: 'network' };
      }
      if (r.ok) return { ok: true };
      if (r.status === 429 && attempt < 3) {
        const s = Number(r.headers.get('retry-after'));
        await wait(Number.isFinite(s) && s > 0 ? Math.min(s, 10) * 1000 : 1000 * attempt);
        continue;
      }
      // the status only: the response body may echo the recipient's address
      console.error('[mail] Resend answered', r.status);
      return { ok: false, reason: 'provider ' + r.status };
    }
  }

  return {
    active,
    async sendCode(to, code) {
      if (!active) {
        if (devPrint) console.log(`[dev] sign-in code for ${to}: ${code}`);
        return devPrint ? { ok: true } : { ok: false, reason: 'not configured' };
      }
      const words = MAIL[lang];
      const name = escapeHtml(siteName);
      const subject = words.subject(code, siteName);
      const text = [`${words.intro(siteName)}: ${code}`, '', words.valid, words.ignore, '', siteUrl].join('\n');
      const html = `<div style="font-family:system-ui,sans-serif;font-size:16px;max-width:480px">
<p>${words.intro(`<b>${name}</b>`)}:</p>
<p style="font-size:32px;font-weight:800;letter-spacing:8px;margin:16px 0">${escapeHtml(code)}</p>
<p>${words.valid}</p>
<p style="font-size:14px">${words.ignore}</p></div>`;
      return send({ to: [to], subject, text, html });
    },
  };
}
