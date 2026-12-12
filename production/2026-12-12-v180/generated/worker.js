import {PayPalFundingError,fundingError} from './paypal-failure.mjs';
import {cartImage} from './cart-image.mjs';
import {resolveGoogleAccount} from './google-account.mjs';
import {lifecycleAsset} from './lifecycle-static.mjs';
import {authAction,accountSession,startSession,safeReturnTo,welcomeNewAccount,reconcileWelcome} from './customer-auth.mjs';
import {queueAccountMail,retryAccountMail} from './lifecycle-mail.mjs';
import {cartAction} from './customer-cart.mjs';
import {promotionPreview,promotionStatements,paymentLines} from './welcome-promotion.mjs';
import {categoriesAction} from './shop-categories.mjs';
import {STICKERS,applyStickerCatalog,defaultFor} from './sticker-catalog.mjs';
import {createStickerStorefront} from './sticker-storefront.mjs';
import {storefrontBase} from './storefront-base.mjs';
import {customerOrders,adminOrderActions} from './order-operations.mjs';
import {conversationEmail} from './order-email.mjs';
import {basicSpecifications} from './order-model.mjs';
import {operationAsset} from './operations-static.mjs';
import {cottonAsset} from './cotton-static.mjs';
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// node_modules/worker-mailer/dist/index.mjs
var dist_exports = {};
__export(dist_exports, {
  Email: () => f,
  LogLevel: () => v,
  WorkerMailer: () => S,
  encodeHeader: () => c
});
import { connect as b } from "cloudflare:sockets";
async function T(a3, e, t) {
  return Promise.race([a3, new Promise((r, n) => setTimeout(() => n(t), e))]);
}
function l(a3) {
  return E.encode(a3);
}
function w(a3, e = 76) {
  let t = l(a3), r = "", n = 0, i = 0;
  for (; i < t.length; ) {
    let o = t[i], s;
    if (o === 10) {
      r += `\r
`, n = 0, i++;
      continue;
    } else if (o === 13) if (i + 1 < t.length && t[i + 1] === 10) {
      r += `\r
`, n = 0, i += 2;
      continue;
    } else s = "=0D";
    if (s === void 0) {
      let h = o === 32 || o === 9, d = i + 1 >= t.length || t[i + 1] === 10 || t[i + 1] === 13;
      o < 32 && !h || o > 126 || o === 61 || h && d ? s = `=${o.toString(16).toUpperCase().padStart(2, "0")}` : s = String.fromCharCode(o);
    }
    n + s.length > e - 3 && (r += `=\r
`, n = 0), r += s, n += s.length, i++;
  }
  return r;
}
function c(a3) {
  if (!/[^\x00-\x7F]/.test(a3)) return a3;
  let e = l(a3), t = "";
  for (let r of e) r >= 33 && r <= 126 && r !== 63 && r !== 61 && r !== 95 ? t += String.fromCharCode(r) : r === 32 ? t += "_" : t += `=${r.toString(16).toUpperCase().padStart(2, "0")}`;
  return `=?UTF-8?Q?${t}?=`;
}
var u, E, A, f, v, p, S;
var init_dist = __esm({
  "node_modules/worker-mailer/dist/index.mjs"() {
    u = class {
      static {
        __name(this, "u");
      }
      values = [];
      resolvers = [];
      enqueue(e) {
        this.resolvers.length || this.addWrapper(), this.resolvers.shift()(e);
      }
      async dequeue() {
        return this.values.length || this.addWrapper(), this.values.shift();
      }
      get length() {
        return this.values.length;
      }
      clear() {
        this.values = [], this.resolvers = [];
      }
      addWrapper() {
        this.values.push(new Promise((e) => {
          this.resolvers.push(e);
        }));
      }
    };
    __name(T, "T");
    E = new TextEncoder();
    __name(l, "l");
    A = new TextDecoder("utf-8");
    __name(w, "w");
    __name(c, "c");
    f = class a {
      static {
        __name(this, "a");
      }
      from;
      to;
      reply;
      cc;
      bcc;
      subject;
      text;
      html;
      dsnOverride;
      attachments;
      headers;
      setSent;
      setSentError;
      sent = new Promise((e, t) => {
        this.setSent = e, this.setSentError = t;
      });
      constructor(e) {
        if (!e.text && !e.html) throw new Error("At least one of text or html must be provided");
        typeof e.from == "string" ? this.from = { email: e.from } : this.from = e.from, typeof e.reply == "string" ? this.reply = { email: e.reply } : this.reply = e.reply, this.to = a.toUsers(e.to), this.cc = a.toUsers(e.cc), this.bcc = a.toUsers(e.bcc), this.subject = e.subject, this.text = e.text, this.html = e.html, this.attachments = e.attachments, this.dsnOverride = e.dsnOverride, this.headers = e.headers || {};
      }
      static toUsers(e) {
        if (e) return typeof e == "string" ? [{ email: e }] : Array.isArray(e) ? e.map((t) => typeof t == "string" ? { email: t } : t) : [e];
      }
      getEmailData() {
        this.resolveHeader();
        let e = ["MIME-Version: 1.0"];
        for (let [s, h] of Object.entries(this.headers)) s.toLowerCase() !== "bcc" && e.push(`${s}: ${h}`);
        let t = this.generateSafeBoundary("mixed_"), r = this.generateSafeBoundary("alternative_");
        e.push(`Content-Type: multipart/mixed; boundary="${t}"`);
        let i = `${e.join(`\r
`)}\r
\r
`;
        if (i += `--${t}\r
`, i += `Content-Type: multipart/alternative; boundary="${r}"\r
\r
`, this.text) {
          i += `--${r}\r
`, i += `Content-Type: text/plain; charset="UTF-8"\r
`, i += `Content-Transfer-Encoding: quoted-printable\r
\r
`;
          let s = w(this.text);
          i += `${s}\r
\r
`;
        }
        if (this.html) {
          i += `--${r}\r
`, i += `Content-Type: text/html; charset="UTF-8"\r
`, i += `Content-Transfer-Encoding: quoted-printable\r
\r
`;
          let s = w(this.html);
          i += `${s}\r
\r
`;
        }
        if (i += `--${r}--\r
`, this.attachments) for (let s of this.attachments) {
          let h = s.mimeType || this.getMimeType(s.filename);
          i += `--${t}\r
`, i += `Content-Type: ${h}; name="${s.filename}"\r
`, i += `Content-Description: ${s.filename}\r
`, i += `Content-Disposition: attachment; filename="${s.filename}";\r
`, i += `    creation-date="${(/* @__PURE__ */ new Date()).toUTCString()}";\r
`, i += `Content-Transfer-Encoding: base64\r
\r
`;
          let d = s.content.match(/.{1,72}/g);
          d ? i += `${d.join(`\r
`)}` : i += `${s.content}`, i += `\r
\r
`;
        }
        return i += `--${t}--\r
`, `${this.applyDotStuffing(i)}\r
.\r
`;
      }
      applyDotStuffing(e) {
        let t = e.replace(/\r\n\./g, `\r
..`);
        return t.startsWith(".") && (t = `.${t}`), t;
      }
      generateSafeBoundary(e) {
        let t = new Uint8Array(28);
        crypto.getRandomValues(t);
        let r = Array.from(t).map((i) => i.toString(16).padStart(2, "0")).join(""), n = e + r;
        return n = n.replace(/[<>@,;:\\/[\]?=" ]/g, "_"), n;
      }
      getMimeType(e) {
        let t = e.split(".").pop()?.toLowerCase();
        return { txt: "text/plain", html: "text/html", csv: "text/csv", pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", zip: "application/zip" }[t || "txt"] || "application/octet-stream";
      }
      resolveHeader() {
        this.resolveFrom(), this.resolveTo(), this.resolveReply(), this.resolveCC(), this.resolveSubject(), this.headers.Date = this.headers.Date ?? (/* @__PURE__ */ new Date()).toUTCString(), this.headers["Message-ID"] = this.headers["Message-ID"] ?? `<${crypto.randomUUID()}@${this.from.email.split("@").pop()}>`;
      }
      resolveFrom() {
        if (this.headers.From) return;
        let e = this.from.email;
        this.from.name && (e = `"${c(this.from.name)}" <${e}>`), this.headers.From = e;
      }
      resolveTo() {
        if (this.headers.To) return;
        let e = this.to.map((t) => t.name ? `"${c(t.name)}" <${t.email}>` : t.email);
        this.headers.To = e.join(", ");
      }
      resolveSubject() {
        this.headers.Subject || this.subject && (this.headers.Subject = c(this.subject));
      }
      resolveReply() {
        if (!this.headers["Reply-To"] && this.reply) {
          let e = this.reply.email;
          this.reply.name && (e = `"${c(this.reply.name)}" <${e}>`), this.headers["Reply-To"] = e;
        }
      }
      resolveCC() {
        if (!this.headers.CC && this.cc) {
          let e = this.cc.map((t) => t.name ? `"${c(t.name)}" <${t.email}>` : t.email);
          this.headers.CC = e.join(", ");
        }
      }
    };
    v = ((i) => (i[i.DEBUG = 0] = "DEBUG", i[i.INFO = 1] = "INFO", i[i.WARN = 2] = "WARN", i[i.ERROR = 3] = "ERROR", i[i.NONE = 4] = "NONE", i))(v || {});
    p = class {
      static {
        __name(this, "p");
      }
      constructor(e = 1, t) {
        this.level = e;
        this.prefix = t;
      }
      level;
      prefix;
      debug(e, ...t) {
        this.level <= 0 && console.debug(this.prefix + e, ...t);
      }
      info(e, ...t) {
        this.level <= 1 && console.info(this.prefix + e, ...t);
      }
      warn(e, ...t) {
        this.level <= 2 && console.warn(this.prefix + e, ...t);
      }
      error(e, ...t) {
        this.level <= 3 && console.error(this.prefix + e, ...t);
      }
    };
    S = class a2 {
      static {
        __name(this, "a");
      }
      socket;
      host;
      port;
      secure;
      startTls;
      authType;
      credentials;
      socketTimeoutMs;
      responseTimeoutMs;
      name;
      reader;
      decoder = new TextDecoder();
      writer;
      logger;
      dsn;
      sendNotificationsTo;
      active = false;
      emailSending = null;
      emailToBeSent = new u();
      supportsDSN = false;
      allowAuth = false;
      authTypeSupported = [];
      supportsStartTls = false;
      constructor(e) {
        this.port = e.port, this.host = e.host, this.secure = !!e.secure, Array.isArray(e.authType) ? this.authType = e.authType : typeof e.authType == "string" ? this.authType = [e.authType] : this.authType = [], this.startTls = e.startTls === void 0 ? true : e.startTls, this.credentials = e.credentials, this.dsn = e.dsn || {}, this.socketTimeoutMs = e.socketTimeoutMs || 6e4, this.responseTimeoutMs = e.responseTimeoutMs || 3e4, this.name = e.name || "[127.0.0.1]", this.socket = b({ hostname: this.host, port: this.port }, { secureTransport: this.secure ? "on" : this.startTls ? "starttls" : "off", allowHalfOpen: false }), this.reader = this.socket.readable.getReader(), this.writer = this.socket.writable.getWriter(), this.logger = new p(e.logLevel, `[WorkerMailer:${this.host}:${this.port}]`);
      }
      static async connect(e) {
        let t = new a2(e);
        return await t.initializeSmtpSession(), t.start().catch(console.error), t;
      }
      send(e) {
        let t = new f(e);
        return this.emailToBeSent.enqueue(t), t.sent;
      }
      static async send(e, t) {
        let r = await a2.connect(e);
        await r.send(t), await r.close();
      }
      async readTimeout() {
        return T(this.read(), this.responseTimeoutMs, new Error("Timeout while waiting for smtp server response"));
      }
      async read() {
        let e = "";
        for (; ; ) {
          let { value: t, done: r } = await this.reader.read();
          if (r) throw new Error("SMTP connection closed by server");
          if (!t) continue;
          let n = this.decoder.decode(t, { stream: true });
          if (this.logger.debug(`SMTP server response:
` + n), e = e + n, !e.endsWith(`
`)) continue;
          let i = e.split(/\r?\n/), o = i[i.length - 2];
          if (!/^\d+-/.test(o)) return e;
        }
      }
      async writeLine(e) {
        await this.write(`${e}\r
`);
      }
      async write(e) {
        this.logger.debug(`Write to socket:
` + e), await this.writer.write(l(e));
      }
      async initializeSmtpSession() {
        await this.waitForSocketConnected(), await this.greet(), await this.ehlo(), this.startTls && !this.secure && this.supportsStartTls && (await this.tls(), await this.ehlo()), await this.auth(), this.active = true;
      }
      async start() {
        for (; this.active; ) {
          this.emailSending = await this.emailToBeSent.dequeue();
          try {
            await this.mail(), await this.rcpt(), await this.data(), await this.body(), this.emailSending.setSent();
          } catch (e) {
            if (this.logger.error("Failed to send email: " + e.message), !this.active) return;
            this.emailSending.setSentError(e);
            try {
              await this.rset();
            } catch (t) {
              await this.close(t);
            }
          }
          this.emailSending = null;
        }
      }
      async close(e) {
        for (this.active = false, this.logger.info("WorkerMailer is closed", e?.message || ""), this.emailSending?.setSentError?.(e || new Error("WorkerMailer is shutting down")); this.emailToBeSent.length; ) (await this.emailToBeSent.dequeue()).setSentError(e || new Error("WorkerMailer is shutting down"));
        try {
          await this.writeLine("QUIT"), await this.readTimeout(), this.socket.close().catch(() => this.logger.error("Failed to close socket"));
        } catch {
        }
      }
      async waitForSocketConnected() {
        this.logger.info("Connecting to SMTP server"), await T(this.socket.opened, this.socketTimeoutMs, new Error("Socket timeout!")), this.logger.info("SMTP server connected");
      }
      async greet() {
        let e = await this.readTimeout();
        if (!e.startsWith("220")) throw new Error("Failed to connect to SMTP server: " + e);
      }
      async ehlo() {
        await this.writeLine(`EHLO ${this.name}`);
        let e = await this.readTimeout();
        if (e.startsWith("421")) throw new Error(`Failed to EHLO. ${e}`);
        if (!e.startsWith("2")) {
          await this.helo();
          return;
        }
        this.parseCapabilities(e);
      }
      async helo() {
        await this.writeLine(`HELO ${this.name}`);
        let e = await this.readTimeout();
        if (!e.startsWith("2")) throw new Error(`Failed to HELO. ${e}`);
      }
      async tls() {
        await this.writeLine("STARTTLS");
        let e = await this.readTimeout();
        if (!e.startsWith("220")) throw new Error("Failed to start TLS: " + e);
        this.reader.releaseLock(), this.writer.releaseLock(), this.socket = this.socket.startTls(), this.reader = this.socket.readable.getReader(), this.writer = this.socket.writable.getWriter();
      }
      parseCapabilities(e) {
        /[ -]AUTH\b/i.test(e) && (this.allowAuth = true), /[ -]AUTH(?:(\s+|=)[^\n]*\s+|\s+|=)PLAIN/i.test(e) && this.authTypeSupported.push("plain"), /[ -]AUTH(?:(\s+|=)[^\n]*\s+|\s+|=)LOGIN/i.test(e) && this.authTypeSupported.push("login"), /[ -]AUTH(?:(\s+|=)[^\n]*\s+|\s+|=)CRAM-MD5/i.test(e) && this.authTypeSupported.push("cram-md5"), /[ -]STARTTLS\b/i.test(e) && (this.supportsStartTls = true), /[ -]DSN\b/i.test(e) && (this.supportsDSN = true);
      }
      async auth() {
        if (this.allowAuth) {
          if (!this.credentials) throw new Error("smtp server requires authentication, but no credentials found");
          if (this.authTypeSupported.includes("plain") && this.authType.includes("plain")) await this.authWithPlain();
          else if (this.authTypeSupported.includes("login") && this.authType.includes("login")) await this.authWithLogin();
          else if (this.authTypeSupported.includes("cram-md5") && this.authType.includes("cram-md5")) await this.authWithCramMD5();
          else throw new Error("No supported auth method found.");
        }
      }
      async authWithPlain() {
        let e = l(`\0${this.credentials.username}\0${this.credentials.password}`).toBase64();
        await this.writeLine(`AUTH PLAIN ${e}`);
        let t = await this.readTimeout();
        if (!t.startsWith("2")) throw new Error(`Failed to plain authentication: ${t}`);
      }
      async authWithLogin() {
        await this.writeLine("AUTH LOGIN");
        let e = await this.readTimeout();
        if (!e.startsWith("3")) throw new Error("Invalid login: " + e);
        let t = l(this.credentials.username).toBase64();
        await this.writeLine(t);
        let r = await this.readTimeout();
        if (!r.startsWith("3")) throw new Error("Failed to login authentication: " + r);
        let n = l(this.credentials.password).toBase64();
        await this.writeLine(n);
        let i = await this.readTimeout();
        if (!i.startsWith("2")) throw new Error("Failed to login authentication: " + i);
      }
      async authWithCramMD5() {
        await this.writeLine("AUTH CRAM-MD5");
        let e = await this.readTimeout(), t = e.match(/^334\s+(.+)$/)?.pop();
        if (!t) throw new Error("Invalid CRAM-MD5 challenge: " + e);
        let r = atob(t), n = l(this.credentials.password), i = await crypto.subtle.importKey("raw", n, { name: "HMAC", hash: "MD5" }, false, ["sign"]), o = l(r), s = await crypto.subtle.sign("HMAC", i, o), h = Array.from(new Uint8Array(s)).map((y) => y.toString(16).padStart(2, "0")).join("");
        await this.writeLine(l(`${this.credentials.username} ${h}`).toBase64());
        let d = await this.readTimeout();
        if (!d.startsWith("2")) throw new Error("Failed to cram-md5 authentication: " + d);
      }
      async mail() {
        let e = `MAIL FROM: <${this.emailSending.from.email}>`;
        this.supportsDSN && (e += ` ${this.retBuilder()}`, this.emailSending?.dsnOverride?.envelopeId && (e += ` ENVID=${this.emailSending?.dsnOverride?.envelopeId}`)), await this.writeLine(e);
        let t = await this.readTimeout();
        if (!t.startsWith("2")) throw new Error(`Invalid ${e} ${t}`);
      }
      async rcpt() {
        let e = [...this.emailSending.to, ...this.emailSending.cc || [], ...this.emailSending.bcc || []];
        for (let t of e) {
          let r = `RCPT TO: <${t.email}>`;
          this.supportsDSN && (r += this.notificationBuilder()), await this.writeLine(r);
          let n = await this.readTimeout();
          if (!n.startsWith("2")) throw new Error(`Invalid ${r} ${n}`);
        }
      }
      async data() {
        await this.writeLine("DATA");
        let e = await this.readTimeout();
        if (!e.startsWith("3")) throw new Error(`Failed to send DATA: ${e}`);
      }
      async body() {
        await this.write(this.emailSending.getEmailData());
        let e = await this.readTimeout();
        if (!e.startsWith("2")) throw new Error("Failed send email body: " + e);
      }
      async rset() {
        await this.writeLine("RSET");
        let e = await this.readTimeout();
        if (!e.startsWith("2")) throw new Error(`Failed to reset: ${e}`);
      }
      notificationBuilder() {
        let e = [];
        return (this.emailSending?.dsnOverride?.NOTIFY && this.emailSending?.dsnOverride?.NOTIFY?.SUCCESS || !this.emailSending?.dsnOverride?.NOTIFY && this.dsn?.NOTIFY?.SUCCESS) && e.push("SUCCESS"), (this.emailSending?.dsnOverride?.NOTIFY && this.emailSending?.dsnOverride?.NOTIFY?.FAILURE || !this.emailSending?.dsnOverride?.NOTIFY && this.dsn?.NOTIFY?.FAILURE) && e.push("FAILURE"), (this.emailSending?.dsnOverride?.NOTIFY && this.emailSending?.dsnOverride?.NOTIFY?.DELAY || !this.emailSending?.dsnOverride?.NOTIFY && this.dsn?.NOTIFY?.DELAY) && e.push("DELAY"), e.length > 0 ? ` NOTIFY=${e.join(",")}` : " NOTIFY=NEVER";
      }
      retBuilder() {
        let e = [];
        return (this.emailSending?.dsnOverride?.RET && this.emailSending?.dsnOverride?.RET?.HEADERS || !this.emailSending?.dsnOverride?.RET && this.dsn?.RET?.HEADERS) && e.push("HDRS"), (this.emailSending?.dsnOverride?.RET && this.emailSending?.dsnOverride?.RET?.FULL || !this.emailSending?.dsnOverride?.RET && this.dsn?.RET?.FULL) && e.push("FULL"), e.length > 0 ? `RET=${e.join(",")}` : "";
      }
    };
  }
});

// node_modules/postal-mime/dist/esm/decode-strings.js
var textEncoder = new TextEncoder();
var isWsp = /* @__PURE__ */ __name((c2) => c2 === 32 || c2 === 9, "isWsp");
var base64Chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
var base64Lookup = new Uint8Array(256);
for (let i = 0; i < base64Chars.length; i++) {
  base64Lookup[base64Chars.charCodeAt(i)] = i;
}
function decodeBase64(base64) {
  let len = base64.length;
  while (len > 0 && base64.charAt(len - 1) === "=") {
    len--;
  }
  if (len % 4 === 1) {
    len--;
  }
  const remainder = len % 4;
  const bufferLength = Math.floor(len / 4) * 3 + (remainder ? remainder - 1 : 0);
  const arrayBuffer = new ArrayBuffer(bufferLength);
  const bytes = new Uint8Array(arrayBuffer);
  let p2 = 0;
  for (let i = 0; i < len; i += 4) {
    let encoded1 = base64Lookup[base64.charCodeAt(i)];
    let encoded2 = base64Lookup[base64.charCodeAt(i + 1)];
    let encoded3 = base64Lookup[base64.charCodeAt(i + 2)];
    let encoded4 = base64Lookup[base64.charCodeAt(i + 3)];
    bytes[p2++] = encoded1 << 2 | encoded2 >> 4;
    if (p2 < bufferLength) {
      bytes[p2++] = (encoded2 & 15) << 4 | encoded3 >> 2;
    }
    if (p2 < bufferLength) {
      bytes[p2++] = (encoded3 & 3) << 6 | encoded4 & 63;
    }
  }
  return arrayBuffer;
}
__name(decodeBase64, "decodeBase64");
var charsetAliases = /* @__PURE__ */ new Map([
  // Hebrew. The logical and explicit ordering variants share the iso-8859-8 index.
  ["iso88598i", "iso-8859-8"],
  ["iso88598e", "iso-8859-8"],
  // Japanese. WHATWG shift_jis is the Windows-31J index, so cp932 text decodes
  // identically, including the NEC and IBM extension rows.
  ["shiftjis", "shift_jis"],
  ["windows31j", "shift_jis"],
  ["mskanji", "shift_jis"],
  ["eucjp", "euc-jp"],
  // ISO-2022-JP, including the -1 / -2 supersets. Escape sequences outside plain
  // ISO-2022-JP (JIS X 0212, the non-Japanese G2 sets, and the SO/SI katakana shifts
  // cp50222 uses) decode to replacement characters, but the Japanese text around them
  // still comes out right.
  ["iso2022jp", "iso-2022-jp"],
  ["iso2022jp1", "iso-2022-jp"],
  ["iso2022jp2", "iso-2022-jp"],
  ["junet", "iso-2022-jp"],
  // Korean. The WHATWG euc-kr index is the extended cp949 / UHC index.
  ["euckr", "euc-kr"],
  ["uhc", "euc-kr"],
  // Thai.
  ["tis620", "windows-874"]
]);
var codePageAliases = /* @__PURE__ */ new Map([
  ["932", "shift_jis"],
  ["936", "gbk"],
  ["949", "euc-kr"],
  ["950", "big5"],
  ["874", "windows-874"],
  // Microsoft's EUC-JP and ISO-2022-JP variants. euc-jp and iso-2022-jp cover
  // everything they can express.
  ["51932", "euc-jp"],
  ["50220", "iso-2022-jp"],
  ["50221", "iso-2022-jp"],
  ["50222", "iso-2022-jp"]
]);
var codePagePattern = /^(?:cp|windows|ms|ibm)(\d+)$/;
function normalizeCharset(charset) {
  return charset.replace(/^(?:x-ms-|x-|cs)/, "").replace(/[\s._-]+/g, "");
}
__name(normalizeCharset, "normalizeCharset");
var ENCODING_LABELS = new Set([
  // UTF-8
  "unicode-1-1-utf-8 unicode11utf8 unicode20utf8 utf-8 utf8 x-unicode20utf8",
  // IBM866
  "866 cp866 csibm866 ibm866",
  // ISO-8859-2
  "csisolatin2 iso-8859-2 iso-ir-101 iso8859-2 iso88592 iso_8859-2 iso_8859-2:1987 l2 latin2",
  // ISO-8859-3
  "csisolatin3 iso-8859-3 iso-ir-109 iso8859-3 iso88593 iso_8859-3 iso_8859-3:1988 l3 latin3",
  // ISO-8859-4
  "csisolatin4 iso-8859-4 iso-ir-110 iso8859-4 iso88594 iso_8859-4 iso_8859-4:1988 l4 latin4",
  // ISO-8859-5
  "csisolatincyrillic cyrillic iso-8859-5 iso-ir-144 iso8859-5 iso88595 iso_8859-5 iso_8859-5:1988",
  // ISO-8859-6
  "arabic asmo-708 csiso88596e csiso88596i csisolatinarabic ecma-114 iso-8859-6 iso-8859-6-e",
  "iso-8859-6-i iso-ir-127 iso8859-6 iso88596 iso_8859-6 iso_8859-6:1987",
  // ISO-8859-7
  "csisolatingreek ecma-118 elot_928 greek greek8 iso-8859-7 iso-ir-126 iso8859-7 iso88597 iso_8859-7",
  "iso_8859-7:1987 sun_eu_greek",
  // ISO-8859-8
  "csiso88598e csisolatinhebrew hebrew iso-8859-8 iso-8859-8-e iso-ir-138 iso8859-8 iso88598 iso_8859-8",
  "iso_8859-8:1988 visual",
  // ISO-8859-8-I
  "csiso88598i iso-8859-8-i logical",
  // ISO-8859-10
  "csisolatin6 iso-8859-10 iso-ir-157 iso8859-10 iso885910 l6 latin6",
  // ISO-8859-13
  "iso-8859-13 iso8859-13 iso885913",
  // ISO-8859-14
  "iso-8859-14 iso8859-14 iso885914",
  // ISO-8859-15
  "csisolatin9 iso-8859-15 iso8859-15 iso885915 iso_8859-15 l9",
  // ISO-8859-16
  "iso-8859-16",
  // KOI8-R
  "cskoi8r koi koi8 koi8-r koi8_r",
  // KOI8-U
  "koi8-ru koi8-u",
  // macintosh
  "csmacintosh mac macintosh x-mac-roman",
  // windows-874
  "dos-874 iso-8859-11 iso8859-11 iso885911 tis-620 windows-874",
  // windows-1250
  "cp1250 windows-1250 x-cp1250",
  // windows-1251
  "cp1251 windows-1251 x-cp1251",
  // windows-1252
  "ansi_x3.4-1968 ascii cp1252 cp819 csisolatin1 ibm819 iso-8859-1 iso-ir-100 iso8859-1 iso88591",
  "iso_8859-1 iso_8859-1:1987 l1 latin1 us-ascii windows-1252 x-cp1252",
  // windows-1253
  "cp1253 windows-1253 x-cp1253",
  // windows-1254
  "cp1254 csisolatin5 iso-8859-9 iso-ir-148 iso8859-9 iso88599 iso_8859-9 iso_8859-9:1989 l5 latin5",
  "windows-1254 x-cp1254",
  // windows-1255
  "cp1255 windows-1255 x-cp1255",
  // windows-1256
  "cp1256 windows-1256 x-cp1256",
  // windows-1257
  "cp1257 windows-1257 x-cp1257",
  // windows-1258
  "cp1258 windows-1258 x-cp1258",
  // x-mac-cyrillic
  "x-mac-cyrillic x-mac-ukrainian",
  // GBK
  "chinese csgb2312 csiso58gb231280 gb2312 gb_2312 gb_2312-80 gbk iso-ir-58 x-gbk",
  // gb18030
  "gb18030",
  // Big5
  "big5 big5-hkscs cn-big5 csbig5 x-x-big5",
  // EUC-JP
  "cseucpkdfmtjapanese euc-jp x-euc-jp",
  // ISO-2022-JP
  "csiso2022jp iso-2022-jp",
  // Shift_JIS
  "csshiftjis ms932 ms_kanji shift-jis shift_jis sjis windows-31j x-sjis",
  // EUC-KR
  "cseuckr csksc56011987 euc-kr iso-ir-149 korean ks_c_5601-1987 ks_c_5601-1989 ksc5601 ksc_5601",
  "windows-949",
  // replacement
  "csiso2022kr hz-gb-2312 iso-2022-cn iso-2022-cn-ext iso-2022-kr replacement",
  // x-user-defined
  "x-user-defined"
].join(" ").split(" "));
var REPLACEMENT_LABELS = /* @__PURE__ */ new Set([
  "csiso2022kr",
  "hz-gb-2312",
  "iso-2022-cn",
  "iso-2022-cn-ext",
  "iso-2022-kr",
  "replacement"
]);
var replacementDecoder = {
  encoding: "replacement",
  decode: /* @__PURE__ */ __name((input2) => input2 && input2.byteLength ? "\uFFFD" : "", "decode")
};
var UTF16_LABELS = /* @__PURE__ */ new Map([
  ["utf-16", "utf-16"],
  ["utf16", "utf-16"],
  ["utf_16", "utf-16"],
  ["utf-16le", "utf-16le"],
  ["utf-16be", "utf-16be"]
]);
function resolveLabel(charset) {
  charset = (charset || "utf8").trim().toLowerCase();
  if (ENCODING_LABELS.has(charset)) {
    return charset;
  }
  const utf16 = UTF16_LABELS.get(charset);
  if (utf16) {
    return utf16;
  }
  const normalized = normalizeCharset(charset);
  const codePage = normalized.match(codePagePattern);
  const alias = codePage && codePageAliases.get(codePage[1]) || charsetAliases.get(normalized) || normalized;
  return ENCODING_LABELS.has(alias) ? alias : null;
}
__name(resolveLabel, "resolveLabel");
var decoders = /* @__PURE__ */ new Map();
function tryDecoder(label) {
  if (REPLACEMENT_LABELS.has(label)) {
    return replacementDecoder;
  }
  let decoder3 = decoders.get(label);
  if (decoder3 === void 0) {
    decoder3 = null;
    try {
      decoder3 = new TextDecoder(label);
    } catch {
    }
    decoders.set(label, decoder3);
  }
  return decoder3;
}
__name(tryDecoder, "tryDecoder");
var utf8Decoder = new TextDecoder();
function findDecoder(charset) {
  const label = resolveLabel(charset);
  return label ? tryDecoder(label) : null;
}
__name(findDecoder, "findDecoder");
function getDecoder(charset) {
  return findDecoder(charset) || tryDecoder("windows-1252") || utf8Decoder;
}
__name(getDecoder, "getDecoder");
var UTF16_ENCODINGS = /* @__PURE__ */ new Set(["utf-16le", "utf-16be"]);
var UTF16_UNORDERED_LABELS = /* @__PURE__ */ new Set(["utf-16"]);
function bomByteOrder(bytes) {
  if (bytes[0] === 254 && bytes[1] === 255) {
    return "utf-16be";
  }
  if (bytes[0] === 255 && bytes[1] === 254) {
    return "utf-16le";
  }
  return null;
}
__name(bomByteOrder, "bomByteOrder");
function isUtf8(bytes) {
  for (let i = 0; i < bytes.length; ) {
    const lead = bytes[i];
    if (lead < 128) {
      i++;
      continue;
    }
    let count;
    if (lead >= 194 && lead <= 223) {
      count = 1;
    } else if (lead >= 224 && lead <= 239) {
      count = 2;
    } else if (lead >= 240 && lead <= 244) {
      count = 3;
    } else {
      return false;
    }
    if (i + count >= bytes.length) {
      return false;
    }
    const second = bytes[i + 1];
    const min = lead === 224 ? 160 : lead === 240 ? 144 : 128;
    const max = lead === 237 ? 159 : lead === 244 ? 143 : 191;
    if (second < min || second > max) {
      return false;
    }
    for (let k = 2; k <= count; k++) {
      if ((bytes[i + k] & 192) !== 128) {
        return false;
      }
    }
    i += count + 1;
  }
  return true;
}
__name(isUtf8, "isUtf8");
function decodeUtf8OrWindows1252(bytes, utf8 = utf8Decoder) {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return isUtf8(view) ? utf8.decode(view) : getDecoder("windows-1252").decode(view);
}
__name(decodeUtf8OrWindows1252, "decodeUtf8OrWindows1252");
function decodeCharset(bytes, charset) {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const label = resolveLabel(charset);
  let decoder3 = label ? tryDecoder(label) : null;
  if (label && UTF16_UNORDERED_LABELS.has(label)) {
    const order = bomByteOrder(view);
    decoder3 = order && tryDecoder(order) || decoder3;
  }
  return decoder3 ? decoder3.decode(view) : decodeUtf8OrWindows1252(view);
}
__name(decodeCharset, "decodeCharset");
var META_PRESCAN_BYTES = 1024;
var CHARSET_ATTRIBUTE = /charset\s*=\s*["']?\s*([^\s"';>]+)/;
function sniffHtmlCharset(bytes) {
  const head = utf8Decoder.decode(bytes.subarray(0, META_PRESCAN_BYTES)).toLowerCase();
  let pos = 0;
  while ((pos = head.indexOf("<meta", pos)) >= 0) {
    let end = head.indexOf(">", pos);
    if (end < 0) {
      end = head.length;
    }
    const match2 = CHARSET_ATTRIBUTE.exec(head.slice(pos, end));
    if (match2) {
      return match2[1];
    }
    pos = end;
  }
  return null;
}
__name(sniffHtmlCharset, "sniffHtmlCharset");
function decodeText(bytes, charset, html) {
  const view = new Uint8Array(bytes);
  if (charset) {
    return decodeCharset(view, charset);
  }
  const sniffed = html ? sniffHtmlCharset(view) : null;
  const decoder3 = sniffed ? findDecoder(sniffed) : null;
  if (!decoder3 || UTF16_ENCODINGS.has(decoder3.encoding)) {
    return decodeUtf8OrWindows1252(view);
  }
  return (decoder3.encoding === "x-user-defined" ? getDecoder("windows-1252") : decoder3).decode(view);
}
__name(decodeText, "decodeText");
async function blobToArrayBuffer(blob) {
  if ("arrayBuffer" in blob) {
    return await blob.arrayBuffer();
  }
  const fr = new FileReader();
  return new Promise((resolve, reject) => {
    fr.onload = () => {
      resolve(fr.result);
    };
    fr.onerror = () => {
      reject(fr.error);
    };
    fr.readAsArrayBuffer(blob);
  });
}
__name(blobToArrayBuffer, "blobToArrayBuffer");
function hexNibble(c2) {
  if (c2 >= 48 && c2 <= 57) {
    return c2 - 48;
  }
  if (c2 >= 97 && c2 <= 102) {
    return c2 - 97 + 10;
  }
  if (c2 >= 65 && c2 <= 70) {
    return c2 - 65 + 10;
  }
  return -1;
}
__name(hexNibble, "hexNibble");
function foldLineBreaks(str3) {
  return str3.replace(/[\r\n]+/g, " ");
}
__name(foldLineBreaks, "foldLineBreaks");
function decodeWord(charset, encoding, str3) {
  let splitPos = charset.indexOf("*");
  if (splitPos >= 0) {
    charset = charset.slice(0, splitPos);
  }
  encoding = encoding.toUpperCase();
  let byteStr;
  if (encoding === "Q") {
    str3 = str3.replace(/=\s+([0-9a-fA-F])/g, "=$1").replace(/[_\s]/g, " ");
    let buf = textEncoder.encode(str3);
    let encodedBytes = [];
    for (let i = 0, len = buf.length; i < len; i++) {
      let c2 = buf[i];
      if (i <= len - 2 && c2 === 61) {
        let high = hexNibble(buf[i + 1]);
        let low = hexNibble(buf[i + 2]);
        if (high >= 0 && low >= 0) {
          encodedBytes.push(high << 4 | low);
          i += 2;
          continue;
        }
      }
      encodedBytes.push(c2);
    }
    byteStr = new ArrayBuffer(encodedBytes.length);
    let dataView = new DataView(byteStr);
    for (let i = 0, len = encodedBytes.length; i < len; i++) {
      dataView.setUint8(i, encodedBytes[i]);
    }
  } else if (encoding === "B") {
    byteStr = decodeBase64(str3.replace(/[^a-zA-Z0-9\+\/=]+/g, ""));
  } else {
    byteStr = textEncoder.encode(str3);
  }
  return foldLineBreaks(decodeCharset(byteStr, charset));
}
__name(decodeWord, "decodeWord");
var ENCODED_WORD_PATTERN = "=\\?([^?\\s]+)\\?([QqBb])\\?([^?]*)\\?=";
var ENCODED_WORD_REGEX = new RegExp(ENCODED_WORD_PATTERN, "g");
var WORD_SEPARATOR_REGEX = /^[ \t\r\n]+$/;
var ENCODED_WORDS_ONLY_REGEX = new RegExp(`^(?:${ENCODED_WORD_PATTERN}\\s*)+$`);
function isEncodedWordsOnly(str3) {
  return ENCODED_WORDS_ONLY_REGEX.test(str3);
}
__name(isEncodedWordsOnly, "isEncodedWordsOnly");
function splitEncodedWords(str3) {
  const tokens = [];
  ENCODED_WORD_REGEX.lastIndex = 0;
  let pos = 0;
  let match2;
  while (match2 = ENCODED_WORD_REGEX.exec(str3)) {
    if (match2.index > pos) {
      tokens.push({ text: str3.substring(pos, match2.index) });
    }
    tokens.push({ charset: match2[1], encoding: match2[2], encodedText: match2[3] });
    pos = match2.index + match2[0].length;
  }
  if (pos < str3.length) {
    tokens.push({ text: str3.substring(pos) });
  }
  return tokens;
}
__name(splitEncodedWords, "splitEncodedWords");
function canJoinWords(left, right) {
  const encoding = left.encoding.toUpperCase();
  if (left.charset !== right.charset || encoding !== right.encoding.toUpperCase()) {
    return false;
  }
  if (encoding === "B") {
    return left.encodedText.length % 4 === 0 && !left.padded;
  }
  return true;
}
__name(canJoinWords, "canJoinWords");
function renderTokens(tokens, joinWords) {
  let result = "";
  let pending = null;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.text !== void 0) {
      const nextToken = tokens[i + 1];
      if (pending && nextToken && nextToken.text === void 0 && WORD_SEPARATOR_REGEX.test(token.text)) {
        continue;
      }
      if (pending) {
        result += decodeWord(pending.charset, pending.encoding, pending.encodedText);
        pending = null;
      }
      result += token.text;
      continue;
    }
    if (pending && joinWords && canJoinWords(pending, token)) {
      pending.encodedText += token.encodedText;
      pending.padded = token.encodedText.endsWith("=");
      continue;
    }
    if (pending) {
      result += decodeWord(pending.charset, pending.encoding, pending.encodedText);
    }
    pending = {
      charset: token.charset,
      encoding: token.encoding,
      encodedText: token.encodedText,
      padded: token.encodedText.endsWith("=")
    };
  }
  if (pending) {
    result += decodeWord(pending.charset, pending.encoding, pending.encodedText);
  }
  return result;
}
__name(renderTokens, "renderTokens");
function decodeWords(str3) {
  const tokens = splitEncodedWords((str3 || "").toString());
  const result = renderTokens(tokens, true);
  return result.indexOf("\uFFFD") < 0 ? result : renderTokens(tokens, false);
}
__name(decodeWords, "decodeWords");
function decodeURIComponentWithCharset(encodedStr, charset) {
  charset = charset || "utf-8";
  let encodedBytes = [];
  for (let i = 0; i < encodedStr.length; i++) {
    let c2 = encodedStr.charAt(i);
    const high = c2 === "%" ? hexNibble(encodedStr.charCodeAt(i + 1)) : -1;
    const low = high >= 0 ? hexNibble(encodedStr.charCodeAt(i + 2)) : -1;
    if (low >= 0) {
      encodedBytes.push(high << 4 | low);
      i += 2;
    } else if (c2.charCodeAt(0) > 126) {
      const bytes = textEncoder.encode(c2);
      for (let j = 0; j < bytes.length; j++) {
        encodedBytes.push(bytes[j]);
      }
    } else {
      encodedBytes.push(c2.charCodeAt(0));
    }
  }
  const byteStr = new ArrayBuffer(encodedBytes.length);
  const dataView = new DataView(byteStr);
  for (let i = 0, len = encodedBytes.length; i < len; i++) {
    dataView.setUint8(i, encodedBytes[i]);
  }
  return decodeCharset(byteStr, charset);
}
__name(decodeURIComponentWithCharset, "decodeURIComponentWithCharset");
function decodeParameterValueContinuations(header2) {
  let paramKeys = /* @__PURE__ */ new Map();
  Object.keys(header2.params).forEach((key) => {
    let match2 = key.match(/\*((\d+)\*?)?$/);
    if (!match2) {
      return;
    }
    let actualKey = key.slice(0, match2.index).toLowerCase();
    let nr = Number(match2[2]) || 0;
    let paramVal = paramKeys.get(actualKey);
    if (!paramVal) {
      paramVal = {
        charset: null,
        values: []
      };
      paramKeys.set(actualKey, paramVal);
    }
    let value = header2.params[key];
    let encoded = match2[0].charAt(match2[0].length - 1) === "*";
    if (nr === 0 && encoded && (match2 = value.match(/^([^']*)'[^']*'(.*)$/))) {
      paramVal.charset = match2[1] || "utf-8";
      value = match2[2];
    }
    paramVal.values.push({ nr, value, encoded });
    delete header2.params[key];
  });
  paramKeys.forEach((paramVal, key) => {
    if (Object.prototype.hasOwnProperty.call(header2.params, key)) {
      return;
    }
    let result = "";
    let pending = "";
    for (let part of paramVal.values.sort((a3, b2) => a3.nr - b2.nr)) {
      if (part.encoded) {
        pending += part.value;
        continue;
      }
      if (pending) {
        result += decodeURIComponentWithCharset(pending, paramVal.charset);
        pending = "";
      }
      result += part.value;
    }
    if (pending) {
      result += decodeURIComponentWithCharset(pending, paramVal.charset);
    }
    header2.params[key] = result;
  });
}
__name(decodeParameterValueContinuations, "decodeParameterValueContinuations");

// node_modules/postal-mime/dist/esm/pass-through-decoder.js
var PassThroughDecoder = class {
  static {
    __name(this, "PassThroughDecoder");
  }
  constructor() {
    this.chunks = [];
    this.runBuffer = null;
    this.runStart = 0;
    this.runEnd = 0;
    this.pendingLineBreak = null;
  }
  // Whether the bytes sit in the run's buffer right at the end of the run
  continuesRun(bytes) {
    return bytes.buffer === this.runBuffer && bytes.byteOffset === this.runEnd;
  }
  flushRun() {
    if (this.runBuffer && this.runEnd > this.runStart) {
      this.chunks.push(new Uint8Array(this.runBuffer, this.runStart, this.runEnd - this.runStart));
    }
    this.runBuffer = null;
  }
  update(line, lineBreak) {
    const pending = this.pendingLineBreak;
    if (pending && this.continuesRun(pending) && line.buffer === this.runBuffer && line.byteOffset === this.runEnd + pending.byteLength) {
      this.runEnd = line.byteOffset + line.byteLength;
    } else {
      this.flushRun();
      if (pending) {
        this.chunks.push(pending);
      }
      this.runBuffer = line.buffer;
      this.runStart = line.byteOffset;
      this.runEnd = line.byteOffset + line.byteLength;
    }
    this.pendingLineBreak = lineBreak;
  }
  // A part ended by the end of the message has no boundary to own its final line
  // break, so there it stays content
  finalize(boundaryEnded = false) {
    const pending = this.pendingLineBreak;
    if (!boundaryEnded && pending) {
      if (this.continuesRun(pending)) {
        this.runEnd += pending.byteLength;
      } else {
        this.flushRun();
        this.chunks.push(pending);
      }
    }
    this.flushRun();
    return blobToArrayBuffer(new Blob(this.chunks, { type: "application/octet-stream" }));
  }
};

// node_modules/postal-mime/dist/esm/chunk-writer.js
var ChunkWriter = class {
  static {
    __name(this, "ChunkWriter");
  }
  constructor(maxChunkSize = 100 * 1024) {
    this.maxChunkSize = maxChunkSize;
    this.buffer = null;
    this.bufferPos = 0;
    this.chunks = [];
  }
  writeByte(byte) {
    if (!this.buffer || this.bufferPos >= this.buffer.length) {
      this.flush();
      this.buffer ??= new Uint8Array(this.maxChunkSize);
    }
    this.buffer[this.bufferPos++] = byte;
  }
  // Copied in runs rather than a byte at a time
  writeBytes(bytes, start = 0, end = bytes.length) {
    while (start < end) {
      if (!this.buffer || this.bufferPos >= this.buffer.length) {
        this.flush();
        this.buffer ??= new Uint8Array(this.maxChunkSize);
      }
      const count = Math.min(end - start, this.buffer.length - this.bufferPos);
      this.buffer.set(bytes.subarray(start, start + count), this.bufferPos);
      this.bufferPos += count;
      start += count;
    }
  }
  /**
   * Keeps a buffer the caller hands over and will not touch again. A large one is kept as
   * a chunk of its own instead of being copied, a small one is copied like any other write.
   */
  append(bytes) {
    if (bytes.length >= this.maxChunkSize / 2) {
      this.flush();
      this.chunks.push(bytes);
    } else {
      this.writeBytes(bytes);
    }
  }
  flush() {
    if (this.buffer && this.bufferPos) {
      this.chunks.push(this.buffer.slice(0, this.bufferPos));
      this.bufferPos = 0;
    }
  }
  finalize() {
    this.flush();
    return blobToArrayBuffer(new Blob(this.chunks, { type: "application/octet-stream" }));
  }
};

// node_modules/postal-mime/dist/esm/base64-decoder.js
var Base64Decoder = class {
  static {
    __name(this, "Base64Decoder");
  }
  constructor(opts) {
    opts = opts || {};
    this.decoder = opts.decoder || new TextDecoder();
    this.maxChunkSize = 100 * 1024;
    this.output = new ChunkWriter();
    this.remainder = "";
  }
  pushChunk(base64Str) {
    if (base64Str.length) {
      this.output.append(new Uint8Array(decodeBase64(base64Str)));
    }
  }
  flushRemainder() {
    this.pushChunk(this.remainder);
    this.remainder = "";
  }
  update(buffer) {
    let str3 = this.decoder.decode(buffer).replace(/[^a-zA-Z0-9+/=]+/g, "");
    let start = 0;
    let end;
    while ((end = str3.indexOf("=", start)) >= 0) {
      this.remainder += str3.substring(start, end);
      this.flushRemainder();
      start = end + 1;
    }
    this.remainder += str3.substring(start);
    if (this.remainder.length >= this.maxChunkSize) {
      const alignedLength = Math.floor(this.remainder.length / 4) * 4;
      this.pushChunk(this.remainder.substring(0, alignedLength));
      this.remainder = this.remainder.substring(alignedLength);
    }
  }
  finalize() {
    this.flushRemainder();
    return this.output.finalize();
  }
};

// node_modules/postal-mime/dist/esm/qp-decoder.js
var CHR_EQUALS = 61;
var QPDecoder = class {
  static {
    __name(this, "QPDecoder");
  }
  constructor() {
    this.output = new ChunkWriter();
    this.pendingLineBreak = null;
  }
  writeLineBreak() {
    if (this.pendingLineBreak) {
      this.output.writeBytes(this.pendingLineBreak);
    }
  }
  // Quoted-printable source is 7 bit by definition, so it is decoded byte by byte and
  // the result is handed on as bytes. Running the body charset over the encoded source
  // instead corrupted every part whose charset was not ASCII compatible: the same
  // content that decoded correctly in base64 came out as mojibake in quoted-printable.
  //
  // As in PassThroughDecoder, a hard line break is only written once the next line
  // arrives, so the CRLF that belongs to a following boundary is not decoded as content,
  // and the break written is the one the line came with.
  update(line, lineBreak) {
    this.writeLineBreak();
    let len = line.length;
    while (len > 0 && isWsp(line[len - 1])) {
      len--;
    }
    const softBreak = len > 0 && line[len - 1] === CHR_EQUALS;
    if (softBreak) {
      len--;
    }
    let literalStart = 0;
    for (let i = 0; i < len; i++) {
      if (line[i] !== CHR_EQUALS || i + 2 >= len) {
        continue;
      }
      const high = hexNibble(line[i + 1]);
      const low = hexNibble(line[i + 2]);
      if (high < 0 || low < 0) {
        continue;
      }
      this.output.writeBytes(line, literalStart, i);
      this.output.writeByte(high << 4 | low);
      i += 2;
      literalStart = i + 1;
    }
    this.output.writeBytes(line, literalStart, len);
    this.pendingLineBreak = softBreak ? null : lineBreak;
  }
  // see PassThroughDecoder.finalize
  finalize(boundaryEnded = false) {
    if (!boundaryEnded) {
      this.writeLineBreak();
    }
    return this.output.finalize();
  }
};

// node_modules/postal-mime/dist/esm/errors.js
var ERROR_TYPES = {
  EINVALIDOPTION: TypeError,
  EINVALIDINPUT: TypeError,
  EPARSERREUSED: Error,
  EMAXNESTINGDEPTH: Error,
  EMAXHEADERSIZE: Error,
  EMAXPARTCOUNT: Error,
  EMAXFORWARDEDADDRESSES: Error
};
function createError(code, message2) {
  const error = new ERROR_TYPES[code](message2);
  error.code = code;
  return error;
}
__name(createError, "createError");

// node_modules/postal-mime/dist/esm/mime-node.js
var headerDecoder = new TextDecoder("utf-8", { ignoreBOM: true });
var FLOWED_JOIN_INTERVAL = 4096;
var HEADER_LINE_MIN_COST = 64;
var trimWsp = /* @__PURE__ */ __name((str3) => {
  let start = 0;
  let end = str3.length;
  while (start < end && isWsp(str3.charCodeAt(start))) {
    start++;
  }
  while (end > start && isWsp(str3.charCodeAt(end - 1))) {
    end--;
  }
  return str3.slice(start, end);
}, "trimWsp");
var FIELD_START = /^(?:From |[!-9;-~]*[ \t]*:)/;
var CONTENT_HEADERS = /* @__PURE__ */ new Set([
  "content-type",
  "content-transfer-encoding",
  "content-disposition",
  "content-id",
  "content-description"
]);
var MimeNode = class {
  static {
    __name(this, "MimeNode");
  }
  constructor(options2) {
    this.options = options2;
    this.postalMime = options2.postalMime;
    const limits = this.postalMime.limits;
    this.postalMime.counters.partCount++;
    if (this.postalMime.counters.partCount > limits.maxPartCount) {
      throw createError("EMAXPARTCOUNT", `Maximum MIME part count of ${limits.maxPartCount} parts exceeded`);
    }
    this.childNodes = [];
    this.finalizedChildCount = 0;
    if (options2.parentNode) {
      this.parentNode = options2.parentNode;
      this.depth = this.parentNode.depth + 1;
      if (this.depth > limits.maxNestingDepth) {
        throw createError("EMAXNESTINGDEPTH", `Maximum MIME nesting depth of ${limits.maxNestingDepth} levels exceeded`);
      }
      options2.parentNode.childNodes.push(this);
    } else {
      this.depth = 0;
    }
    this.state = "header";
    this.headerLines = [];
    const parentMultipartType = options2.parentMultipartType || null;
    const defaultContentType = parentMultipartType === "digest" ? "message/rfc822" : "text/plain";
    this.contentType = {
      value: defaultContentType,
      parsed: { value: defaultContentType, params: {} },
      multipart: false
    };
    this.contentTransferEncoding = {
      value: "8bit",
      encoding: ""
    };
    this.contentDisposition = {
      value: "",
      parsed: { value: "", params: {} }
    };
    this.headers = [];
    this.rawHeaderLines = [];
    this.contentDecoder = null;
    this.content = null;
  }
  // `transferEncoding` is the lowercased token of the header, see processHeaders. It is
  // matched whole: `x-base64` or `7bit-base64` is no encoding Python or mailparser
  // decode, and decoding it here rendered as markup a body every other reader keeps as
  // inert base64
  setupContentDecoder(transferEncoding) {
    if (transferEncoding === "base64") {
      this.contentDecoder = new Base64Decoder();
    } else if (transferEncoding === "quoted-printable") {
      this.contentDecoder = new QPDecoder();
    } else {
      this.contentDecoder = new PassThroughDecoder();
    }
  }
  // `boundaryEnded` tells that the part was ended by a multipart boundary, which owns
  // the line break after the last line of the part (RFC 2046 5.1.1)
  async finalize(boundaryEnded = false) {
    if (this.state === "finished") {
      return;
    }
    if (this.state === "header") {
      this.endHeaders();
    }
    this.postalMime.boundaries.remove(this);
    await this.finalizeChildNodes(boundaryEnded);
    this.content = this.contentDecoder ? await this.contentDecoder.finalize(boundaryEnded) : null;
    this.contentDecoder = null;
    this.state = "finished";
  }
  async finalizeChildNodes(boundaryEnded = false) {
    while (this.finalizedChildCount < this.childNodes.length) {
      await this.childNodes[this.finalizedChildCount++].finalize(boundaryEnded);
    }
  }
  // Strip RFC 822 comments (parenthesized text) from structured header values.
  //
  // Inside an unquoted parameter value a parenthesis that continues the current token is
  // content, because `filename=Invoice(1).pdf` is a filename and not a token followed by
  // a comment, and deleting the parens silently renames the attachment.
  stripComments(str3) {
    let result = "";
    let depth = 0;
    let escaped = false;
    let inQuote = false;
    let commentStart = -1;
    let inParameterValue = false;
    let runStart = 0;
    const drop = /* @__PURE__ */ __name((i) => {
      result += str3.slice(runStart, i);
      runStart = i + 1;
    }, "drop");
    let keptAny = false;
    let endsWithWsp = false;
    const keep = /* @__PURE__ */ __name((i) => {
      keptAny = true;
      endsWithWsp = isWsp(str3.charCodeAt(i));
    }, "keep");
    const opensComment = /* @__PURE__ */ __name(() => !inParameterValue || !keptAny || endsWithWsp, "opensComment");
    for (let i = 0; i < str3.length; i++) {
      const chr = str3.charAt(i);
      if (escaped) {
        escaped = false;
      } else if (chr === "\\") {
        escaped = true;
      } else if (chr === '"' && depth === 0) {
        inQuote = !inQuote;
      } else if (!inQuote) {
        if (chr === "(" && opensComment()) {
          if (depth === 0) {
            commentStart = i;
          }
          depth++;
          drop(i);
          continue;
        }
        if (chr === ")" && depth > 0) {
          depth--;
          drop(i);
          continue;
        }
        if (depth === 0) {
          if (chr === "=") {
            inParameterValue = true;
          } else if (chr === ";") {
            inParameterValue = false;
          }
        }
      }
      if (depth === 0) {
        keep(i);
      } else {
        drop(i);
      }
    }
    if (depth === 0) {
      return result + str3.slice(runStart);
    }
    return str3.indexOf(";", commentStart) < 0 ? result + str3.slice(runStart) : str3;
  }
  parseStructuredHeader(str3) {
    str3 = this.stripComments(str3);
    let response = {
      value: "",
      params: {}
    };
    let key = false;
    let value = "";
    let stage = "value";
    let pendingSpace = "";
    let quoteClosed = false;
    let quote2 = false;
    let escaped = false;
    let chr;
    const flushSpace = /* @__PURE__ */ __name(() => {
      if (value.length) {
        value += pendingSpace;
      }
      pendingSpace = "";
    }, "flushSpace");
    let runStart = -1;
    const closeRun = /* @__PURE__ */ __name((end) => {
      if (runStart >= 0) {
        value += str3.slice(runStart, end);
        runStart = -1;
      }
    }, "closeRun");
    const addChr = /* @__PURE__ */ __name((i) => {
      if (runStart < 0) {
        flushSpace();
        runStart = i;
      }
    }, "addChr");
    const takeValue = /* @__PURE__ */ __name(() => {
      const result = value;
      value = "";
      pendingSpace = "";
      quoteClosed = false;
      return result;
    }, "takeValue");
    const storeParam = /* @__PURE__ */ __name((name, result) => {
      if (name && !Object.prototype.hasOwnProperty.call(response.params, name)) {
        response.params[name] = result;
      }
    }, "storeParam");
    const storeValue = /* @__PURE__ */ __name(() => {
      const result = takeValue();
      if (key === false) {
        response.value = result;
      } else {
        storeParam(key, result);
      }
    }, "storeValue");
    const storeEmptyKey = /* @__PURE__ */ __name(() => {
      storeParam(takeValue().trim().toLowerCase(), "");
    }, "storeEmptyKey");
    for (let i = 0, len = str3.length; i < len; i++) {
      chr = str3.charAt(i);
      switch (stage) {
        case "key":
          if (chr === "=") {
            closeRun(i);
            key = takeValue().trim().toLowerCase();
            stage = "value";
            break;
          }
          if (chr === ";") {
            closeRun(i);
            storeEmptyKey();
            break;
          }
          if (runStart < 0) {
            runStart = i;
          }
          break;
        case "value":
          if (quoteClosed && chr !== ";") {
            escaped = false;
            break;
          }
          if (escaped) {
            addChr(i);
          } else if (quote2 && chr === "\\") {
            closeRun(i);
            escaped = true;
            continue;
          } else if (quote2 && chr === quote2) {
            closeRun(i);
            quote2 = false;
            quoteClosed = true;
          } else if (!quote2 && chr === '"') {
            closeRun(i);
            quote2 = chr;
            flushSpace();
          } else if (!quote2 && chr === ";") {
            closeRun(i);
            storeValue();
            stage = "key";
          } else if (!quote2 && (chr === " " || chr === "	")) {
            closeRun(i);
            pendingSpace += chr;
          } else {
            addChr(i);
          }
          escaped = false;
          break;
      }
    }
    closeRun(str3.length);
    if (stage === "value") {
      storeValue();
    } else {
      storeEmptyKey();
    }
    if (response.value) {
      response.value = response.value.toLowerCase();
    }
    decodeParameterValueContinuations(response);
    return response;
  }
  // Unfolds format=flowed text (RFC 3676 4.1). A line is read as its quote marks, one
  // space of stuffing and its content, in that order, and a line whose content ends in a
  // space is flowed: the next line of the same quote depth continues its paragraph. The
  // paragraph ends at a fixed line, at a change of quote depth and at the signature
  // separator, which is neither flowed nor fixed. Joining a quoted paragraph used to
  // leave the quote marks of the continuation lines inside the text, so a quoted reply
  // read `> one > two` instead of `> one two`.
  //
  // The quote marks and stuffing of the first line of a paragraph are kept as they were
  // written, so a fixed quoted line comes out exactly as it went in. An unquoted stuffed
  // line loses its stuffing, which is all the stuffing is for.
  decodeFlowedText(str3, delSp) {
    const chunks = [];
    let parts = [];
    let flowed = false;
    let depth = 0;
    for (let lineStart = 0; lineStart <= str3.length; ) {
      let lineEnd = str3.indexOf("\n", lineStart);
      if (lineEnd < 0) {
        lineEnd = str3.length;
      }
      const line = str3.slice(lineStart, lineEnd);
      let quoteDepth = 0;
      while (line.charCodeAt(quoteDepth) === 62) {
        quoteDepth++;
      }
      const contentStart = line.charCodeAt(quoteDepth) === 32 ? quoteDepth + 1 : quoteDepth;
      const content = line.slice(contentStart);
      const isSignature = content === "-- ";
      if (flowed && quoteDepth === depth && !isSignature) {
        if (delSp) {
          const last = parts[parts.length - 1];
          parts[parts.length - 1] = last.slice(0, -1);
        }
        parts.push(content);
      } else {
        if (lineStart) {
          parts.push("\n");
        }
        parts.push(quoteDepth ? line : content);
      }
      flowed = !isSignature && content.endsWith(" ");
      depth = quoteDepth;
      if (parts.length >= FLOWED_JOIN_INTERVAL) {
        const last = parts.pop();
        chunks.push(parts.join(""));
        parts = [last];
      }
      lineStart = lineEnd + 1;
    }
    chunks.push(parts.join(""));
    return chunks.join("");
  }
  getTextContent() {
    if (!this.content) {
      return "";
    }
    let str3 = decodeText(this.content, this.contentType.parsed.params.charset, this.contentType.parsed.value === "text/html").replace(/\r\n/g, "\n");
    if (this.contentType.parsed.value === "text/plain" && /^flowed$/i.test(this.contentType.parsed.params.format)) {
      str3 = this.decodeFlowedText(str3, /^yes$/i.test(this.contentType.parsed.params.delsp));
    }
    return str3;
  }
  processHeaders() {
    let foldedLines = [];
    for (let line of this.headerLines) {
      if (foldedLines.length && /^[ \t]/.test(line)) {
        foldedLines[foldedLines.length - 1].push(line);
      } else {
        foldedLines.push([line]);
      }
    }
    let seenContentHeaders = /* @__PURE__ */ new Set();
    for (let parts of foldedLines) {
      let rawLine = parts.join("\n");
      let sep = rawLine.indexOf(":");
      let rawKey2 = sep < 0 ? rawLine : rawLine.slice(0, sep);
      this.rawHeaderLines.push({
        key: rawKey2.toLowerCase(),
        line: rawLine
      });
      let unfoldedLine = parts.join("");
      sep = unfoldedLine.indexOf(":");
      let key = sep < 0 ? unfoldedLine : unfoldedLine.slice(0, sep);
      let value = sep < 0 ? "" : trimWsp(foldLineBreaks(unfoldedLine.slice(sep + 1)));
      this.headers.push({ key: key.toLowerCase(), originalKey: key, value });
      const lowerKey = key.toLowerCase();
      if (CONTENT_HEADERS.has(lowerKey) && !seenContentHeaders.has(lowerKey)) {
        seenContentHeaders.add(lowerKey);
        switch (lowerKey) {
          case "content-type":
            this.contentType.value = value;
            break;
          case "content-transfer-encoding":
            this.contentTransferEncoding.value = value;
            break;
          case "content-disposition":
            this.contentDisposition.value = value;
            break;
          case "content-id":
            this.contentId = value;
            break;
          case "content-description":
            this.contentDescription = value;
            break;
        }
      }
    }
    this.contentType.parsed = this.parseStructuredHeader(this.contentType.value);
    this.contentType.multipart = /^multipart\//i.test(this.contentType.parsed.value) ? this.contentType.parsed.value.slice(this.contentType.parsed.value.indexOf("/") + 1) : false;
    let boundary = this.contentType.multipart ? (this.contentType.parsed.params.boundary || "").trimEnd() : "";
    if (/[^\x00-\x7f]/.test(boundary)) {
      boundary = "";
    }
    if (this.contentType.multipart && !boundary) {
      this.contentType.parsed.value = "text/plain";
      this.contentType.multipart = false;
    }
    if (this.contentType.multipart) {
      this.postalMime.boundaries.push(boundary, this);
    }
    this.contentDisposition.parsed = this.parseStructuredHeader(this.contentDisposition.value);
    const disposition = this.contentDisposition.parsed.value;
    const dispositionEnd = disposition.search(/[ \t]/);
    if (dispositionEnd >= 0) {
      this.contentDisposition.parsed.value = disposition.slice(0, dispositionEnd);
    }
    this.contentTransferEncoding.encoding = (this.stripComments(this.contentTransferEncoding.value).toLowerCase().match(/^[ \t]*([\w-]+)/) || ["", ""])[1];
    this.setupContentDecoder(this.contentTransferEncoding.encoding);
    this.headerLines = [];
  }
  // Ends the header section and sets up the body
  endHeaders() {
    this.state = "body";
    this.processHeaders();
  }
  // Returns true when the line was not consumed: the headers ended with the line before
  // it, and the parser has to read it again, since the boundary this part declares was
  // not known yet when the line was checked for one
  feed(line, lineBreak) {
    switch (this.state) {
      case "header": {
        if (!line.length) {
          this.endHeaders();
          return false;
        }
        this.postalMime.counters.headerSize += Math.max(line.length, HEADER_LINE_MIN_COST);
        const maxHeadersSize = this.postalMime.limits.maxHeadersSize;
        if (this.postalMime.counters.headerSize > maxHeadersSize) {
          throw createError("EMAXHEADERSIZE", `Maximum header size of ${maxHeadersSize} bytes exceeded`);
        }
        const text2 = decodeUtf8OrWindows1252(line, headerDecoder);
        if (!isWsp(line[0]) && !FIELD_START.test(text2)) {
          this.endHeaders();
          return true;
        }
        this.headerLines.push(text2);
        break;
      }
      case "body":
        if (this.contentDecoder) {
          this.contentDecoder.update(line, lineBreak);
        }
        break;
    }
    return false;
  }
};

// node_modules/postal-mime/dist/esm/boundary-stack.js
var keyDecoder = new TextDecoder("utf-8", { ignoreBOM: true });
var BoundaryStack = class {
  static {
    __name(this, "BoundaryStack");
  }
  constructor() {
    this.byValue = /* @__PURE__ */ new Map();
    this.byNode = /* @__PURE__ */ new Map();
    this.lengths = /* @__PURE__ */ new Map();
    this.nextOrder = 0;
  }
  get size() {
    return this.byNode.size;
  }
  /** Registers the boundary of a multipart node, which must be ASCII and not end in whitespace */
  push(value, node) {
    const boundary = { value, node, order: this.nextOrder++ };
    const list = this.byValue.get(value);
    if (list) {
      list.push(boundary);
    } else {
      this.byValue.set(value, [boundary]);
    }
    this.byNode.set(node, boundary);
    this.lengths.set(value.length, (this.lengths.get(value.length) || 0) + 1);
  }
  /** Removes the boundary of a node, if it registered one */
  remove(node) {
    const boundary = this.byNode.get(node);
    if (!boundary) {
      return;
    }
    this.byNode.delete(node);
    const list = this.byValue.get(boundary.value);
    if (list.length === 1) {
      this.byValue.delete(boundary.value);
    } else {
      list.splice(list.indexOf(boundary), 1);
    }
    const count = this.lengths.get(boundary.value.length) - 1;
    if (count) {
      this.lengths.set(boundary.value.length, count);
    } else {
      this.lengths.delete(boundary.value.length);
    }
  }
  /**
   * Finds the boundary a line delimits or terminates: `--` and the boundary, optionally
   * `--`, then optional whitespace (RFC 2046 5.1.1). When the line matches more than one
   * open boundary, the outermost wins: a boundary may not appear inside the parts it
   * delimits, and when a nested multipart declares the boundary of an ancestor anyway, or
   * one that the ancestor's terminator matches, the ancestor's delimiter is the one every
   * other parser reads the line as. Reading it as the nested one instead gave the nested
   * multipart parts, and an attachment after the ancestor's terminator, that Python and
   * Go leave in the epilogue.
   */
  match(line) {
    if (!this.byNode.size || line.length <= 2 || line[0] !== 45 || line[1] !== 45) {
      return null;
    }
    let end = line.length;
    while (end > 2 && isWsp(line[end - 1])) {
      end--;
    }
    const delimiter = this.find(line, end);
    const terminator = end - 2 >= 2 && line[end - 1] === 45 && line[end - 2] === 45 ? this.find(line, end - 2) : null;
    if (terminator && (!delimiter || terminator.order < delimiter.order)) {
      return { node: terminator.node, isTerminator: true };
    }
    return delimiter ? { node: delimiter.node, isTerminator: false } : null;
  }
  // the outermost open boundary equal to line[2..end]
  find(line, end) {
    if (!this.lengths.has(end - 2)) {
      return null;
    }
    const list = this.byValue.get(keyDecoder.decode(line.subarray(2, end)));
    return list ? list[0] : null;
  }
};

// node_modules/postal-mime/dist/esm/html-entities.js
var htmlEntities = {
  "&AElig": "\xC6",
  "&AElig;": "\xC6",
  "&AMP": "&",
  "&AMP;": "&",
  "&Aacute": "\xC1",
  "&Aacute;": "\xC1",
  "&Abreve;": "\u0102",
  "&Acirc": "\xC2",
  "&Acirc;": "\xC2",
  "&Acy;": "\u0410",
  "&Afr;": "\u{1D504}",
  "&Agrave": "\xC0",
  "&Agrave;": "\xC0",
  "&Alpha;": "\u0391",
  "&Amacr;": "\u0100",
  "&And;": "\u2A53",
  "&Aogon;": "\u0104",
  "&Aopf;": "\u{1D538}",
  "&ApplyFunction;": "\u2061",
  "&Aring": "\xC5",
  "&Aring;": "\xC5",
  "&Ascr;": "\u{1D49C}",
  "&Assign;": "\u2254",
  "&Atilde": "\xC3",
  "&Atilde;": "\xC3",
  "&Auml": "\xC4",
  "&Auml;": "\xC4",
  "&Backslash;": "\u2216",
  "&Barv;": "\u2AE7",
  "&Barwed;": "\u2306",
  "&Bcy;": "\u0411",
  "&Because;": "\u2235",
  "&Bernoullis;": "\u212C",
  "&Beta;": "\u0392",
  "&Bfr;": "\u{1D505}",
  "&Bopf;": "\u{1D539}",
  "&Breve;": "\u02D8",
  "&Bscr;": "\u212C",
  "&Bumpeq;": "\u224E",
  "&CHcy;": "\u0427",
  "&COPY": "\xA9",
  "&COPY;": "\xA9",
  "&Cacute;": "\u0106",
  "&Cap;": "\u22D2",
  "&CapitalDifferentialD;": "\u2145",
  "&Cayleys;": "\u212D",
  "&Ccaron;": "\u010C",
  "&Ccedil": "\xC7",
  "&Ccedil;": "\xC7",
  "&Ccirc;": "\u0108",
  "&Cconint;": "\u2230",
  "&Cdot;": "\u010A",
  "&Cedilla;": "\xB8",
  "&CenterDot;": "\xB7",
  "&Cfr;": "\u212D",
  "&Chi;": "\u03A7",
  "&CircleDot;": "\u2299",
  "&CircleMinus;": "\u2296",
  "&CirclePlus;": "\u2295",
  "&CircleTimes;": "\u2297",
  "&ClockwiseContourIntegral;": "\u2232",
  "&CloseCurlyDoubleQuote;": "\u201D",
  "&CloseCurlyQuote;": "\u2019",
  "&Colon;": "\u2237",
  "&Colone;": "\u2A74",
  "&Congruent;": "\u2261",
  "&Conint;": "\u222F",
  "&ContourIntegral;": "\u222E",
  "&Copf;": "\u2102",
  "&Coproduct;": "\u2210",
  "&CounterClockwiseContourIntegral;": "\u2233",
  "&Cross;": "\u2A2F",
  "&Cscr;": "\u{1D49E}",
  "&Cup;": "\u22D3",
  "&CupCap;": "\u224D",
  "&DD;": "\u2145",
  "&DDotrahd;": "\u2911",
  "&DJcy;": "\u0402",
  "&DScy;": "\u0405",
  "&DZcy;": "\u040F",
  "&Dagger;": "\u2021",
  "&Darr;": "\u21A1",
  "&Dashv;": "\u2AE4",
  "&Dcaron;": "\u010E",
  "&Dcy;": "\u0414",
  "&Del;": "\u2207",
  "&Delta;": "\u0394",
  "&Dfr;": "\u{1D507}",
  "&DiacriticalAcute;": "\xB4",
  "&DiacriticalDot;": "\u02D9",
  "&DiacriticalDoubleAcute;": "\u02DD",
  "&DiacriticalGrave;": "`",
  "&DiacriticalTilde;": "\u02DC",
  "&Diamond;": "\u22C4",
  "&DifferentialD;": "\u2146",
  "&Dopf;": "\u{1D53B}",
  "&Dot;": "\xA8",
  "&DotDot;": "\u20DC",
  "&DotEqual;": "\u2250",
  "&DoubleContourIntegral;": "\u222F",
  "&DoubleDot;": "\xA8",
  "&DoubleDownArrow;": "\u21D3",
  "&DoubleLeftArrow;": "\u21D0",
  "&DoubleLeftRightArrow;": "\u21D4",
  "&DoubleLeftTee;": "\u2AE4",
  "&DoubleLongLeftArrow;": "\u27F8",
  "&DoubleLongLeftRightArrow;": "\u27FA",
  "&DoubleLongRightArrow;": "\u27F9",
  "&DoubleRightArrow;": "\u21D2",
  "&DoubleRightTee;": "\u22A8",
  "&DoubleUpArrow;": "\u21D1",
  "&DoubleUpDownArrow;": "\u21D5",
  "&DoubleVerticalBar;": "\u2225",
  "&DownArrow;": "\u2193",
  "&DownArrowBar;": "\u2913",
  "&DownArrowUpArrow;": "\u21F5",
  "&DownBreve;": "\u0311",
  "&DownLeftRightVector;": "\u2950",
  "&DownLeftTeeVector;": "\u295E",
  "&DownLeftVector;": "\u21BD",
  "&DownLeftVectorBar;": "\u2956",
  "&DownRightTeeVector;": "\u295F",
  "&DownRightVector;": "\u21C1",
  "&DownRightVectorBar;": "\u2957",
  "&DownTee;": "\u22A4",
  "&DownTeeArrow;": "\u21A7",
  "&Downarrow;": "\u21D3",
  "&Dscr;": "\u{1D49F}",
  "&Dstrok;": "\u0110",
  "&ENG;": "\u014A",
  "&ETH": "\xD0",
  "&ETH;": "\xD0",
  "&Eacute": "\xC9",
  "&Eacute;": "\xC9",
  "&Ecaron;": "\u011A",
  "&Ecirc": "\xCA",
  "&Ecirc;": "\xCA",
  "&Ecy;": "\u042D",
  "&Edot;": "\u0116",
  "&Efr;": "\u{1D508}",
  "&Egrave": "\xC8",
  "&Egrave;": "\xC8",
  "&Element;": "\u2208",
  "&Emacr;": "\u0112",
  "&EmptySmallSquare;": "\u25FB",
  "&EmptyVerySmallSquare;": "\u25AB",
  "&Eogon;": "\u0118",
  "&Eopf;": "\u{1D53C}",
  "&Epsilon;": "\u0395",
  "&Equal;": "\u2A75",
  "&EqualTilde;": "\u2242",
  "&Equilibrium;": "\u21CC",
  "&Escr;": "\u2130",
  "&Esim;": "\u2A73",
  "&Eta;": "\u0397",
  "&Euml": "\xCB",
  "&Euml;": "\xCB",
  "&Exists;": "\u2203",
  "&ExponentialE;": "\u2147",
  "&Fcy;": "\u0424",
  "&Ffr;": "\u{1D509}",
  "&FilledSmallSquare;": "\u25FC",
  "&FilledVerySmallSquare;": "\u25AA",
  "&Fopf;": "\u{1D53D}",
  "&ForAll;": "\u2200",
  "&Fouriertrf;": "\u2131",
  "&Fscr;": "\u2131",
  "&GJcy;": "\u0403",
  "&GT": ">",
  "&GT;": ">",
  "&Gamma;": "\u0393",
  "&Gammad;": "\u03DC",
  "&Gbreve;": "\u011E",
  "&Gcedil;": "\u0122",
  "&Gcirc;": "\u011C",
  "&Gcy;": "\u0413",
  "&Gdot;": "\u0120",
  "&Gfr;": "\u{1D50A}",
  "&Gg;": "\u22D9",
  "&Gopf;": "\u{1D53E}",
  "&GreaterEqual;": "\u2265",
  "&GreaterEqualLess;": "\u22DB",
  "&GreaterFullEqual;": "\u2267",
  "&GreaterGreater;": "\u2AA2",
  "&GreaterLess;": "\u2277",
  "&GreaterSlantEqual;": "\u2A7E",
  "&GreaterTilde;": "\u2273",
  "&Gscr;": "\u{1D4A2}",
  "&Gt;": "\u226B",
  "&HARDcy;": "\u042A",
  "&Hacek;": "\u02C7",
  "&Hat;": "^",
  "&Hcirc;": "\u0124",
  "&Hfr;": "\u210C",
  "&HilbertSpace;": "\u210B",
  "&Hopf;": "\u210D",
  "&HorizontalLine;": "\u2500",
  "&Hscr;": "\u210B",
  "&Hstrok;": "\u0126",
  "&HumpDownHump;": "\u224E",
  "&HumpEqual;": "\u224F",
  "&IEcy;": "\u0415",
  "&IJlig;": "\u0132",
  "&IOcy;": "\u0401",
  "&Iacute": "\xCD",
  "&Iacute;": "\xCD",
  "&Icirc": "\xCE",
  "&Icirc;": "\xCE",
  "&Icy;": "\u0418",
  "&Idot;": "\u0130",
  "&Ifr;": "\u2111",
  "&Igrave": "\xCC",
  "&Igrave;": "\xCC",
  "&Im;": "\u2111",
  "&Imacr;": "\u012A",
  "&ImaginaryI;": "\u2148",
  "&Implies;": "\u21D2",
  "&Int;": "\u222C",
  "&Integral;": "\u222B",
  "&Intersection;": "\u22C2",
  "&InvisibleComma;": "\u2063",
  "&InvisibleTimes;": "\u2062",
  "&Iogon;": "\u012E",
  "&Iopf;": "\u{1D540}",
  "&Iota;": "\u0399",
  "&Iscr;": "\u2110",
  "&Itilde;": "\u0128",
  "&Iukcy;": "\u0406",
  "&Iuml": "\xCF",
  "&Iuml;": "\xCF",
  "&Jcirc;": "\u0134",
  "&Jcy;": "\u0419",
  "&Jfr;": "\u{1D50D}",
  "&Jopf;": "\u{1D541}",
  "&Jscr;": "\u{1D4A5}",
  "&Jsercy;": "\u0408",
  "&Jukcy;": "\u0404",
  "&KHcy;": "\u0425",
  "&KJcy;": "\u040C",
  "&Kappa;": "\u039A",
  "&Kcedil;": "\u0136",
  "&Kcy;": "\u041A",
  "&Kfr;": "\u{1D50E}",
  "&Kopf;": "\u{1D542}",
  "&Kscr;": "\u{1D4A6}",
  "&LJcy;": "\u0409",
  "&LT": "<",
  "&LT;": "<",
  "&Lacute;": "\u0139",
  "&Lambda;": "\u039B",
  "&Lang;": "\u27EA",
  "&Laplacetrf;": "\u2112",
  "&Larr;": "\u219E",
  "&Lcaron;": "\u013D",
  "&Lcedil;": "\u013B",
  "&Lcy;": "\u041B",
  "&LeftAngleBracket;": "\u27E8",
  "&LeftArrow;": "\u2190",
  "&LeftArrowBar;": "\u21E4",
  "&LeftArrowRightArrow;": "\u21C6",
  "&LeftCeiling;": "\u2308",
  "&LeftDoubleBracket;": "\u27E6",
  "&LeftDownTeeVector;": "\u2961",
  "&LeftDownVector;": "\u21C3",
  "&LeftDownVectorBar;": "\u2959",
  "&LeftFloor;": "\u230A",
  "&LeftRightArrow;": "\u2194",
  "&LeftRightVector;": "\u294E",
  "&LeftTee;": "\u22A3",
  "&LeftTeeArrow;": "\u21A4",
  "&LeftTeeVector;": "\u295A",
  "&LeftTriangle;": "\u22B2",
  "&LeftTriangleBar;": "\u29CF",
  "&LeftTriangleEqual;": "\u22B4",
  "&LeftUpDownVector;": "\u2951",
  "&LeftUpTeeVector;": "\u2960",
  "&LeftUpVector;": "\u21BF",
  "&LeftUpVectorBar;": "\u2958",
  "&LeftVector;": "\u21BC",
  "&LeftVectorBar;": "\u2952",
  "&Leftarrow;": "\u21D0",
  "&Leftrightarrow;": "\u21D4",
  "&LessEqualGreater;": "\u22DA",
  "&LessFullEqual;": "\u2266",
  "&LessGreater;": "\u2276",
  "&LessLess;": "\u2AA1",
  "&LessSlantEqual;": "\u2A7D",
  "&LessTilde;": "\u2272",
  "&Lfr;": "\u{1D50F}",
  "&Ll;": "\u22D8",
  "&Lleftarrow;": "\u21DA",
  "&Lmidot;": "\u013F",
  "&LongLeftArrow;": "\u27F5",
  "&LongLeftRightArrow;": "\u27F7",
  "&LongRightArrow;": "\u27F6",
  "&Longleftarrow;": "\u27F8",
  "&Longleftrightarrow;": "\u27FA",
  "&Longrightarrow;": "\u27F9",
  "&Lopf;": "\u{1D543}",
  "&LowerLeftArrow;": "\u2199",
  "&LowerRightArrow;": "\u2198",
  "&Lscr;": "\u2112",
  "&Lsh;": "\u21B0",
  "&Lstrok;": "\u0141",
  "&Lt;": "\u226A",
  "&Map;": "\u2905",
  "&Mcy;": "\u041C",
  "&MediumSpace;": "\u205F",
  "&Mellintrf;": "\u2133",
  "&Mfr;": "\u{1D510}",
  "&MinusPlus;": "\u2213",
  "&Mopf;": "\u{1D544}",
  "&Mscr;": "\u2133",
  "&Mu;": "\u039C",
  "&NJcy;": "\u040A",
  "&Nacute;": "\u0143",
  "&Ncaron;": "\u0147",
  "&Ncedil;": "\u0145",
  "&Ncy;": "\u041D",
  "&NegativeMediumSpace;": "\u200B",
  "&NegativeThickSpace;": "\u200B",
  "&NegativeThinSpace;": "\u200B",
  "&NegativeVeryThinSpace;": "\u200B",
  "&NestedGreaterGreater;": "\u226B",
  "&NestedLessLess;": "\u226A",
  "&NewLine;": "\n",
  "&Nfr;": "\u{1D511}",
  "&NoBreak;": "\u2060",
  "&NonBreakingSpace;": "\xA0",
  "&Nopf;": "\u2115",
  "&Not;": "\u2AEC",
  "&NotCongruent;": "\u2262",
  "&NotCupCap;": "\u226D",
  "&NotDoubleVerticalBar;": "\u2226",
  "&NotElement;": "\u2209",
  "&NotEqual;": "\u2260",
  "&NotEqualTilde;": "\u2242\u0338",
  "&NotExists;": "\u2204",
  "&NotGreater;": "\u226F",
  "&NotGreaterEqual;": "\u2271",
  "&NotGreaterFullEqual;": "\u2267\u0338",
  "&NotGreaterGreater;": "\u226B\u0338",
  "&NotGreaterLess;": "\u2279",
  "&NotGreaterSlantEqual;": "\u2A7E\u0338",
  "&NotGreaterTilde;": "\u2275",
  "&NotHumpDownHump;": "\u224E\u0338",
  "&NotHumpEqual;": "\u224F\u0338",
  "&NotLeftTriangle;": "\u22EA",
  "&NotLeftTriangleBar;": "\u29CF\u0338",
  "&NotLeftTriangleEqual;": "\u22EC",
  "&NotLess;": "\u226E",
  "&NotLessEqual;": "\u2270",
  "&NotLessGreater;": "\u2278",
  "&NotLessLess;": "\u226A\u0338",
  "&NotLessSlantEqual;": "\u2A7D\u0338",
  "&NotLessTilde;": "\u2274",
  "&NotNestedGreaterGreater;": "\u2AA2\u0338",
  "&NotNestedLessLess;": "\u2AA1\u0338",
  "&NotPrecedes;": "\u2280",
  "&NotPrecedesEqual;": "\u2AAF\u0338",
  "&NotPrecedesSlantEqual;": "\u22E0",
  "&NotReverseElement;": "\u220C",
  "&NotRightTriangle;": "\u22EB",
  "&NotRightTriangleBar;": "\u29D0\u0338",
  "&NotRightTriangleEqual;": "\u22ED",
  "&NotSquareSubset;": "\u228F\u0338",
  "&NotSquareSubsetEqual;": "\u22E2",
  "&NotSquareSuperset;": "\u2290\u0338",
  "&NotSquareSupersetEqual;": "\u22E3",
  "&NotSubset;": "\u2282\u20D2",
  "&NotSubsetEqual;": "\u2288",
  "&NotSucceeds;": "\u2281",
  "&NotSucceedsEqual;": "\u2AB0\u0338",
  "&NotSucceedsSlantEqual;": "\u22E1",
  "&NotSucceedsTilde;": "\u227F\u0338",
  "&NotSuperset;": "\u2283\u20D2",
  "&NotSupersetEqual;": "\u2289",
  "&NotTilde;": "\u2241",
  "&NotTildeEqual;": "\u2244",
  "&NotTildeFullEqual;": "\u2247",
  "&NotTildeTilde;": "\u2249",
  "&NotVerticalBar;": "\u2224",
  "&Nscr;": "\u{1D4A9}",
  "&Ntilde": "\xD1",
  "&Ntilde;": "\xD1",
  "&Nu;": "\u039D",
  "&OElig;": "\u0152",
  "&Oacute": "\xD3",
  "&Oacute;": "\xD3",
  "&Ocirc": "\xD4",
  "&Ocirc;": "\xD4",
  "&Ocy;": "\u041E",
  "&Odblac;": "\u0150",
  "&Ofr;": "\u{1D512}",
  "&Ograve": "\xD2",
  "&Ograve;": "\xD2",
  "&Omacr;": "\u014C",
  "&Omega;": "\u03A9",
  "&Omicron;": "\u039F",
  "&Oopf;": "\u{1D546}",
  "&OpenCurlyDoubleQuote;": "\u201C",
  "&OpenCurlyQuote;": "\u2018",
  "&Or;": "\u2A54",
  "&Oscr;": "\u{1D4AA}",
  "&Oslash": "\xD8",
  "&Oslash;": "\xD8",
  "&Otilde": "\xD5",
  "&Otilde;": "\xD5",
  "&Otimes;": "\u2A37",
  "&Ouml": "\xD6",
  "&Ouml;": "\xD6",
  "&OverBar;": "\u203E",
  "&OverBrace;": "\u23DE",
  "&OverBracket;": "\u23B4",
  "&OverParenthesis;": "\u23DC",
  "&PartialD;": "\u2202",
  "&Pcy;": "\u041F",
  "&Pfr;": "\u{1D513}",
  "&Phi;": "\u03A6",
  "&Pi;": "\u03A0",
  "&PlusMinus;": "\xB1",
  "&Poincareplane;": "\u210C",
  "&Popf;": "\u2119",
  "&Pr;": "\u2ABB",
  "&Precedes;": "\u227A",
  "&PrecedesEqual;": "\u2AAF",
  "&PrecedesSlantEqual;": "\u227C",
  "&PrecedesTilde;": "\u227E",
  "&Prime;": "\u2033",
  "&Product;": "\u220F",
  "&Proportion;": "\u2237",
  "&Proportional;": "\u221D",
  "&Pscr;": "\u{1D4AB}",
  "&Psi;": "\u03A8",
  "&QUOT": '"',
  "&QUOT;": '"',
  "&Qfr;": "\u{1D514}",
  "&Qopf;": "\u211A",
  "&Qscr;": "\u{1D4AC}",
  "&RBarr;": "\u2910",
  "&REG": "\xAE",
  "&REG;": "\xAE",
  "&Racute;": "\u0154",
  "&Rang;": "\u27EB",
  "&Rarr;": "\u21A0",
  "&Rarrtl;": "\u2916",
  "&Rcaron;": "\u0158",
  "&Rcedil;": "\u0156",
  "&Rcy;": "\u0420",
  "&Re;": "\u211C",
  "&ReverseElement;": "\u220B",
  "&ReverseEquilibrium;": "\u21CB",
  "&ReverseUpEquilibrium;": "\u296F",
  "&Rfr;": "\u211C",
  "&Rho;": "\u03A1",
  "&RightAngleBracket;": "\u27E9",
  "&RightArrow;": "\u2192",
  "&RightArrowBar;": "\u21E5",
  "&RightArrowLeftArrow;": "\u21C4",
  "&RightCeiling;": "\u2309",
  "&RightDoubleBracket;": "\u27E7",
  "&RightDownTeeVector;": "\u295D",
  "&RightDownVector;": "\u21C2",
  "&RightDownVectorBar;": "\u2955",
  "&RightFloor;": "\u230B",
  "&RightTee;": "\u22A2",
  "&RightTeeArrow;": "\u21A6",
  "&RightTeeVector;": "\u295B",
  "&RightTriangle;": "\u22B3",
  "&RightTriangleBar;": "\u29D0",
  "&RightTriangleEqual;": "\u22B5",
  "&RightUpDownVector;": "\u294F",
  "&RightUpTeeVector;": "\u295C",
  "&RightUpVector;": "\u21BE",
  "&RightUpVectorBar;": "\u2954",
  "&RightVector;": "\u21C0",
  "&RightVectorBar;": "\u2953",
  "&Rightarrow;": "\u21D2",
  "&Ropf;": "\u211D",
  "&RoundImplies;": "\u2970",
  "&Rrightarrow;": "\u21DB",
  "&Rscr;": "\u211B",
  "&Rsh;": "\u21B1",
  "&RuleDelayed;": "\u29F4",
  "&SHCHcy;": "\u0429",
  "&SHcy;": "\u0428",
  "&SOFTcy;": "\u042C",
  "&Sacute;": "\u015A",
  "&Sc;": "\u2ABC",
  "&Scaron;": "\u0160",
  "&Scedil;": "\u015E",
  "&Scirc;": "\u015C",
  "&Scy;": "\u0421",
  "&Sfr;": "\u{1D516}",
  "&ShortDownArrow;": "\u2193",
  "&ShortLeftArrow;": "\u2190",
  "&ShortRightArrow;": "\u2192",
  "&ShortUpArrow;": "\u2191",
  "&Sigma;": "\u03A3",
  "&SmallCircle;": "\u2218",
  "&Sopf;": "\u{1D54A}",
  "&Sqrt;": "\u221A",
  "&Square;": "\u25A1",
  "&SquareIntersection;": "\u2293",
  "&SquareSubset;": "\u228F",
  "&SquareSubsetEqual;": "\u2291",
  "&SquareSuperset;": "\u2290",
  "&SquareSupersetEqual;": "\u2292",
  "&SquareUnion;": "\u2294",
  "&Sscr;": "\u{1D4AE}",
  "&Star;": "\u22C6",
  "&Sub;": "\u22D0",
  "&Subset;": "\u22D0",
  "&SubsetEqual;": "\u2286",
  "&Succeeds;": "\u227B",
  "&SucceedsEqual;": "\u2AB0",
  "&SucceedsSlantEqual;": "\u227D",
  "&SucceedsTilde;": "\u227F",
  "&SuchThat;": "\u220B",
  "&Sum;": "\u2211",
  "&Sup;": "\u22D1",
  "&Superset;": "\u2283",
  "&SupersetEqual;": "\u2287",
  "&Supset;": "\u22D1",
  "&THORN": "\xDE",
  "&THORN;": "\xDE",
  "&TRADE;": "\u2122",
  "&TSHcy;": "\u040B",
  "&TScy;": "\u0426",
  "&Tab;": "	",
  "&Tau;": "\u03A4",
  "&Tcaron;": "\u0164",
  "&Tcedil;": "\u0162",
  "&Tcy;": "\u0422",
  "&Tfr;": "\u{1D517}",
  "&Therefore;": "\u2234",
  "&Theta;": "\u0398",
  "&ThickSpace;": "\u205F\u200A",
  "&ThinSpace;": "\u2009",
  "&Tilde;": "\u223C",
  "&TildeEqual;": "\u2243",
  "&TildeFullEqual;": "\u2245",
  "&TildeTilde;": "\u2248",
  "&Topf;": "\u{1D54B}",
  "&TripleDot;": "\u20DB",
  "&Tscr;": "\u{1D4AF}",
  "&Tstrok;": "\u0166",
  "&Uacute": "\xDA",
  "&Uacute;": "\xDA",
  "&Uarr;": "\u219F",
  "&Uarrocir;": "\u2949",
  "&Ubrcy;": "\u040E",
  "&Ubreve;": "\u016C",
  "&Ucirc": "\xDB",
  "&Ucirc;": "\xDB",
  "&Ucy;": "\u0423",
  "&Udblac;": "\u0170",
  "&Ufr;": "\u{1D518}",
  "&Ugrave": "\xD9",
  "&Ugrave;": "\xD9",
  "&Umacr;": "\u016A",
  "&UnderBar;": "_",
  "&UnderBrace;": "\u23DF",
  "&UnderBracket;": "\u23B5",
  "&UnderParenthesis;": "\u23DD",
  "&Union;": "\u22C3",
  "&UnionPlus;": "\u228E",
  "&Uogon;": "\u0172",
  "&Uopf;": "\u{1D54C}",
  "&UpArrow;": "\u2191",
  "&UpArrowBar;": "\u2912",
  "&UpArrowDownArrow;": "\u21C5",
  "&UpDownArrow;": "\u2195",
  "&UpEquilibrium;": "\u296E",
  "&UpTee;": "\u22A5",
  "&UpTeeArrow;": "\u21A5",
  "&Uparrow;": "\u21D1",
  "&Updownarrow;": "\u21D5",
  "&UpperLeftArrow;": "\u2196",
  "&UpperRightArrow;": "\u2197",
  "&Upsi;": "\u03D2",
  "&Upsilon;": "\u03A5",
  "&Uring;": "\u016E",
  "&Uscr;": "\u{1D4B0}",
  "&Utilde;": "\u0168",
  "&Uuml": "\xDC",
  "&Uuml;": "\xDC",
  "&VDash;": "\u22AB",
  "&Vbar;": "\u2AEB",
  "&Vcy;": "\u0412",
  "&Vdash;": "\u22A9",
  "&Vdashl;": "\u2AE6",
  "&Vee;": "\u22C1",
  "&Verbar;": "\u2016",
  "&Vert;": "\u2016",
  "&VerticalBar;": "\u2223",
  "&VerticalLine;": "|",
  "&VerticalSeparator;": "\u2758",
  "&VerticalTilde;": "\u2240",
  "&VeryThinSpace;": "\u200A",
  "&Vfr;": "\u{1D519}",
  "&Vopf;": "\u{1D54D}",
  "&Vscr;": "\u{1D4B1}",
  "&Vvdash;": "\u22AA",
  "&Wcirc;": "\u0174",
  "&Wedge;": "\u22C0",
  "&Wfr;": "\u{1D51A}",
  "&Wopf;": "\u{1D54E}",
  "&Wscr;": "\u{1D4B2}",
  "&Xfr;": "\u{1D51B}",
  "&Xi;": "\u039E",
  "&Xopf;": "\u{1D54F}",
  "&Xscr;": "\u{1D4B3}",
  "&YAcy;": "\u042F",
  "&YIcy;": "\u0407",
  "&YUcy;": "\u042E",
  "&Yacute": "\xDD",
  "&Yacute;": "\xDD",
  "&Ycirc;": "\u0176",
  "&Ycy;": "\u042B",
  "&Yfr;": "\u{1D51C}",
  "&Yopf;": "\u{1D550}",
  "&Yscr;": "\u{1D4B4}",
  "&Yuml;": "\u0178",
  "&ZHcy;": "\u0416",
  "&Zacute;": "\u0179",
  "&Zcaron;": "\u017D",
  "&Zcy;": "\u0417",
  "&Zdot;": "\u017B",
  "&ZeroWidthSpace;": "\u200B",
  "&Zeta;": "\u0396",
  "&Zfr;": "\u2128",
  "&Zopf;": "\u2124",
  "&Zscr;": "\u{1D4B5}",
  "&aacute": "\xE1",
  "&aacute;": "\xE1",
  "&abreve;": "\u0103",
  "&ac;": "\u223E",
  "&acE;": "\u223E\u0333",
  "&acd;": "\u223F",
  "&acirc": "\xE2",
  "&acirc;": "\xE2",
  "&acute": "\xB4",
  "&acute;": "\xB4",
  "&acy;": "\u0430",
  "&aelig": "\xE6",
  "&aelig;": "\xE6",
  "&af;": "\u2061",
  "&afr;": "\u{1D51E}",
  "&agrave": "\xE0",
  "&agrave;": "\xE0",
  "&alefsym;": "\u2135",
  "&aleph;": "\u2135",
  "&alpha;": "\u03B1",
  "&amacr;": "\u0101",
  "&amalg;": "\u2A3F",
  "&amp": "&",
  "&amp;": "&",
  "&and;": "\u2227",
  "&andand;": "\u2A55",
  "&andd;": "\u2A5C",
  "&andslope;": "\u2A58",
  "&andv;": "\u2A5A",
  "&ang;": "\u2220",
  "&ange;": "\u29A4",
  "&angle;": "\u2220",
  "&angmsd;": "\u2221",
  "&angmsdaa;": "\u29A8",
  "&angmsdab;": "\u29A9",
  "&angmsdac;": "\u29AA",
  "&angmsdad;": "\u29AB",
  "&angmsdae;": "\u29AC",
  "&angmsdaf;": "\u29AD",
  "&angmsdag;": "\u29AE",
  "&angmsdah;": "\u29AF",
  "&angrt;": "\u221F",
  "&angrtvb;": "\u22BE",
  "&angrtvbd;": "\u299D",
  "&angsph;": "\u2222",
  "&angst;": "\xC5",
  "&angzarr;": "\u237C",
  "&aogon;": "\u0105",
  "&aopf;": "\u{1D552}",
  "&ap;": "\u2248",
  "&apE;": "\u2A70",
  "&apacir;": "\u2A6F",
  "&ape;": "\u224A",
  "&apid;": "\u224B",
  "&apos;": "'",
  "&approx;": "\u2248",
  "&approxeq;": "\u224A",
  "&aring": "\xE5",
  "&aring;": "\xE5",
  "&ascr;": "\u{1D4B6}",
  "&ast;": "*",
  "&asymp;": "\u2248",
  "&asympeq;": "\u224D",
  "&atilde": "\xE3",
  "&atilde;": "\xE3",
  "&auml": "\xE4",
  "&auml;": "\xE4",
  "&awconint;": "\u2233",
  "&awint;": "\u2A11",
  "&bNot;": "\u2AED",
  "&backcong;": "\u224C",
  "&backepsilon;": "\u03F6",
  "&backprime;": "\u2035",
  "&backsim;": "\u223D",
  "&backsimeq;": "\u22CD",
  "&barvee;": "\u22BD",
  "&barwed;": "\u2305",
  "&barwedge;": "\u2305",
  "&bbrk;": "\u23B5",
  "&bbrktbrk;": "\u23B6",
  "&bcong;": "\u224C",
  "&bcy;": "\u0431",
  "&bdquo;": "\u201E",
  "&becaus;": "\u2235",
  "&because;": "\u2235",
  "&bemptyv;": "\u29B0",
  "&bepsi;": "\u03F6",
  "&bernou;": "\u212C",
  "&beta;": "\u03B2",
  "&beth;": "\u2136",
  "&between;": "\u226C",
  "&bfr;": "\u{1D51F}",
  "&bigcap;": "\u22C2",
  "&bigcirc;": "\u25EF",
  "&bigcup;": "\u22C3",
  "&bigodot;": "\u2A00",
  "&bigoplus;": "\u2A01",
  "&bigotimes;": "\u2A02",
  "&bigsqcup;": "\u2A06",
  "&bigstar;": "\u2605",
  "&bigtriangledown;": "\u25BD",
  "&bigtriangleup;": "\u25B3",
  "&biguplus;": "\u2A04",
  "&bigvee;": "\u22C1",
  "&bigwedge;": "\u22C0",
  "&bkarow;": "\u290D",
  "&blacklozenge;": "\u29EB",
  "&blacksquare;": "\u25AA",
  "&blacktriangle;": "\u25B4",
  "&blacktriangledown;": "\u25BE",
  "&blacktriangleleft;": "\u25C2",
  "&blacktriangleright;": "\u25B8",
  "&blank;": "\u2423",
  "&blk12;": "\u2592",
  "&blk14;": "\u2591",
  "&blk34;": "\u2593",
  "&block;": "\u2588",
  "&bne;": "=\u20E5",
  "&bnequiv;": "\u2261\u20E5",
  "&bnot;": "\u2310",
  "&bopf;": "\u{1D553}",
  "&bot;": "\u22A5",
  "&bottom;": "\u22A5",
  "&bowtie;": "\u22C8",
  "&boxDL;": "\u2557",
  "&boxDR;": "\u2554",
  "&boxDl;": "\u2556",
  "&boxDr;": "\u2553",
  "&boxH;": "\u2550",
  "&boxHD;": "\u2566",
  "&boxHU;": "\u2569",
  "&boxHd;": "\u2564",
  "&boxHu;": "\u2567",
  "&boxUL;": "\u255D",
  "&boxUR;": "\u255A",
  "&boxUl;": "\u255C",
  "&boxUr;": "\u2559",
  "&boxV;": "\u2551",
  "&boxVH;": "\u256C",
  "&boxVL;": "\u2563",
  "&boxVR;": "\u2560",
  "&boxVh;": "\u256B",
  "&boxVl;": "\u2562",
  "&boxVr;": "\u255F",
  "&boxbox;": "\u29C9",
  "&boxdL;": "\u2555",
  "&boxdR;": "\u2552",
  "&boxdl;": "\u2510",
  "&boxdr;": "\u250C",
  "&boxh;": "\u2500",
  "&boxhD;": "\u2565",
  "&boxhU;": "\u2568",
  "&boxhd;": "\u252C",
  "&boxhu;": "\u2534",
  "&boxminus;": "\u229F",
  "&boxplus;": "\u229E",
  "&boxtimes;": "\u22A0",
  "&boxuL;": "\u255B",
  "&boxuR;": "\u2558",
  "&boxul;": "\u2518",
  "&boxur;": "\u2514",
  "&boxv;": "\u2502",
  "&boxvH;": "\u256A",
  "&boxvL;": "\u2561",
  "&boxvR;": "\u255E",
  "&boxvh;": "\u253C",
  "&boxvl;": "\u2524",
  "&boxvr;": "\u251C",
  "&bprime;": "\u2035",
  "&breve;": "\u02D8",
  "&brvbar": "\xA6",
  "&brvbar;": "\xA6",
  "&bscr;": "\u{1D4B7}",
  "&bsemi;": "\u204F",
  "&bsim;": "\u223D",
  "&bsime;": "\u22CD",
  "&bsol;": "\\",
  "&bsolb;": "\u29C5",
  "&bsolhsub;": "\u27C8",
  "&bull;": "\u2022",
  "&bullet;": "\u2022",
  "&bump;": "\u224E",
  "&bumpE;": "\u2AAE",
  "&bumpe;": "\u224F",
  "&bumpeq;": "\u224F",
  "&cacute;": "\u0107",
  "&cap;": "\u2229",
  "&capand;": "\u2A44",
  "&capbrcup;": "\u2A49",
  "&capcap;": "\u2A4B",
  "&capcup;": "\u2A47",
  "&capdot;": "\u2A40",
  "&caps;": "\u2229\uFE00",
  "&caret;": "\u2041",
  "&caron;": "\u02C7",
  "&ccaps;": "\u2A4D",
  "&ccaron;": "\u010D",
  "&ccedil": "\xE7",
  "&ccedil;": "\xE7",
  "&ccirc;": "\u0109",
  "&ccups;": "\u2A4C",
  "&ccupssm;": "\u2A50",
  "&cdot;": "\u010B",
  "&cedil": "\xB8",
  "&cedil;": "\xB8",
  "&cemptyv;": "\u29B2",
  "&cent": "\xA2",
  "&cent;": "\xA2",
  "&centerdot;": "\xB7",
  "&cfr;": "\u{1D520}",
  "&chcy;": "\u0447",
  "&check;": "\u2713",
  "&checkmark;": "\u2713",
  "&chi;": "\u03C7",
  "&cir;": "\u25CB",
  "&cirE;": "\u29C3",
  "&circ;": "\u02C6",
  "&circeq;": "\u2257",
  "&circlearrowleft;": "\u21BA",
  "&circlearrowright;": "\u21BB",
  "&circledR;": "\xAE",
  "&circledS;": "\u24C8",
  "&circledast;": "\u229B",
  "&circledcirc;": "\u229A",
  "&circleddash;": "\u229D",
  "&cire;": "\u2257",
  "&cirfnint;": "\u2A10",
  "&cirmid;": "\u2AEF",
  "&cirscir;": "\u29C2",
  "&clubs;": "\u2663",
  "&clubsuit;": "\u2663",
  "&colon;": ":",
  "&colone;": "\u2254",
  "&coloneq;": "\u2254",
  "&comma;": ",",
  "&commat;": "@",
  "&comp;": "\u2201",
  "&compfn;": "\u2218",
  "&complement;": "\u2201",
  "&complexes;": "\u2102",
  "&cong;": "\u2245",
  "&congdot;": "\u2A6D",
  "&conint;": "\u222E",
  "&copf;": "\u{1D554}",
  "&coprod;": "\u2210",
  "&copy": "\xA9",
  "&copy;": "\xA9",
  "&copysr;": "\u2117",
  "&crarr;": "\u21B5",
  "&cross;": "\u2717",
  "&cscr;": "\u{1D4B8}",
  "&csub;": "\u2ACF",
  "&csube;": "\u2AD1",
  "&csup;": "\u2AD0",
  "&csupe;": "\u2AD2",
  "&ctdot;": "\u22EF",
  "&cudarrl;": "\u2938",
  "&cudarrr;": "\u2935",
  "&cuepr;": "\u22DE",
  "&cuesc;": "\u22DF",
  "&cularr;": "\u21B6",
  "&cularrp;": "\u293D",
  "&cup;": "\u222A",
  "&cupbrcap;": "\u2A48",
  "&cupcap;": "\u2A46",
  "&cupcup;": "\u2A4A",
  "&cupdot;": "\u228D",
  "&cupor;": "\u2A45",
  "&cups;": "\u222A\uFE00",
  "&curarr;": "\u21B7",
  "&curarrm;": "\u293C",
  "&curlyeqprec;": "\u22DE",
  "&curlyeqsucc;": "\u22DF",
  "&curlyvee;": "\u22CE",
  "&curlywedge;": "\u22CF",
  "&curren": "\xA4",
  "&curren;": "\xA4",
  "&curvearrowleft;": "\u21B6",
  "&curvearrowright;": "\u21B7",
  "&cuvee;": "\u22CE",
  "&cuwed;": "\u22CF",
  "&cwconint;": "\u2232",
  "&cwint;": "\u2231",
  "&cylcty;": "\u232D",
  "&dArr;": "\u21D3",
  "&dHar;": "\u2965",
  "&dagger;": "\u2020",
  "&daleth;": "\u2138",
  "&darr;": "\u2193",
  "&dash;": "\u2010",
  "&dashv;": "\u22A3",
  "&dbkarow;": "\u290F",
  "&dblac;": "\u02DD",
  "&dcaron;": "\u010F",
  "&dcy;": "\u0434",
  "&dd;": "\u2146",
  "&ddagger;": "\u2021",
  "&ddarr;": "\u21CA",
  "&ddotseq;": "\u2A77",
  "&deg": "\xB0",
  "&deg;": "\xB0",
  "&delta;": "\u03B4",
  "&demptyv;": "\u29B1",
  "&dfisht;": "\u297F",
  "&dfr;": "\u{1D521}",
  "&dharl;": "\u21C3",
  "&dharr;": "\u21C2",
  "&diam;": "\u22C4",
  "&diamond;": "\u22C4",
  "&diamondsuit;": "\u2666",
  "&diams;": "\u2666",
  "&die;": "\xA8",
  "&digamma;": "\u03DD",
  "&disin;": "\u22F2",
  "&div;": "\xF7",
  "&divide": "\xF7",
  "&divide;": "\xF7",
  "&divideontimes;": "\u22C7",
  "&divonx;": "\u22C7",
  "&djcy;": "\u0452",
  "&dlcorn;": "\u231E",
  "&dlcrop;": "\u230D",
  "&dollar;": "$",
  "&dopf;": "\u{1D555}",
  "&dot;": "\u02D9",
  "&doteq;": "\u2250",
  "&doteqdot;": "\u2251",
  "&dotminus;": "\u2238",
  "&dotplus;": "\u2214",
  "&dotsquare;": "\u22A1",
  "&doublebarwedge;": "\u2306",
  "&downarrow;": "\u2193",
  "&downdownarrows;": "\u21CA",
  "&downharpoonleft;": "\u21C3",
  "&downharpoonright;": "\u21C2",
  "&drbkarow;": "\u2910",
  "&drcorn;": "\u231F",
  "&drcrop;": "\u230C",
  "&dscr;": "\u{1D4B9}",
  "&dscy;": "\u0455",
  "&dsol;": "\u29F6",
  "&dstrok;": "\u0111",
  "&dtdot;": "\u22F1",
  "&dtri;": "\u25BF",
  "&dtrif;": "\u25BE",
  "&duarr;": "\u21F5",
  "&duhar;": "\u296F",
  "&dwangle;": "\u29A6",
  "&dzcy;": "\u045F",
  "&dzigrarr;": "\u27FF",
  "&eDDot;": "\u2A77",
  "&eDot;": "\u2251",
  "&eacute": "\xE9",
  "&eacute;": "\xE9",
  "&easter;": "\u2A6E",
  "&ecaron;": "\u011B",
  "&ecir;": "\u2256",
  "&ecirc": "\xEA",
  "&ecirc;": "\xEA",
  "&ecolon;": "\u2255",
  "&ecy;": "\u044D",
  "&edot;": "\u0117",
  "&ee;": "\u2147",
  "&efDot;": "\u2252",
  "&efr;": "\u{1D522}",
  "&eg;": "\u2A9A",
  "&egrave": "\xE8",
  "&egrave;": "\xE8",
  "&egs;": "\u2A96",
  "&egsdot;": "\u2A98",
  "&el;": "\u2A99",
  "&elinters;": "\u23E7",
  "&ell;": "\u2113",
  "&els;": "\u2A95",
  "&elsdot;": "\u2A97",
  "&emacr;": "\u0113",
  "&empty;": "\u2205",
  "&emptyset;": "\u2205",
  "&emptyv;": "\u2205",
  "&emsp13;": "\u2004",
  "&emsp14;": "\u2005",
  "&emsp;": "\u2003",
  "&eng;": "\u014B",
  "&ensp;": "\u2002",
  "&eogon;": "\u0119",
  "&eopf;": "\u{1D556}",
  "&epar;": "\u22D5",
  "&eparsl;": "\u29E3",
  "&eplus;": "\u2A71",
  "&epsi;": "\u03B5",
  "&epsilon;": "\u03B5",
  "&epsiv;": "\u03F5",
  "&eqcirc;": "\u2256",
  "&eqcolon;": "\u2255",
  "&eqsim;": "\u2242",
  "&eqslantgtr;": "\u2A96",
  "&eqslantless;": "\u2A95",
  "&equals;": "=",
  "&equest;": "\u225F",
  "&equiv;": "\u2261",
  "&equivDD;": "\u2A78",
  "&eqvparsl;": "\u29E5",
  "&erDot;": "\u2253",
  "&erarr;": "\u2971",
  "&escr;": "\u212F",
  "&esdot;": "\u2250",
  "&esim;": "\u2242",
  "&eta;": "\u03B7",
  "&eth": "\xF0",
  "&eth;": "\xF0",
  "&euml": "\xEB",
  "&euml;": "\xEB",
  "&euro;": "\u20AC",
  "&excl;": "!",
  "&exist;": "\u2203",
  "&expectation;": "\u2130",
  "&exponentiale;": "\u2147",
  "&fallingdotseq;": "\u2252",
  "&fcy;": "\u0444",
  "&female;": "\u2640",
  "&ffilig;": "\uFB03",
  "&fflig;": "\uFB00",
  "&ffllig;": "\uFB04",
  "&ffr;": "\u{1D523}",
  "&filig;": "\uFB01",
  "&fjlig;": "fj",
  "&flat;": "\u266D",
  "&fllig;": "\uFB02",
  "&fltns;": "\u25B1",
  "&fnof;": "\u0192",
  "&fopf;": "\u{1D557}",
  "&forall;": "\u2200",
  "&fork;": "\u22D4",
  "&forkv;": "\u2AD9",
  "&fpartint;": "\u2A0D",
  "&frac12": "\xBD",
  "&frac12;": "\xBD",
  "&frac13;": "\u2153",
  "&frac14": "\xBC",
  "&frac14;": "\xBC",
  "&frac15;": "\u2155",
  "&frac16;": "\u2159",
  "&frac18;": "\u215B",
  "&frac23;": "\u2154",
  "&frac25;": "\u2156",
  "&frac34": "\xBE",
  "&frac34;": "\xBE",
  "&frac35;": "\u2157",
  "&frac38;": "\u215C",
  "&frac45;": "\u2158",
  "&frac56;": "\u215A",
  "&frac58;": "\u215D",
  "&frac78;": "\u215E",
  "&frasl;": "\u2044",
  "&frown;": "\u2322",
  "&fscr;": "\u{1D4BB}",
  "&gE;": "\u2267",
  "&gEl;": "\u2A8C",
  "&gacute;": "\u01F5",
  "&gamma;": "\u03B3",
  "&gammad;": "\u03DD",
  "&gap;": "\u2A86",
  "&gbreve;": "\u011F",
  "&gcirc;": "\u011D",
  "&gcy;": "\u0433",
  "&gdot;": "\u0121",
  "&ge;": "\u2265",
  "&gel;": "\u22DB",
  "&geq;": "\u2265",
  "&geqq;": "\u2267",
  "&geqslant;": "\u2A7E",
  "&ges;": "\u2A7E",
  "&gescc;": "\u2AA9",
  "&gesdot;": "\u2A80",
  "&gesdoto;": "\u2A82",
  "&gesdotol;": "\u2A84",
  "&gesl;": "\u22DB\uFE00",
  "&gesles;": "\u2A94",
  "&gfr;": "\u{1D524}",
  "&gg;": "\u226B",
  "&ggg;": "\u22D9",
  "&gimel;": "\u2137",
  "&gjcy;": "\u0453",
  "&gl;": "\u2277",
  "&glE;": "\u2A92",
  "&gla;": "\u2AA5",
  "&glj;": "\u2AA4",
  "&gnE;": "\u2269",
  "&gnap;": "\u2A8A",
  "&gnapprox;": "\u2A8A",
  "&gne;": "\u2A88",
  "&gneq;": "\u2A88",
  "&gneqq;": "\u2269",
  "&gnsim;": "\u22E7",
  "&gopf;": "\u{1D558}",
  "&grave;": "`",
  "&gscr;": "\u210A",
  "&gsim;": "\u2273",
  "&gsime;": "\u2A8E",
  "&gsiml;": "\u2A90",
  "&gt": ">",
  "&gt;": ">",
  "&gtcc;": "\u2AA7",
  "&gtcir;": "\u2A7A",
  "&gtdot;": "\u22D7",
  "&gtlPar;": "\u2995",
  "&gtquest;": "\u2A7C",
  "&gtrapprox;": "\u2A86",
  "&gtrarr;": "\u2978",
  "&gtrdot;": "\u22D7",
  "&gtreqless;": "\u22DB",
  "&gtreqqless;": "\u2A8C",
  "&gtrless;": "\u2277",
  "&gtrsim;": "\u2273",
  "&gvertneqq;": "\u2269\uFE00",
  "&gvnE;": "\u2269\uFE00",
  "&hArr;": "\u21D4",
  "&hairsp;": "\u200A",
  "&half;": "\xBD",
  "&hamilt;": "\u210B",
  "&hardcy;": "\u044A",
  "&harr;": "\u2194",
  "&harrcir;": "\u2948",
  "&harrw;": "\u21AD",
  "&hbar;": "\u210F",
  "&hcirc;": "\u0125",
  "&hearts;": "\u2665",
  "&heartsuit;": "\u2665",
  "&hellip;": "\u2026",
  "&hercon;": "\u22B9",
  "&hfr;": "\u{1D525}",
  "&hksearow;": "\u2925",
  "&hkswarow;": "\u2926",
  "&hoarr;": "\u21FF",
  "&homtht;": "\u223B",
  "&hookleftarrow;": "\u21A9",
  "&hookrightarrow;": "\u21AA",
  "&hopf;": "\u{1D559}",
  "&horbar;": "\u2015",
  "&hscr;": "\u{1D4BD}",
  "&hslash;": "\u210F",
  "&hstrok;": "\u0127",
  "&hybull;": "\u2043",
  "&hyphen;": "\u2010",
  "&iacute": "\xED",
  "&iacute;": "\xED",
  "&ic;": "\u2063",
  "&icirc": "\xEE",
  "&icirc;": "\xEE",
  "&icy;": "\u0438",
  "&iecy;": "\u0435",
  "&iexcl": "\xA1",
  "&iexcl;": "\xA1",
  "&iff;": "\u21D4",
  "&ifr;": "\u{1D526}",
  "&igrave": "\xEC",
  "&igrave;": "\xEC",
  "&ii;": "\u2148",
  "&iiiint;": "\u2A0C",
  "&iiint;": "\u222D",
  "&iinfin;": "\u29DC",
  "&iiota;": "\u2129",
  "&ijlig;": "\u0133",
  "&imacr;": "\u012B",
  "&image;": "\u2111",
  "&imagline;": "\u2110",
  "&imagpart;": "\u2111",
  "&imath;": "\u0131",
  "&imof;": "\u22B7",
  "&imped;": "\u01B5",
  "&in;": "\u2208",
  "&incare;": "\u2105",
  "&infin;": "\u221E",
  "&infintie;": "\u29DD",
  "&inodot;": "\u0131",
  "&int;": "\u222B",
  "&intcal;": "\u22BA",
  "&integers;": "\u2124",
  "&intercal;": "\u22BA",
  "&intlarhk;": "\u2A17",
  "&intprod;": "\u2A3C",
  "&iocy;": "\u0451",
  "&iogon;": "\u012F",
  "&iopf;": "\u{1D55A}",
  "&iota;": "\u03B9",
  "&iprod;": "\u2A3C",
  "&iquest": "\xBF",
  "&iquest;": "\xBF",
  "&iscr;": "\u{1D4BE}",
  "&isin;": "\u2208",
  "&isinE;": "\u22F9",
  "&isindot;": "\u22F5",
  "&isins;": "\u22F4",
  "&isinsv;": "\u22F3",
  "&isinv;": "\u2208",
  "&it;": "\u2062",
  "&itilde;": "\u0129",
  "&iukcy;": "\u0456",
  "&iuml": "\xEF",
  "&iuml;": "\xEF",
  "&jcirc;": "\u0135",
  "&jcy;": "\u0439",
  "&jfr;": "\u{1D527}",
  "&jmath;": "\u0237",
  "&jopf;": "\u{1D55B}",
  "&jscr;": "\u{1D4BF}",
  "&jsercy;": "\u0458",
  "&jukcy;": "\u0454",
  "&kappa;": "\u03BA",
  "&kappav;": "\u03F0",
  "&kcedil;": "\u0137",
  "&kcy;": "\u043A",
  "&kfr;": "\u{1D528}",
  "&kgreen;": "\u0138",
  "&khcy;": "\u0445",
  "&kjcy;": "\u045C",
  "&kopf;": "\u{1D55C}",
  "&kscr;": "\u{1D4C0}",
  "&lAarr;": "\u21DA",
  "&lArr;": "\u21D0",
  "&lAtail;": "\u291B",
  "&lBarr;": "\u290E",
  "&lE;": "\u2266",
  "&lEg;": "\u2A8B",
  "&lHar;": "\u2962",
  "&lacute;": "\u013A",
  "&laemptyv;": "\u29B4",
  "&lagran;": "\u2112",
  "&lambda;": "\u03BB",
  "&lang;": "\u27E8",
  "&langd;": "\u2991",
  "&langle;": "\u27E8",
  "&lap;": "\u2A85",
  "&laquo": "\xAB",
  "&laquo;": "\xAB",
  "&larr;": "\u2190",
  "&larrb;": "\u21E4",
  "&larrbfs;": "\u291F",
  "&larrfs;": "\u291D",
  "&larrhk;": "\u21A9",
  "&larrlp;": "\u21AB",
  "&larrpl;": "\u2939",
  "&larrsim;": "\u2973",
  "&larrtl;": "\u21A2",
  "&lat;": "\u2AAB",
  "&latail;": "\u2919",
  "&late;": "\u2AAD",
  "&lates;": "\u2AAD\uFE00",
  "&lbarr;": "\u290C",
  "&lbbrk;": "\u2772",
  "&lbrace;": "{",
  "&lbrack;": "[",
  "&lbrke;": "\u298B",
  "&lbrksld;": "\u298F",
  "&lbrkslu;": "\u298D",
  "&lcaron;": "\u013E",
  "&lcedil;": "\u013C",
  "&lceil;": "\u2308",
  "&lcub;": "{",
  "&lcy;": "\u043B",
  "&ldca;": "\u2936",
  "&ldquo;": "\u201C",
  "&ldquor;": "\u201E",
  "&ldrdhar;": "\u2967",
  "&ldrushar;": "\u294B",
  "&ldsh;": "\u21B2",
  "&le;": "\u2264",
  "&leftarrow;": "\u2190",
  "&leftarrowtail;": "\u21A2",
  "&leftharpoondown;": "\u21BD",
  "&leftharpoonup;": "\u21BC",
  "&leftleftarrows;": "\u21C7",
  "&leftrightarrow;": "\u2194",
  "&leftrightarrows;": "\u21C6",
  "&leftrightharpoons;": "\u21CB",
  "&leftrightsquigarrow;": "\u21AD",
  "&leftthreetimes;": "\u22CB",
  "&leg;": "\u22DA",
  "&leq;": "\u2264",
  "&leqq;": "\u2266",
  "&leqslant;": "\u2A7D",
  "&les;": "\u2A7D",
  "&lescc;": "\u2AA8",
  "&lesdot;": "\u2A7F",
  "&lesdoto;": "\u2A81",
  "&lesdotor;": "\u2A83",
  "&lesg;": "\u22DA\uFE00",
  "&lesges;": "\u2A93",
  "&lessapprox;": "\u2A85",
  "&lessdot;": "\u22D6",
  "&lesseqgtr;": "\u22DA",
  "&lesseqqgtr;": "\u2A8B",
  "&lessgtr;": "\u2276",
  "&lesssim;": "\u2272",
  "&lfisht;": "\u297C",
  "&lfloor;": "\u230A",
  "&lfr;": "\u{1D529}",
  "&lg;": "\u2276",
  "&lgE;": "\u2A91",
  "&lhard;": "\u21BD",
  "&lharu;": "\u21BC",
  "&lharul;": "\u296A",
  "&lhblk;": "\u2584",
  "&ljcy;": "\u0459",
  "&ll;": "\u226A",
  "&llarr;": "\u21C7",
  "&llcorner;": "\u231E",
  "&llhard;": "\u296B",
  "&lltri;": "\u25FA",
  "&lmidot;": "\u0140",
  "&lmoust;": "\u23B0",
  "&lmoustache;": "\u23B0",
  "&lnE;": "\u2268",
  "&lnap;": "\u2A89",
  "&lnapprox;": "\u2A89",
  "&lne;": "\u2A87",
  "&lneq;": "\u2A87",
  "&lneqq;": "\u2268",
  "&lnsim;": "\u22E6",
  "&loang;": "\u27EC",
  "&loarr;": "\u21FD",
  "&lobrk;": "\u27E6",
  "&longleftarrow;": "\u27F5",
  "&longleftrightarrow;": "\u27F7",
  "&longmapsto;": "\u27FC",
  "&longrightarrow;": "\u27F6",
  "&looparrowleft;": "\u21AB",
  "&looparrowright;": "\u21AC",
  "&lopar;": "\u2985",
  "&lopf;": "\u{1D55D}",
  "&loplus;": "\u2A2D",
  "&lotimes;": "\u2A34",
  "&lowast;": "\u2217",
  "&lowbar;": "_",
  "&loz;": "\u25CA",
  "&lozenge;": "\u25CA",
  "&lozf;": "\u29EB",
  "&lpar;": "(",
  "&lparlt;": "\u2993",
  "&lrarr;": "\u21C6",
  "&lrcorner;": "\u231F",
  "&lrhar;": "\u21CB",
  "&lrhard;": "\u296D",
  "&lrm;": "\u200E",
  "&lrtri;": "\u22BF",
  "&lsaquo;": "\u2039",
  "&lscr;": "\u{1D4C1}",
  "&lsh;": "\u21B0",
  "&lsim;": "\u2272",
  "&lsime;": "\u2A8D",
  "&lsimg;": "\u2A8F",
  "&lsqb;": "[",
  "&lsquo;": "\u2018",
  "&lsquor;": "\u201A",
  "&lstrok;": "\u0142",
  "&lt": "<",
  "&lt;": "<",
  "&ltcc;": "\u2AA6",
  "&ltcir;": "\u2A79",
  "&ltdot;": "\u22D6",
  "&lthree;": "\u22CB",
  "&ltimes;": "\u22C9",
  "&ltlarr;": "\u2976",
  "&ltquest;": "\u2A7B",
  "&ltrPar;": "\u2996",
  "&ltri;": "\u25C3",
  "&ltrie;": "\u22B4",
  "&ltrif;": "\u25C2",
  "&lurdshar;": "\u294A",
  "&luruhar;": "\u2966",
  "&lvertneqq;": "\u2268\uFE00",
  "&lvnE;": "\u2268\uFE00",
  "&mDDot;": "\u223A",
  "&macr": "\xAF",
  "&macr;": "\xAF",
  "&male;": "\u2642",
  "&malt;": "\u2720",
  "&maltese;": "\u2720",
  "&map;": "\u21A6",
  "&mapsto;": "\u21A6",
  "&mapstodown;": "\u21A7",
  "&mapstoleft;": "\u21A4",
  "&mapstoup;": "\u21A5",
  "&marker;": "\u25AE",
  "&mcomma;": "\u2A29",
  "&mcy;": "\u043C",
  "&mdash;": "\u2014",
  "&measuredangle;": "\u2221",
  "&mfr;": "\u{1D52A}",
  "&mho;": "\u2127",
  "&micro": "\xB5",
  "&micro;": "\xB5",
  "&mid;": "\u2223",
  "&midast;": "*",
  "&midcir;": "\u2AF0",
  "&middot": "\xB7",
  "&middot;": "\xB7",
  "&minus;": "\u2212",
  "&minusb;": "\u229F",
  "&minusd;": "\u2238",
  "&minusdu;": "\u2A2A",
  "&mlcp;": "\u2ADB",
  "&mldr;": "\u2026",
  "&mnplus;": "\u2213",
  "&models;": "\u22A7",
  "&mopf;": "\u{1D55E}",
  "&mp;": "\u2213",
  "&mscr;": "\u{1D4C2}",
  "&mstpos;": "\u223E",
  "&mu;": "\u03BC",
  "&multimap;": "\u22B8",
  "&mumap;": "\u22B8",
  "&nGg;": "\u22D9\u0338",
  "&nGt;": "\u226B\u20D2",
  "&nGtv;": "\u226B\u0338",
  "&nLeftarrow;": "\u21CD",
  "&nLeftrightarrow;": "\u21CE",
  "&nLl;": "\u22D8\u0338",
  "&nLt;": "\u226A\u20D2",
  "&nLtv;": "\u226A\u0338",
  "&nRightarrow;": "\u21CF",
  "&nVDash;": "\u22AF",
  "&nVdash;": "\u22AE",
  "&nabla;": "\u2207",
  "&nacute;": "\u0144",
  "&nang;": "\u2220\u20D2",
  "&nap;": "\u2249",
  "&napE;": "\u2A70\u0338",
  "&napid;": "\u224B\u0338",
  "&napos;": "\u0149",
  "&napprox;": "\u2249",
  "&natur;": "\u266E",
  "&natural;": "\u266E",
  "&naturals;": "\u2115",
  "&nbsp": "\xA0",
  "&nbsp;": "\xA0",
  "&nbump;": "\u224E\u0338",
  "&nbumpe;": "\u224F\u0338",
  "&ncap;": "\u2A43",
  "&ncaron;": "\u0148",
  "&ncedil;": "\u0146",
  "&ncong;": "\u2247",
  "&ncongdot;": "\u2A6D\u0338",
  "&ncup;": "\u2A42",
  "&ncy;": "\u043D",
  "&ndash;": "\u2013",
  "&ne;": "\u2260",
  "&neArr;": "\u21D7",
  "&nearhk;": "\u2924",
  "&nearr;": "\u2197",
  "&nearrow;": "\u2197",
  "&nedot;": "\u2250\u0338",
  "&nequiv;": "\u2262",
  "&nesear;": "\u2928",
  "&nesim;": "\u2242\u0338",
  "&nexist;": "\u2204",
  "&nexists;": "\u2204",
  "&nfr;": "\u{1D52B}",
  "&ngE;": "\u2267\u0338",
  "&nge;": "\u2271",
  "&ngeq;": "\u2271",
  "&ngeqq;": "\u2267\u0338",
  "&ngeqslant;": "\u2A7E\u0338",
  "&nges;": "\u2A7E\u0338",
  "&ngsim;": "\u2275",
  "&ngt;": "\u226F",
  "&ngtr;": "\u226F",
  "&nhArr;": "\u21CE",
  "&nharr;": "\u21AE",
  "&nhpar;": "\u2AF2",
  "&ni;": "\u220B",
  "&nis;": "\u22FC",
  "&nisd;": "\u22FA",
  "&niv;": "\u220B",
  "&njcy;": "\u045A",
  "&nlArr;": "\u21CD",
  "&nlE;": "\u2266\u0338",
  "&nlarr;": "\u219A",
  "&nldr;": "\u2025",
  "&nle;": "\u2270",
  "&nleftarrow;": "\u219A",
  "&nleftrightarrow;": "\u21AE",
  "&nleq;": "\u2270",
  "&nleqq;": "\u2266\u0338",
  "&nleqslant;": "\u2A7D\u0338",
  "&nles;": "\u2A7D\u0338",
  "&nless;": "\u226E",
  "&nlsim;": "\u2274",
  "&nlt;": "\u226E",
  "&nltri;": "\u22EA",
  "&nltrie;": "\u22EC",
  "&nmid;": "\u2224",
  "&nopf;": "\u{1D55F}",
  "&not": "\xAC",
  "&not;": "\xAC",
  "&notin;": "\u2209",
  "&notinE;": "\u22F9\u0338",
  "&notindot;": "\u22F5\u0338",
  "&notinva;": "\u2209",
  "&notinvb;": "\u22F7",
  "&notinvc;": "\u22F6",
  "&notni;": "\u220C",
  "&notniva;": "\u220C",
  "&notnivb;": "\u22FE",
  "&notnivc;": "\u22FD",
  "&npar;": "\u2226",
  "&nparallel;": "\u2226",
  "&nparsl;": "\u2AFD\u20E5",
  "&npart;": "\u2202\u0338",
  "&npolint;": "\u2A14",
  "&npr;": "\u2280",
  "&nprcue;": "\u22E0",
  "&npre;": "\u2AAF\u0338",
  "&nprec;": "\u2280",
  "&npreceq;": "\u2AAF\u0338",
  "&nrArr;": "\u21CF",
  "&nrarr;": "\u219B",
  "&nrarrc;": "\u2933\u0338",
  "&nrarrw;": "\u219D\u0338",
  "&nrightarrow;": "\u219B",
  "&nrtri;": "\u22EB",
  "&nrtrie;": "\u22ED",
  "&nsc;": "\u2281",
  "&nsccue;": "\u22E1",
  "&nsce;": "\u2AB0\u0338",
  "&nscr;": "\u{1D4C3}",
  "&nshortmid;": "\u2224",
  "&nshortparallel;": "\u2226",
  "&nsim;": "\u2241",
  "&nsime;": "\u2244",
  "&nsimeq;": "\u2244",
  "&nsmid;": "\u2224",
  "&nspar;": "\u2226",
  "&nsqsube;": "\u22E2",
  "&nsqsupe;": "\u22E3",
  "&nsub;": "\u2284",
  "&nsubE;": "\u2AC5\u0338",
  "&nsube;": "\u2288",
  "&nsubset;": "\u2282\u20D2",
  "&nsubseteq;": "\u2288",
  "&nsubseteqq;": "\u2AC5\u0338",
  "&nsucc;": "\u2281",
  "&nsucceq;": "\u2AB0\u0338",
  "&nsup;": "\u2285",
  "&nsupE;": "\u2AC6\u0338",
  "&nsupe;": "\u2289",
  "&nsupset;": "\u2283\u20D2",
  "&nsupseteq;": "\u2289",
  "&nsupseteqq;": "\u2AC6\u0338",
  "&ntgl;": "\u2279",
  "&ntilde": "\xF1",
  "&ntilde;": "\xF1",
  "&ntlg;": "\u2278",
  "&ntriangleleft;": "\u22EA",
  "&ntrianglelefteq;": "\u22EC",
  "&ntriangleright;": "\u22EB",
  "&ntrianglerighteq;": "\u22ED",
  "&nu;": "\u03BD",
  "&num;": "#",
  "&numero;": "\u2116",
  "&numsp;": "\u2007",
  "&nvDash;": "\u22AD",
  "&nvHarr;": "\u2904",
  "&nvap;": "\u224D\u20D2",
  "&nvdash;": "\u22AC",
  "&nvge;": "\u2265\u20D2",
  "&nvgt;": ">\u20D2",
  "&nvinfin;": "\u29DE",
  "&nvlArr;": "\u2902",
  "&nvle;": "\u2264\u20D2",
  "&nvlt;": "<\u20D2",
  "&nvltrie;": "\u22B4\u20D2",
  "&nvrArr;": "\u2903",
  "&nvrtrie;": "\u22B5\u20D2",
  "&nvsim;": "\u223C\u20D2",
  "&nwArr;": "\u21D6",
  "&nwarhk;": "\u2923",
  "&nwarr;": "\u2196",
  "&nwarrow;": "\u2196",
  "&nwnear;": "\u2927",
  "&oS;": "\u24C8",
  "&oacute": "\xF3",
  "&oacute;": "\xF3",
  "&oast;": "\u229B",
  "&ocir;": "\u229A",
  "&ocirc": "\xF4",
  "&ocirc;": "\xF4",
  "&ocy;": "\u043E",
  "&odash;": "\u229D",
  "&odblac;": "\u0151",
  "&odiv;": "\u2A38",
  "&odot;": "\u2299",
  "&odsold;": "\u29BC",
  "&oelig;": "\u0153",
  "&ofcir;": "\u29BF",
  "&ofr;": "\u{1D52C}",
  "&ogon;": "\u02DB",
  "&ograve": "\xF2",
  "&ograve;": "\xF2",
  "&ogt;": "\u29C1",
  "&ohbar;": "\u29B5",
  "&ohm;": "\u03A9",
  "&oint;": "\u222E",
  "&olarr;": "\u21BA",
  "&olcir;": "\u29BE",
  "&olcross;": "\u29BB",
  "&oline;": "\u203E",
  "&olt;": "\u29C0",
  "&omacr;": "\u014D",
  "&omega;": "\u03C9",
  "&omicron;": "\u03BF",
  "&omid;": "\u29B6",
  "&ominus;": "\u2296",
  "&oopf;": "\u{1D560}",
  "&opar;": "\u29B7",
  "&operp;": "\u29B9",
  "&oplus;": "\u2295",
  "&or;": "\u2228",
  "&orarr;": "\u21BB",
  "&ord;": "\u2A5D",
  "&order;": "\u2134",
  "&orderof;": "\u2134",
  "&ordf": "\xAA",
  "&ordf;": "\xAA",
  "&ordm": "\xBA",
  "&ordm;": "\xBA",
  "&origof;": "\u22B6",
  "&oror;": "\u2A56",
  "&orslope;": "\u2A57",
  "&orv;": "\u2A5B",
  "&oscr;": "\u2134",
  "&oslash": "\xF8",
  "&oslash;": "\xF8",
  "&osol;": "\u2298",
  "&otilde": "\xF5",
  "&otilde;": "\xF5",
  "&otimes;": "\u2297",
  "&otimesas;": "\u2A36",
  "&ouml": "\xF6",
  "&ouml;": "\xF6",
  "&ovbar;": "\u233D",
  "&par;": "\u2225",
  "&para": "\xB6",
  "&para;": "\xB6",
  "&parallel;": "\u2225",
  "&parsim;": "\u2AF3",
  "&parsl;": "\u2AFD",
  "&part;": "\u2202",
  "&pcy;": "\u043F",
  "&percnt;": "%",
  "&period;": ".",
  "&permil;": "\u2030",
  "&perp;": "\u22A5",
  "&pertenk;": "\u2031",
  "&pfr;": "\u{1D52D}",
  "&phi;": "\u03C6",
  "&phiv;": "\u03D5",
  "&phmmat;": "\u2133",
  "&phone;": "\u260E",
  "&pi;": "\u03C0",
  "&pitchfork;": "\u22D4",
  "&piv;": "\u03D6",
  "&planck;": "\u210F",
  "&planckh;": "\u210E",
  "&plankv;": "\u210F",
  "&plus;": "+",
  "&plusacir;": "\u2A23",
  "&plusb;": "\u229E",
  "&pluscir;": "\u2A22",
  "&plusdo;": "\u2214",
  "&plusdu;": "\u2A25",
  "&pluse;": "\u2A72",
  "&plusmn": "\xB1",
  "&plusmn;": "\xB1",
  "&plussim;": "\u2A26",
  "&plustwo;": "\u2A27",
  "&pm;": "\xB1",
  "&pointint;": "\u2A15",
  "&popf;": "\u{1D561}",
  "&pound": "\xA3",
  "&pound;": "\xA3",
  "&pr;": "\u227A",
  "&prE;": "\u2AB3",
  "&prap;": "\u2AB7",
  "&prcue;": "\u227C",
  "&pre;": "\u2AAF",
  "&prec;": "\u227A",
  "&precapprox;": "\u2AB7",
  "&preccurlyeq;": "\u227C",
  "&preceq;": "\u2AAF",
  "&precnapprox;": "\u2AB9",
  "&precneqq;": "\u2AB5",
  "&precnsim;": "\u22E8",
  "&precsim;": "\u227E",
  "&prime;": "\u2032",
  "&primes;": "\u2119",
  "&prnE;": "\u2AB5",
  "&prnap;": "\u2AB9",
  "&prnsim;": "\u22E8",
  "&prod;": "\u220F",
  "&profalar;": "\u232E",
  "&profline;": "\u2312",
  "&profsurf;": "\u2313",
  "&prop;": "\u221D",
  "&propto;": "\u221D",
  "&prsim;": "\u227E",
  "&prurel;": "\u22B0",
  "&pscr;": "\u{1D4C5}",
  "&psi;": "\u03C8",
  "&puncsp;": "\u2008",
  "&qfr;": "\u{1D52E}",
  "&qint;": "\u2A0C",
  "&qopf;": "\u{1D562}",
  "&qprime;": "\u2057",
  "&qscr;": "\u{1D4C6}",
  "&quaternions;": "\u210D",
  "&quatint;": "\u2A16",
  "&quest;": "?",
  "&questeq;": "\u225F",
  "&quot": '"',
  "&quot;": '"',
  "&rAarr;": "\u21DB",
  "&rArr;": "\u21D2",
  "&rAtail;": "\u291C",
  "&rBarr;": "\u290F",
  "&rHar;": "\u2964",
  "&race;": "\u223D\u0331",
  "&racute;": "\u0155",
  "&radic;": "\u221A",
  "&raemptyv;": "\u29B3",
  "&rang;": "\u27E9",
  "&rangd;": "\u2992",
  "&range;": "\u29A5",
  "&rangle;": "\u27E9",
  "&raquo": "\xBB",
  "&raquo;": "\xBB",
  "&rarr;": "\u2192",
  "&rarrap;": "\u2975",
  "&rarrb;": "\u21E5",
  "&rarrbfs;": "\u2920",
  "&rarrc;": "\u2933",
  "&rarrfs;": "\u291E",
  "&rarrhk;": "\u21AA",
  "&rarrlp;": "\u21AC",
  "&rarrpl;": "\u2945",
  "&rarrsim;": "\u2974",
  "&rarrtl;": "\u21A3",
  "&rarrw;": "\u219D",
  "&ratail;": "\u291A",
  "&ratio;": "\u2236",
  "&rationals;": "\u211A",
  "&rbarr;": "\u290D",
  "&rbbrk;": "\u2773",
  "&rbrace;": "}",
  "&rbrack;": "]",
  "&rbrke;": "\u298C",
  "&rbrksld;": "\u298E",
  "&rbrkslu;": "\u2990",
  "&rcaron;": "\u0159",
  "&rcedil;": "\u0157",
  "&rceil;": "\u2309",
  "&rcub;": "}",
  "&rcy;": "\u0440",
  "&rdca;": "\u2937",
  "&rdldhar;": "\u2969",
  "&rdquo;": "\u201D",
  "&rdquor;": "\u201D",
  "&rdsh;": "\u21B3",
  "&real;": "\u211C",
  "&realine;": "\u211B",
  "&realpart;": "\u211C",
  "&reals;": "\u211D",
  "&rect;": "\u25AD",
  "&reg": "\xAE",
  "&reg;": "\xAE",
  "&rfisht;": "\u297D",
  "&rfloor;": "\u230B",
  "&rfr;": "\u{1D52F}",
  "&rhard;": "\u21C1",
  "&rharu;": "\u21C0",
  "&rharul;": "\u296C",
  "&rho;": "\u03C1",
  "&rhov;": "\u03F1",
  "&rightarrow;": "\u2192",
  "&rightarrowtail;": "\u21A3",
  "&rightharpoondown;": "\u21C1",
  "&rightharpoonup;": "\u21C0",
  "&rightleftarrows;": "\u21C4",
  "&rightleftharpoons;": "\u21CC",
  "&rightrightarrows;": "\u21C9",
  "&rightsquigarrow;": "\u219D",
  "&rightthreetimes;": "\u22CC",
  "&ring;": "\u02DA",
  "&risingdotseq;": "\u2253",
  "&rlarr;": "\u21C4",
  "&rlhar;": "\u21CC",
  "&rlm;": "\u200F",
  "&rmoust;": "\u23B1",
  "&rmoustache;": "\u23B1",
  "&rnmid;": "\u2AEE",
  "&roang;": "\u27ED",
  "&roarr;": "\u21FE",
  "&robrk;": "\u27E7",
  "&ropar;": "\u2986",
  "&ropf;": "\u{1D563}",
  "&roplus;": "\u2A2E",
  "&rotimes;": "\u2A35",
  "&rpar;": ")",
  "&rpargt;": "\u2994",
  "&rppolint;": "\u2A12",
  "&rrarr;": "\u21C9",
  "&rsaquo;": "\u203A",
  "&rscr;": "\u{1D4C7}",
  "&rsh;": "\u21B1",
  "&rsqb;": "]",
  "&rsquo;": "\u2019",
  "&rsquor;": "\u2019",
  "&rthree;": "\u22CC",
  "&rtimes;": "\u22CA",
  "&rtri;": "\u25B9",
  "&rtrie;": "\u22B5",
  "&rtrif;": "\u25B8",
  "&rtriltri;": "\u29CE",
  "&ruluhar;": "\u2968",
  "&rx;": "\u211E",
  "&sacute;": "\u015B",
  "&sbquo;": "\u201A",
  "&sc;": "\u227B",
  "&scE;": "\u2AB4",
  "&scap;": "\u2AB8",
  "&scaron;": "\u0161",
  "&sccue;": "\u227D",
  "&sce;": "\u2AB0",
  "&scedil;": "\u015F",
  "&scirc;": "\u015D",
  "&scnE;": "\u2AB6",
  "&scnap;": "\u2ABA",
  "&scnsim;": "\u22E9",
  "&scpolint;": "\u2A13",
  "&scsim;": "\u227F",
  "&scy;": "\u0441",
  "&sdot;": "\u22C5",
  "&sdotb;": "\u22A1",
  "&sdote;": "\u2A66",
  "&seArr;": "\u21D8",
  "&searhk;": "\u2925",
  "&searr;": "\u2198",
  "&searrow;": "\u2198",
  "&sect": "\xA7",
  "&sect;": "\xA7",
  "&semi;": ";",
  "&seswar;": "\u2929",
  "&setminus;": "\u2216",
  "&setmn;": "\u2216",
  "&sext;": "\u2736",
  "&sfr;": "\u{1D530}",
  "&sfrown;": "\u2322",
  "&sharp;": "\u266F",
  "&shchcy;": "\u0449",
  "&shcy;": "\u0448",
  "&shortmid;": "\u2223",
  "&shortparallel;": "\u2225",
  "&shy": "\xAD",
  "&shy;": "\xAD",
  "&sigma;": "\u03C3",
  "&sigmaf;": "\u03C2",
  "&sigmav;": "\u03C2",
  "&sim;": "\u223C",
  "&simdot;": "\u2A6A",
  "&sime;": "\u2243",
  "&simeq;": "\u2243",
  "&simg;": "\u2A9E",
  "&simgE;": "\u2AA0",
  "&siml;": "\u2A9D",
  "&simlE;": "\u2A9F",
  "&simne;": "\u2246",
  "&simplus;": "\u2A24",
  "&simrarr;": "\u2972",
  "&slarr;": "\u2190",
  "&smallsetminus;": "\u2216",
  "&smashp;": "\u2A33",
  "&smeparsl;": "\u29E4",
  "&smid;": "\u2223",
  "&smile;": "\u2323",
  "&smt;": "\u2AAA",
  "&smte;": "\u2AAC",
  "&smtes;": "\u2AAC\uFE00",
  "&softcy;": "\u044C",
  "&sol;": "/",
  "&solb;": "\u29C4",
  "&solbar;": "\u233F",
  "&sopf;": "\u{1D564}",
  "&spades;": "\u2660",
  "&spadesuit;": "\u2660",
  "&spar;": "\u2225",
  "&sqcap;": "\u2293",
  "&sqcaps;": "\u2293\uFE00",
  "&sqcup;": "\u2294",
  "&sqcups;": "\u2294\uFE00",
  "&sqsub;": "\u228F",
  "&sqsube;": "\u2291",
  "&sqsubset;": "\u228F",
  "&sqsubseteq;": "\u2291",
  "&sqsup;": "\u2290",
  "&sqsupe;": "\u2292",
  "&sqsupset;": "\u2290",
  "&sqsupseteq;": "\u2292",
  "&squ;": "\u25A1",
  "&square;": "\u25A1",
  "&squarf;": "\u25AA",
  "&squf;": "\u25AA",
  "&srarr;": "\u2192",
  "&sscr;": "\u{1D4C8}",
  "&ssetmn;": "\u2216",
  "&ssmile;": "\u2323",
  "&sstarf;": "\u22C6",
  "&star;": "\u2606",
  "&starf;": "\u2605",
  "&straightepsilon;": "\u03F5",
  "&straightphi;": "\u03D5",
  "&strns;": "\xAF",
  "&sub;": "\u2282",
  "&subE;": "\u2AC5",
  "&subdot;": "\u2ABD",
  "&sube;": "\u2286",
  "&subedot;": "\u2AC3",
  "&submult;": "\u2AC1",
  "&subnE;": "\u2ACB",
  "&subne;": "\u228A",
  "&subplus;": "\u2ABF",
  "&subrarr;": "\u2979",
  "&subset;": "\u2282",
  "&subseteq;": "\u2286",
  "&subseteqq;": "\u2AC5",
  "&subsetneq;": "\u228A",
  "&subsetneqq;": "\u2ACB",
  "&subsim;": "\u2AC7",
  "&subsub;": "\u2AD5",
  "&subsup;": "\u2AD3",
  "&succ;": "\u227B",
  "&succapprox;": "\u2AB8",
  "&succcurlyeq;": "\u227D",
  "&succeq;": "\u2AB0",
  "&succnapprox;": "\u2ABA",
  "&succneqq;": "\u2AB6",
  "&succnsim;": "\u22E9",
  "&succsim;": "\u227F",
  "&sum;": "\u2211",
  "&sung;": "\u266A",
  "&sup1": "\xB9",
  "&sup1;": "\xB9",
  "&sup2": "\xB2",
  "&sup2;": "\xB2",
  "&sup3": "\xB3",
  "&sup3;": "\xB3",
  "&sup;": "\u2283",
  "&supE;": "\u2AC6",
  "&supdot;": "\u2ABE",
  "&supdsub;": "\u2AD8",
  "&supe;": "\u2287",
  "&supedot;": "\u2AC4",
  "&suphsol;": "\u27C9",
  "&suphsub;": "\u2AD7",
  "&suplarr;": "\u297B",
  "&supmult;": "\u2AC2",
  "&supnE;": "\u2ACC",
  "&supne;": "\u228B",
  "&supplus;": "\u2AC0",
  "&supset;": "\u2283",
  "&supseteq;": "\u2287",
  "&supseteqq;": "\u2AC6",
  "&supsetneq;": "\u228B",
  "&supsetneqq;": "\u2ACC",
  "&supsim;": "\u2AC8",
  "&supsub;": "\u2AD4",
  "&supsup;": "\u2AD6",
  "&swArr;": "\u21D9",
  "&swarhk;": "\u2926",
  "&swarr;": "\u2199",
  "&swarrow;": "\u2199",
  "&swnwar;": "\u292A",
  "&szlig": "\xDF",
  "&szlig;": "\xDF",
  "&target;": "\u2316",
  "&tau;": "\u03C4",
  "&tbrk;": "\u23B4",
  "&tcaron;": "\u0165",
  "&tcedil;": "\u0163",
  "&tcy;": "\u0442",
  "&tdot;": "\u20DB",
  "&telrec;": "\u2315",
  "&tfr;": "\u{1D531}",
  "&there4;": "\u2234",
  "&therefore;": "\u2234",
  "&theta;": "\u03B8",
  "&thetasym;": "\u03D1",
  "&thetav;": "\u03D1",
  "&thickapprox;": "\u2248",
  "&thicksim;": "\u223C",
  "&thinsp;": "\u2009",
  "&thkap;": "\u2248",
  "&thksim;": "\u223C",
  "&thorn": "\xFE",
  "&thorn;": "\xFE",
  "&tilde;": "\u02DC",
  "&times": "\xD7",
  "&times;": "\xD7",
  "&timesb;": "\u22A0",
  "&timesbar;": "\u2A31",
  "&timesd;": "\u2A30",
  "&tint;": "\u222D",
  "&toea;": "\u2928",
  "&top;": "\u22A4",
  "&topbot;": "\u2336",
  "&topcir;": "\u2AF1",
  "&topf;": "\u{1D565}",
  "&topfork;": "\u2ADA",
  "&tosa;": "\u2929",
  "&tprime;": "\u2034",
  "&trade;": "\u2122",
  "&triangle;": "\u25B5",
  "&triangledown;": "\u25BF",
  "&triangleleft;": "\u25C3",
  "&trianglelefteq;": "\u22B4",
  "&triangleq;": "\u225C",
  "&triangleright;": "\u25B9",
  "&trianglerighteq;": "\u22B5",
  "&tridot;": "\u25EC",
  "&trie;": "\u225C",
  "&triminus;": "\u2A3A",
  "&triplus;": "\u2A39",
  "&trisb;": "\u29CD",
  "&tritime;": "\u2A3B",
  "&trpezium;": "\u23E2",
  "&tscr;": "\u{1D4C9}",
  "&tscy;": "\u0446",
  "&tshcy;": "\u045B",
  "&tstrok;": "\u0167",
  "&twixt;": "\u226C",
  "&twoheadleftarrow;": "\u219E",
  "&twoheadrightarrow;": "\u21A0",
  "&uArr;": "\u21D1",
  "&uHar;": "\u2963",
  "&uacute": "\xFA",
  "&uacute;": "\xFA",
  "&uarr;": "\u2191",
  "&ubrcy;": "\u045E",
  "&ubreve;": "\u016D",
  "&ucirc": "\xFB",
  "&ucirc;": "\xFB",
  "&ucy;": "\u0443",
  "&udarr;": "\u21C5",
  "&udblac;": "\u0171",
  "&udhar;": "\u296E",
  "&ufisht;": "\u297E",
  "&ufr;": "\u{1D532}",
  "&ugrave": "\xF9",
  "&ugrave;": "\xF9",
  "&uharl;": "\u21BF",
  "&uharr;": "\u21BE",
  "&uhblk;": "\u2580",
  "&ulcorn;": "\u231C",
  "&ulcorner;": "\u231C",
  "&ulcrop;": "\u230F",
  "&ultri;": "\u25F8",
  "&umacr;": "\u016B",
  "&uml": "\xA8",
  "&uml;": "\xA8",
  "&uogon;": "\u0173",
  "&uopf;": "\u{1D566}",
  "&uparrow;": "\u2191",
  "&updownarrow;": "\u2195",
  "&upharpoonleft;": "\u21BF",
  "&upharpoonright;": "\u21BE",
  "&uplus;": "\u228E",
  "&upsi;": "\u03C5",
  "&upsih;": "\u03D2",
  "&upsilon;": "\u03C5",
  "&upuparrows;": "\u21C8",
  "&urcorn;": "\u231D",
  "&urcorner;": "\u231D",
  "&urcrop;": "\u230E",
  "&uring;": "\u016F",
  "&urtri;": "\u25F9",
  "&uscr;": "\u{1D4CA}",
  "&utdot;": "\u22F0",
  "&utilde;": "\u0169",
  "&utri;": "\u25B5",
  "&utrif;": "\u25B4",
  "&uuarr;": "\u21C8",
  "&uuml": "\xFC",
  "&uuml;": "\xFC",
  "&uwangle;": "\u29A7",
  "&vArr;": "\u21D5",
  "&vBar;": "\u2AE8",
  "&vBarv;": "\u2AE9",
  "&vDash;": "\u22A8",
  "&vangrt;": "\u299C",
  "&varepsilon;": "\u03F5",
  "&varkappa;": "\u03F0",
  "&varnothing;": "\u2205",
  "&varphi;": "\u03D5",
  "&varpi;": "\u03D6",
  "&varpropto;": "\u221D",
  "&varr;": "\u2195",
  "&varrho;": "\u03F1",
  "&varsigma;": "\u03C2",
  "&varsubsetneq;": "\u228A\uFE00",
  "&varsubsetneqq;": "\u2ACB\uFE00",
  "&varsupsetneq;": "\u228B\uFE00",
  "&varsupsetneqq;": "\u2ACC\uFE00",
  "&vartheta;": "\u03D1",
  "&vartriangleleft;": "\u22B2",
  "&vartriangleright;": "\u22B3",
  "&vcy;": "\u0432",
  "&vdash;": "\u22A2",
  "&vee;": "\u2228",
  "&veebar;": "\u22BB",
  "&veeeq;": "\u225A",
  "&vellip;": "\u22EE",
  "&verbar;": "|",
  "&vert;": "|",
  "&vfr;": "\u{1D533}",
  "&vltri;": "\u22B2",
  "&vnsub;": "\u2282\u20D2",
  "&vnsup;": "\u2283\u20D2",
  "&vopf;": "\u{1D567}",
  "&vprop;": "\u221D",
  "&vrtri;": "\u22B3",
  "&vscr;": "\u{1D4CB}",
  "&vsubnE;": "\u2ACB\uFE00",
  "&vsubne;": "\u228A\uFE00",
  "&vsupnE;": "\u2ACC\uFE00",
  "&vsupne;": "\u228B\uFE00",
  "&vzigzag;": "\u299A",
  "&wcirc;": "\u0175",
  "&wedbar;": "\u2A5F",
  "&wedge;": "\u2227",
  "&wedgeq;": "\u2259",
  "&weierp;": "\u2118",
  "&wfr;": "\u{1D534}",
  "&wopf;": "\u{1D568}",
  "&wp;": "\u2118",
  "&wr;": "\u2240",
  "&wreath;": "\u2240",
  "&wscr;": "\u{1D4CC}",
  "&xcap;": "\u22C2",
  "&xcirc;": "\u25EF",
  "&xcup;": "\u22C3",
  "&xdtri;": "\u25BD",
  "&xfr;": "\u{1D535}",
  "&xhArr;": "\u27FA",
  "&xharr;": "\u27F7",
  "&xi;": "\u03BE",
  "&xlArr;": "\u27F8",
  "&xlarr;": "\u27F5",
  "&xmap;": "\u27FC",
  "&xnis;": "\u22FB",
  "&xodot;": "\u2A00",
  "&xopf;": "\u{1D569}",
  "&xoplus;": "\u2A01",
  "&xotime;": "\u2A02",
  "&xrArr;": "\u27F9",
  "&xrarr;": "\u27F6",
  "&xscr;": "\u{1D4CD}",
  "&xsqcup;": "\u2A06",
  "&xuplus;": "\u2A04",
  "&xutri;": "\u25B3",
  "&xvee;": "\u22C1",
  "&xwedge;": "\u22C0",
  "&yacute": "\xFD",
  "&yacute;": "\xFD",
  "&yacy;": "\u044F",
  "&ycirc;": "\u0177",
  "&ycy;": "\u044B",
  "&yen": "\xA5",
  "&yen;": "\xA5",
  "&yfr;": "\u{1D536}",
  "&yicy;": "\u0457",
  "&yopf;": "\u{1D56A}",
  "&yscr;": "\u{1D4CE}",
  "&yucy;": "\u044E",
  "&yuml": "\xFF",
  "&yuml;": "\xFF",
  "&zacute;": "\u017A",
  "&zcaron;": "\u017E",
  "&zcy;": "\u0437",
  "&zdot;": "\u017C",
  "&zeetrf;": "\u2128",
  "&zeta;": "\u03B6",
  "&zfr;": "\u{1D537}",
  "&zhcy;": "\u0436",
  "&zigrarr;": "\u21DD",
  "&zopf;": "\u{1D56B}",
  "&zscr;": "\u{1D4CF}",
  "&zwj;": "\u200D",
  "&zwnj;": "\u200C"
};

// node_modules/postal-mime/dist/esm/text-format.js
var C1_ENTITY_REPLACEMENTS = /* @__PURE__ */ new Map([
  [128, 8364],
  [130, 8218],
  [131, 402],
  [132, 8222],
  [133, 8230],
  [134, 8224],
  [135, 8225],
  [136, 710],
  [137, 8240],
  [138, 352],
  [139, 8249],
  [140, 338],
  [142, 381],
  [145, 8216],
  [146, 8217],
  [147, 8220],
  [148, 8221],
  [149, 8226],
  [150, 8211],
  [151, 8212],
  [152, 732],
  [153, 8482],
  [154, 353],
  [155, 8250],
  [156, 339],
  [158, 382],
  [159, 376]
]);
function decodeHTMLEntities(str3) {
  return str3.replace(/&(#\d+|#x[a-f0-9]+|[a-z]+\d*);?/gi, (match2, entity) => {
    if (typeof htmlEntities[match2] === "string") {
      return htmlEntities[match2];
    }
    if (entity.charAt(0) !== "#" || match2.charAt(match2.length - 1) !== ";") {
      return match2;
    }
    let codePoint;
    if (entity.charAt(1).toLowerCase() === "x") {
      codePoint = parseInt(entity.slice(2), 16);
    } else {
      codePoint = parseInt(entity.slice(1), 10);
    }
    let output = "";
    if (codePoint === 0 || codePoint >= 55296 && codePoint <= 57343 || codePoint > 1114111) {
      return "\uFFFD";
    }
    codePoint = C1_ENTITY_REPLACEMENTS.get(codePoint) ?? codePoint;
    if (codePoint > 65535) {
      codePoint -= 65536;
      output += String.fromCharCode(codePoint >>> 10 & 1023 | 55296);
      codePoint = 56320 | codePoint & 1023;
    }
    output += String.fromCharCode(codePoint);
    return output;
  });
}
__name(decodeHTMLEntities, "decodeHTMLEntities");
var hexByte = /* @__PURE__ */ __name((value) => value.toString(16).toUpperCase().padStart(2, "0"), "hexByte");
function escapeHtml(str3) {
  return str3.trim().replace(/[<>"'?&]/g, (c2) => "&#x" + hexByte(c2.charCodeAt(0)) + ";");
}
__name(escapeHtml, "escapeHtml");
var MAILTO_UNSAFE = /[^A-Za-z0-9\-._~!$'()*+,;:@]+/g;
var PERCENT_ENCODED = Array.from({ length: 256 }, (_, byte) => "%" + hexByte(byte));
function encodeMailto(address) {
  return address.replace(MAILTO_UNSAFE, (run) => Array.from(textEncoder.encode(run), (byte) => PERCENT_ENCODED[byte]).join(""));
}
__name(encodeMailto, "encodeMailto");
function textToHtml(str3) {
  let html = escapeHtml(str3).replace(/\n/g, "<br />");
  return "<div>" + html + "</div>";
}
__name(textToHtml, "textToHtml");
function createFinder(str3, regex) {
  let searchedFrom = Infinity;
  let found = null;
  return (pos) => {
    if (pos < searchedFrom || found && pos > found.index) {
      regex.lastIndex = pos;
      found = regex.exec(str3);
      searchedFrom = pos;
    }
    return found;
  };
}
__name(createFinder, "createFinder");
function throughLastTag(str3, process) {
  const end = str3.lastIndexOf(">") + 1;
  return process(str3.slice(0, end)) + str3.slice(end);
}
__name(throughLastTag, "throughLastTag");
function replaceClosedTags(str3, pattern, replacement) {
  return throughLastTag(str3, (head) => head.replace(pattern, replacement));
}
__name(replaceClosedTags, "replaceClosedTags");
function replaceTags(str3, prefix3, pattern, replacement) {
  const parts = [];
  let copied = 0;
  let searchFrom = 0;
  while (true) {
    prefix3.lastIndex = searchFrom;
    const candidate = prefix3.exec(str3);
    if (!candidate) {
      break;
    }
    const start = candidate.index;
    const gt = str3.indexOf(">", start);
    if (gt < 0) {
      break;
    }
    pattern.lastIndex = start;
    const match2 = pattern.exec(str3);
    if (!match2) {
      searchFrom = gt + 1;
      continue;
    }
    parts.push(str3.slice(copied, start), replacement(...match2));
    copied = searchFrom = start + match2[0].length;
  }
  parts.push(str3.slice(copied));
  return parts.join("");
}
__name(replaceTags, "replaceTags");
function replaceBlocks(str3, open, openToGt, close, closeToGt, replacement) {
  const nextGt = createFinder(str3, />/g);
  const nextClose = createFinder(str3, close);
  const parts = [];
  let copied = 0;
  let searchFrom = 0;
  while (true) {
    open.lastIndex = searchFrom;
    const opener = open.exec(str3);
    if (!opener) {
      break;
    }
    const start = opener.index;
    searchFrom = start + 1;
    let from = start + opener[0].length;
    if (openToGt) {
      const gt = nextGt(from);
      if (!gt) {
        break;
      }
      from = gt.index + 1;
    }
    const closer = nextClose(from);
    if (!closer) {
      break;
    }
    let end = closer.index + closer[0].length;
    if (closeToGt) {
      const gt = nextGt(end);
      if (!gt) {
        break;
      }
      end = gt.index + 1;
    }
    parts.push(str3.slice(copied, start), replacement);
    copied = searchFrom = end;
  }
  parts.push(str3.slice(copied));
  return parts.join("");
}
__name(replaceBlocks, "replaceBlocks");
function stripThroughLastTag(str3, prefix3) {
  const limit2 = str3.lastIndexOf(">");
  let last = -1;
  prefix3.lastIndex = 0;
  let match2;
  while ((match2 = prefix3.exec(str3)) && match2.index < limit2) {
    last = match2.index;
  }
  return last < 0 ? str3 : str3.slice(str3.indexOf(">", last) + 1);
}
__name(stripThroughLastTag, "stripThroughLastTag");
function stripFromFirstTag(str3, prefix3) {
  prefix3.lastIndex = 0;
  const match2 = prefix3.exec(str3);
  return match2 && match2.index < str3.lastIndexOf(">") ? str3.slice(0, match2.index) : str3;
}
__name(stripFromFirstTag, "stripFromFirstTag");
function htmlToText(str3) {
  str3 = str3.replace(/\r\n|[\n\r\u2028\u2029]/g, "");
  str3 = replaceBlocks(str3, /<!--/g, false, /-->/g, false, " ");
  str3 = replaceClosedTags(str3, /<br\b[^>]*>/gi, "\n");
  str3 = replaceClosedTags(str3, /<\/?(p|div|table|tr|td|th)\b[^>]*>/gi, "\n\n");
  str3 = replaceBlocks(str3, /<script\b/gi, true, /<\/script\b/gi, true, " ");
  str3 = replaceBlocks(str3, /<style\b/gi, true, /<\/style\b/gi, true, " ");
  str3 = stripThroughLastTag(str3, /<body\b/gi);
  str3 = stripThroughLastTag(str3, /<\/head\b/gi);
  str3 = stripThroughLastTag(str3, /<!doctype\b/gi);
  str3 = stripFromFirstTag(str3, /<\/body\b/gi);
  str3 = stripFromFirstTag(str3, /<\/html\b/gi);
  str3 = throughLastTag(str3, (head) => replaceTags(head, /<a\b/gi, /<a\b[^>]*href\s*=\s*["']?([^\s"']+)[^>]*>/iy, (match2, href) => ` (${href}) `));
  str3 = replaceClosedTags(str3, /<\/?(span|em|i|strong|b|u|a)\b[^>]*>/gi, "");
  str3 = replaceTags(str3, /<li\b/gi, /<li\b[^>]*>[\n\u0001\s]*/iy, () => "* ");
  str3 = replaceClosedTags(str3, /<hr\b[^>]*>/g, "\n-------------\n");
  str3 = replaceClosedTags(str3, /<[^>]*>/g, " ");
  str3 = str3.replace(/\u0001/g, "\n").replace(/[ \t]+/g, " ").replace(/^\s+$/gm, "").replace(/\n\n+/g, "\n\n").replace(/^\n+/, "\n").replace(/\n+$/, "\n");
  str3 = decodeHTMLEntities(str3);
  return str3;
}
__name(htmlToText, "htmlToText");
var dateFormatter = null;
function formatDate(date) {
  if (typeof Intl === "undefined") {
    return date;
  }
  const parsed = new Date(date);
  if (isNaN(parsed.getTime())) {
    return date;
  }
  dateFormatter ??= new Intl.DateTimeFormat("default", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hour12: false
  });
  return dateFormatter.format(parsed);
}
__name(formatDate, "formatDate");
function formatTextAddress(address) {
  return (address.name ? [address.name, `<${address.address}>`] : [address.address]).join(" ");
}
__name(formatTextAddress, "formatTextAddress");
function formatTextAddresses(addresses) {
  let parts = [];
  let processAddress = /* @__PURE__ */ __name((address, partCounter) => {
    if (partCounter) {
      parts.push(", ");
    }
    if (address.group) {
      let groupStart = `${address.name}:`;
      let groupEnd = `;`;
      parts.push(groupStart);
      address.group.forEach(processAddress);
      parts.push(groupEnd);
    } else {
      parts.push(formatTextAddress(address));
    }
  }, "processAddress");
  addresses.forEach(processAddress);
  return parts.join("");
}
__name(formatTextAddresses, "formatTextAddresses");
function formatHtmlAddress(address) {
  return `<a href="mailto:${escapeHtml(encodeMailto(address.address))}" class="postal-email-address">${escapeHtml(address.name || `<${address.address}>`)}</a>`;
}
__name(formatHtmlAddress, "formatHtmlAddress");
function formatHtmlAddresses(addresses) {
  let parts = [];
  let processAddress = /* @__PURE__ */ __name((address, partCounter) => {
    if (partCounter) {
      parts.push('<span class="postal-email-address-separator">, </span>');
    }
    if (address.group) {
      let groupStart = `<span class="postal-email-address-group">${escapeHtml(address.name)}:</span>`;
      let groupEnd = `<span class="postal-email-address-group">;</span>`;
      parts.push(groupStart);
      address.group.forEach(processAddress);
      parts.push(groupEnd);
    } else {
      parts.push(formatHtmlAddress(address));
    }
  }, "processAddress");
  addresses.forEach(processAddress);
  return parts.join(" ");
}
__name(formatHtmlAddresses, "formatHtmlAddresses");
function foldLines(str3, lineLength, afterSpace) {
  str3 = (str3 || "").toString();
  lineLength = lineLength || 76;
  let pos = 0, len = str3.length, result = "", line, match2;
  while (pos < len) {
    line = str3.slice(pos, pos + lineLength);
    if (line.length < lineLength) {
      result += line;
      break;
    }
    if (match2 = line.match(/^[^\n\r]*(\r?\n|\r)/)) {
      line = match2[0];
      result += line;
      pos += line.length;
      continue;
    } else if ((match2 = line.match(/(\s+)[^\s]*$/)) && match2[0].length - (afterSpace ? (match2[1] || "").length : 0) < line.length) {
      line = line.slice(0, line.length - (match2[0].length - (afterSpace ? (match2[1] || "").length : 0)));
    } else if (match2 = str3.slice(pos + line.length).match(/^[^\s]+(\s*)/)) {
      line = line + match2[0].slice(0, match2[0].length - (!afterSpace ? (match2[1] || "").length : 0));
    }
    result += line;
    pos += line.length;
    if (pos < len) {
      result += "\r\n";
    }
  }
  return result;
}
__name(foldLines, "foldLines");
function formatTextHeader(message2) {
  let rows = [];
  if (message2.from) {
    rows.push({ key: "From", val: formatTextAddresses([message2.from]) });
  }
  if (message2.subject) {
    rows.push({ key: "Subject", val: message2.subject });
  }
  if (message2.date) {
    rows.push({ key: "Date", val: formatDate(message2.date) });
  }
  if (message2.to && message2.to.length) {
    rows.push({ key: "To", val: formatTextAddresses(message2.to) });
  }
  if (message2.cc && message2.cc.length) {
    rows.push({ key: "Cc", val: formatTextAddresses(message2.cc) });
  }
  if (message2.bcc && message2.bcc.length) {
    rows.push({ key: "Bcc", val: formatTextAddresses(message2.bcc) });
  }
  let maxKeyLength = rows.map((r) => r.key.length).reduce((acc, cur) => {
    return cur > acc ? cur : acc;
  }, 0);
  const lines = rows.flatMap((row) => {
    let sepLen = maxKeyLength - row.key.length;
    let prefix3 = `${row.key}: ${" ".repeat(sepLen)}`;
    let emptyPrefix = `${" ".repeat(row.key.length + 1)} ${" ".repeat(sepLen)}`;
    let foldedLines = foldLines(row.val, 80, true).split(/\r?\n/).map((line) => line.trim());
    return foldedLines.map((line, i) => `${i ? emptyPrefix : prefix3}${line}`);
  });
  let maxLineLength = lines.map((r) => r.length).reduce((acc, cur) => {
    return cur > acc ? cur : acc;
  }, 0);
  let lineMarker = "-".repeat(maxLineLength);
  let template = `
${lineMarker}
${lines.join("\n")}
${lineMarker}
`;
  return template;
}
__name(formatTextHeader, "formatTextHeader");
function formatHtmlHeader(message2) {
  let rows = [];
  if (message2.from) {
    rows.push(
      // through the plural formatter, because `From:` may hold RFC 5322 group syntax
      // and a group has no address of its own
      `<div class="postal-email-header-key">From</div><div class="postal-email-header-value">${formatHtmlAddresses([message2.from])}</div>`
    );
  }
  if (message2.subject) {
    rows.push(`<div class="postal-email-header-key">Subject</div><div class="postal-email-header-value postal-email-header-subject">${escapeHtml(message2.subject)}</div>`);
  }
  if (message2.date) {
    rows.push(`<div class="postal-email-header-key">Date</div><div class="postal-email-header-value postal-email-header-date" data-date="${escapeHtml(message2.date)}">${escapeHtml(formatDate(message2.date))}</div>`);
  }
  if (message2.to && message2.to.length) {
    rows.push(`<div class="postal-email-header-key">To</div><div class="postal-email-header-value">${formatHtmlAddresses(message2.to)}</div>`);
  }
  if (message2.cc && message2.cc.length) {
    rows.push(`<div class="postal-email-header-key">Cc</div><div class="postal-email-header-value">${formatHtmlAddresses(message2.cc)}</div>`);
  }
  if (message2.bcc && message2.bcc.length) {
    rows.push(`<div class="postal-email-header-key">Bcc</div><div class="postal-email-header-value">${formatHtmlAddresses(message2.bcc)}</div>`);
  }
  let template = `<div class="postal-email-header">${rows.length ? '<div class="postal-email-header-row">' : ""}${rows.join('</div>\n<div class="postal-email-header-row">')}${rows.length ? "</div>" : ""}</div>`;
  return template;
}
__name(formatHtmlHeader, "formatHtmlHeader");

// node_modules/postal-mime/dist/esm/address-parser.js
var TOKEN_OPERATOR = 1;
var TOKEN_NO_BREAK = 2;
var TOKEN_DIRTY = 4;
var TOKEN_ESCAPES = 8;
var TOKEN_STARTS_ESCAPED = 16;
var TOKEN_CONTROL = 32;
var TokenList = class {
  static {
    __name(this, "TokenList");
  }
  constructor(str3) {
    this.str = str3;
    this.slots = new Int32Array(48);
    this.length = 0;
    this.cleaned = /* @__PURE__ */ new Map();
  }
  /**
   * Appends a token
   *
   * @param kind Kind and flags of the token
   * @param start Offset of its first character
   * @param end Offset just past its last character
   * @return Index of the token
   */
  push(kind, start, end) {
    if ((this.length + 1) * 3 > this.slots.length) {
      const grown = new Int32Array(this.slots.length * 2);
      grown.set(this.slots);
      this.slots = grown;
    }
    const at = this.length * 3;
    this.slots[at] = kind;
    this.slots[at + 1] = start;
    this.slots[at + 2] = end;
    return this.length++;
  }
  /**
   * Offset of the first character of a token that is part of its value. A text run that is
   * no plain slice of the field still spans the whitespace and control characters its value
   * is trimmed of.
   */
  contentStart(index) {
    let start = this.slots[index * 3 + 1];
    const end = this.slots[index * 3 + 2];
    while (start < end && isDroppedCode(this.str.charCodeAt(start))) {
      start++;
    }
    return start;
  }
  /**
   * Offset just past the last character of a token that is part of its value
   */
  contentEnd(index) {
    const start = this.slots[index * 3 + 1];
    let end = this.slots[index * 3 + 2];
    while (end > start && isDroppedCode(this.str.charCodeAt(end - 1))) {
      end--;
    }
    return end;
  }
  /**
   * The character of an operator token, an empty string for a text run
   */
  operatorAt(index) {
    const at = index * 3;
    return this.slots[at] & TOKEN_OPERATOR ? this.str.charAt(this.slots[at + 1]) : "";
  }
  /**
   * Whether a token is an operator
   */
  isOperator(index) {
    return (this.slots[index * 3] & TOKEN_OPERATOR) !== 0;
  }
  /**
   * Whether the next character continues the run of a token without whitespace in between
   */
  noBreak(index) {
    return (this.slots[index * 3] & TOKEN_NO_BREAK) !== 0;
  }
  /**
   * Whether a control character was left out of the value of a token
   */
  hasControl(index) {
    return (this.slots[index * 3] & TOKEN_CONTROL) !== 0;
  }
  /**
   * Value of a token
   */
  value(index) {
    const cleaned = this.cleaned.get(index);
    if (cleaned !== void 0) {
      return cleaned;
    }
    return this.str.slice(this.slots[index * 3 + 1], this.slots[index * 3 + 2]);
  }
};
var HAS_WHITESPACE = /\s/;
var QUOTED_LOCAL_ADDR = /^("(?:[^"\\]|\\[\s\S])*"@\S+)(?:\s+([\s\S]+))?$/;
var ADDR_SPEC = /^[^@\s]+@[^@\s]+$/;
var LITERAL_ADDR_SPEC = /^[^@\s]+@\[[^[\]\\\s]*\]$/;
var QUOTED_LOCAL_DOMAIN = /^@(?:[^@\s"]+|\[[^[\]\\\s]*\])$/;
function isAddrSpec(value) {
  return ADDR_SPEC.test(value) || LITERAL_ADDR_SPEC.test(value);
}
__name(isAddrSpec, "isAddrSpec");
var LOOSE_ADDR_SPEC = /^[^@\s]+@\S+$/;
var LOOSE_TEXT_ADDR = /\s*\b[^@\s]+@[^\s]+\b\s*/y;
var DOMAIN_LITERAL_TAIL = /@(\[[^[\]\\]*\])$/;
function domainAt(address) {
  const literal = address.charAt(address.length - 1) === "]" ? DOMAIN_LITERAL_TAIL.exec(address) : null;
  return literal ? address.length - literal[1].length - 1 : address.lastIndexOf("@");
}
__name(domainAt, "domainAt");
function quoteLocalPart(address) {
  const lastAt = domainAt(address);
  if (lastAt < 0) {
    return address;
  }
  const user = address.substring(0, lastAt);
  if (/^[^\s"(),:;<>@[\\\]]+$/.test(user) || /^"(?:[^"\\]|\\[\s\S])*"$/.test(user)) {
    return address;
  }
  return '"' + user.replace(/["\\]/g, "\\$&") + '"@' + address.substring(lastAt + 1);
}
__name(quoteLocalPart, "quoteLocalPart");
function isSpaceCode(code) {
  return code === 32 || code >= 9 && code <= 13 || code === 160 || code === 5760 || code >= 8192 && code <= 8202 || code === 8232 || code === 8233 || code === 8239 || code === 8287 || code === 12288 || code === 65279;
}
__name(isSpaceCode, "isSpaceCode");
function isFoldingSpaceCode(code) {
  return code === 32 || code === 9 || code === 13 || code === 10;
}
__name(isFoldingSpaceCode, "isFoldingSpaceCode");
function isFoldingGap(str3, from, to) {
  for (let i = from; i < to; i++) {
    if (!isFoldingSpaceCode(str3.charCodeAt(i))) {
      return false;
    }
  }
  return true;
}
__name(isFoldingGap, "isFoldingGap");
function isDroppedCode(code) {
  return code < 32 || code === 127 || isSpaceCode(code);
}
__name(isDroppedCode, "isDroppedCode");
function isWordCode(code) {
  return code >= 48 && code <= 57 || code >= 65 && code <= 90 || code >= 97 && code <= 122 || code === 95;
}
__name(isWordCode, "isWordCode");
function isBoundary(text2, at) {
  return isWordCode(text2.charCodeAt(at - 1)) !== isWordCode(text2.charCodeAt(at));
}
__name(isBoundary, "isBoundary");
function indexOfAt(text2, from, to) {
  for (let i = from; i < to; i++) {
    if (text2.charCodeAt(i) === 64) {
      return i;
    }
  }
  return -1;
}
__name(indexOfAt, "indexOfAt");
var LEADING_QUOTED_STRING = /^"(?:[^"\\]|\\[\s\S])*"/;
function joinAtSpacing(value, at) {
  if (at < 0) {
    return value;
  }
  let start = at;
  while (start > 0 && isSpaceCode(value.charCodeAt(start - 1))) {
    start--;
  }
  let end = at + 1;
  while (end < value.length && isSpaceCode(value.charCodeAt(end))) {
    end++;
  }
  const joined = start === at && end === at + 1 ? value : value.slice(0, start) + "@" + value.slice(end);
  return joinDomainDotSpacing(joined, start);
}
__name(joinAtSpacing, "joinAtSpacing");
var ASCII_ATEXT = new Uint8Array(128);
for (let code = 33; code < 127; code++) {
  ASCII_ATEXT[code] = '()<>[]:;@\\,."'.indexOf(String.fromCharCode(code)) < 0 ? 1 : 0;
}
function isAtextCode(code) {
  return code < 128 ? ASCII_ATEXT[code] === 1 : !isSpaceCode(code);
}
__name(isAtextCode, "isAtextCode");
function joinDomainDotSpacing(value, at) {
  const len = value.length;
  let pos = at + 1;
  let spaced = false;
  for (; ; ) {
    const labelStart = pos;
    while (pos < len && isAtextCode(value.charCodeAt(pos))) {
      pos++;
    }
    if (pos === labelStart) {
      break;
    }
    let next = pos;
    while (next < len && isFoldingSpaceCode(value.charCodeAt(next))) {
      next++;
    }
    if (value.charCodeAt(next) !== 46) {
      break;
    }
    next++;
    while (next < len && isFoldingSpaceCode(value.charCodeAt(next))) {
      next++;
    }
    if (next >= len || !isAtextCode(value.charCodeAt(next))) {
      break;
    }
    spaced = spaced || next !== pos + 1;
    pos = next;
  }
  if (!spaced) {
    return value;
  }
  let domain = "";
  for (let k = at + 1; k < pos; k++) {
    if (!isFoldingSpaceCode(value.charCodeAt(k))) {
      domain += value.charAt(k);
    }
  }
  return value.slice(0, at + 1) + domain + value.slice(pos);
}
__name(joinDomainDotSpacing, "joinDomainDotSpacing");
function collapseAtSpacing(value) {
  const quoted = LEADING_QUOTED_STRING.exec(value);
  if (quoted) {
    let at2 = quoted[0].length;
    while (at2 < value.length && isSpaceCode(value.charCodeAt(at2))) {
      at2++;
    }
    if (value.charAt(at2) === "@" && value.indexOf("@", at2 + 1) < 0) {
      return joinAtSpacing(value, at2);
    }
  }
  const at = value.indexOf("@");
  if (at < 0 || value.indexOf("@", at + 1) >= 0 || value.lastIndexOf('"') > at) {
    return value;
  }
  return joinAtSpacing(value, at);
}
__name(collapseAtSpacing, "collapseAtSpacing");
function looseAddressStart(text2) {
  const len = text2.length;
  let pos = 0;
  while (pos < len) {
    while (pos < len && isSpaceCode(text2.charCodeAt(pos))) {
      pos++;
    }
    if (pos >= len) {
      break;
    }
    const runStart = pos;
    let runEnd = pos;
    while (runEnd < len && !isSpaceCode(text2.charCodeAt(runEnd))) {
      runEnd++;
    }
    let at = indexOfAt(text2, runStart, runEnd);
    if (at >= 0) {
      let lastBoundary = -1;
      for (let k = runEnd; k > runStart; k--) {
        if (isBoundary(text2, k)) {
          lastBoundary = k;
          break;
        }
      }
      let atomStart = runStart;
      while (lastBoundary >= 0 && at >= 0) {
        if (at > atomStart && runEnd > at + 1 && lastBoundary > at + 1) {
          for (let start = atomStart; start < at; start++) {
            if (isBoundary(text2, start)) {
              if (start > runStart) {
                return start;
              }
              let padded = runStart;
              while (padded > 0 && isSpaceCode(text2.charCodeAt(padded - 1))) {
                padded--;
              }
              return padded;
            }
          }
        }
        atomStart = at + 1;
        at = indexOfAt(text2, atomStart, runEnd);
      }
    }
    pos = runEnd;
  }
  return -1;
}
__name(looseAddressStart, "looseAddressStart");
function recoverAddrSpec(address, text2) {
  address = collapseAtSpacing(address);
  if (!HAS_WHITESPACE.test(address)) {
    return { address, text: text2 };
  }
  let rest;
  const quoted = address.match(QUOTED_LOCAL_ADDR);
  if (quoted) {
    if (!quoted[2]) {
      return { address, text: text2 };
    }
    address = quoted[1];
    rest = [quoted[2]];
  } else {
    if (address.indexOf('"') >= 0) {
      return { address, text: text2 };
    }
    const parts = address.split(/\s+/);
    let addrIndex = parts.findIndex(isAddrSpec);
    if (addrIndex < 0) {
      addrIndex = parts.findIndex((part) => LOOSE_ADDR_SPEC.test(part));
    }
    if (addrIndex < 0) {
      return { address, text: text2 };
    }
    address = parts.splice(addrIndex, 1)[0];
    rest = parts;
  }
  return {
    address,
    text: [text2, ...rest].filter((part) => part).join(" ")
  };
}
__name(recoverAddrSpec, "recoverAddrSpec");
function stripAddressComments(address) {
  const comments = [];
  let result = "";
  let comment = "";
  let depth = 0;
  let closer = "";
  let lastChar = "";
  let pendingSpace = false;
  let firstChar = "";
  let quoteSeen = false;
  let routeEnd = -1;
  for (let i = 0, len = address.length; i < len; i++) {
    const chr = address.charAt(i);
    if (depth) {
      if (chr === "\\" && i < len - 1) {
        comment += address.charAt(++i);
      } else if (chr === "(") {
        depth++;
        comment += chr;
      } else if (chr === ")" && !--depth) {
        comments.push(comment.trim());
        comment = "";
        pendingSpace = lastChar !== "@";
      } else {
        comment += chr;
      }
      continue;
    }
    if (pendingSpace && chr !== "(") {
      pendingSpace = false;
      if (chr !== "@" && chr !== "<" && !isSpaceCode(address.charCodeAt(i))) {
        result += " ";
        lastChar = " ";
      }
    }
    if (closer) {
      if (chr === "\\" && closer === '"' && i < len - 1) {
        result += chr + address.charAt(++i);
        lastChar = address.charAt(i);
        continue;
      }
      if (chr === closer) {
        closer = "";
      }
    } else if (chr === '"') {
      closer = '"';
      quoteSeen = true;
    } else if (chr === ":" && routeEnd < 0 && firstChar === "@" && !quoteSeen) {
      routeEnd = result.length + 1;
    } else if (chr === "[") {
      closer = "]";
    } else if (chr === "(") {
      depth = 1;
      continue;
    } else if (chr === "<") {
      result = "";
      lastChar = "";
      comments.length = 0;
      firstChar = "";
      quoteSeen = false;
      routeEnd = -1;
      continue;
    }
    result += chr;
    lastChar = chr;
    if (!firstChar && !isSpaceCode(address.charCodeAt(i))) {
      firstChar = chr;
    }
  }
  if (routeEnd >= 0 && result.indexOf("@", routeEnd) >= 0) {
    result = result.slice(routeEnd);
  }
  if (depth) {
    comments.push(comment.trim());
  }
  return { address: result.trim(), comments: comments.filter((text2) => text2) };
}
__name(stripAddressComments, "stripAddressComments");
function collectAddressParts(tokens, from, to) {
  let state = "text";
  let data = {
    address: [],
    comment: [],
    text: [],
    addressControl: [],
    textControl: [],
    textWasQuoted: [],
    // Track which text tokens came from inside quotes
    // For a text run that is a quoted local part followed by the unquoted '@' and domain
    // of an addr-spec, '"user"@example.com', the length of the local part, -1 otherwise
    quotedLocalAt: []
  };
  let lastTextPureQuoted = false;
  let lastTextHasAt = false;
  let lastTextOpen = false;
  let gapFrom = 0;
  let gapsFolding = true;
  let i;
  let insideQuotes = false;
  const lastChars = { address: "", comment: "", text: "" };
  for (i = from; i < to; i++) {
    const value = tokens.value(i);
    const prevOperator = i > from ? tokens.operatorAt(i - 1) : "";
    const prevNoBreak = i > from && tokens.noBreak(i - 1);
    if (tokens.isOperator(i)) {
      switch (value) {
        case "<":
          state = "address";
          insideQuotes = false;
          lastTextOpen = false;
          break;
        case "(":
          state = "comment";
          insideQuotes = false;
          gapsFolding = gapsFolding && isFoldingGap(tokens.str, gapFrom, tokens.contentStart(i));
          break;
        case '"':
          insideQuotes = !insideQuotes;
          state = "text";
          lastTextOpen = false;
          break;
        default:
          state = "text";
          insideQuotes = false;
          if (value !== ")") {
            lastTextOpen = false;
          } else {
            gapFrom = tokens.contentEnd(i);
          }
          break;
      }
    } else {
      const opensAfterEmptyQuotedString = prevOperator === '"' && prevNoBreak && i > from + 1 && tokens.operatorAt(i - 2) === '"';
      const secondAt = lastTextHasAt && prevOperator === ")" && value.indexOf("@") >= 0;
      const joinsDomain = !secondAt && lastTextOpen && lastTextHasAt && prevOperator === ")" && (lastChars.text === "." || value.charAt(0) === ".") && gapsFolding && isFoldingGap(tokens.str, gapFrom, tokens.contentStart(i));
      const joins = joinsDomain || !secondAt && prevNoBreak && data[state].length > 0 && (prevOperator !== ")" || lastChars[state] === "@" || value.charAt(0) === "@");
      if (joins) {
        const last = data[state].length - 1;
        if (state === "text" && !insideQuotes) {
          if (lastTextPureQuoted && value.charAt(0) === "@") {
            data.quotedLocalAt[last] = data.text[last].length;
          }
          lastTextPureQuoted = false;
        }
        data[state][last] += value;
        if (state === "text" && insideQuotes) {
          data.textWasQuoted[last] = true;
        }
        if (tokens.hasControl(i) && state !== "comment") {
          data[state === "text" ? "textControl" : "addressControl"][last] = true;
        }
      } else {
        data[state].push(value);
        if (state !== "comment") {
          data[state === "text" ? "textControl" : "addressControl"].push(tokens.hasControl(i));
        }
        if (state === "text") {
          data.textWasQuoted.push(insideQuotes || opensAfterEmptyQuotedString);
          data.quotedLocalAt.push(opensAfterEmptyQuotedString && value.charAt(0) === "@" ? 0 : -1);
          lastTextPureQuoted = insideQuotes;
        }
      }
      lastChars[state] = value.charAt(value.length - 1);
      if (state === "text") {
        lastTextHasAt = joins && lastTextHasAt || !insideQuotes && value.indexOf("@") >= 0;
        lastTextOpen = true;
        gapFrom = tokens.contentEnd(i);
        gapsFolding = true;
      }
    }
  }
  let textFromComment = false;
  if (!data.text.length && data.comment.length) {
    data.text = data.comment;
    data.textControl = data.comment.map(() => false);
    data.comment = [];
    textFromComment = true;
  }
  return { data, textFromComment };
}
__name(collectAddressParts, "collectAddressParts");
function groupName(tokens, from, to) {
  return decodeWords(collectAddressParts(tokens, from, to).data.text.join(" "));
}
__name(groupName, "groupName");
function _handleAddress(tokens, from, to) {
  const collected = collectAddressParts(tokens, from, to);
  const data = collected.data;
  let textFromComment = collected.textFromComment;
  let i;
  const addressComments = [];
  const addressParts = [];
  let addressControlled = false;
  data.address.forEach((part, index) => {
    const stripped = stripAddressComments(part);
    for (const comment of stripped.comments) {
      addressComments.push(comment);
    }
    if (stripped.address) {
      if (!addressParts.length) {
        addressControlled = data.addressControl[index];
      }
      addressParts.push(stripped.address);
    }
  });
  data.address = addressParts;
  if (!data.address.length && data.text.length && !textFromComment) {
    const candidates = data.text.map((part) => collapseAtSpacing(part));
    for (i = 0; i < data.text.length; i++) {
      const local = data.quotedLocalAt[i];
      const quotedLocal = data.textWasQuoted[i] && local >= 0 && QUOTED_LOCAL_DOMAIN.test(data.text[i].slice(local)) ? quoteLocalPart(data.text[i]) : "";
      if (quotedLocal || !data.textWasQuoted[i] && isAddrSpec(candidates[i])) {
        data.address = [quotedLocal || candidates[i]];
        addressControlled = data.textControl[i];
        data.text.splice(i, 1);
        data.textWasQuoted.splice(i, 1);
        data.quotedLocalAt.splice(i, 1);
        data.textControl.splice(i, 1);
        break;
      }
    }
    if (!data.address.length) {
      for (i = 0; i < data.text.length; i++) {
        if (!data.textWasQuoted[i]) {
          const part = candidates[i];
          const start = looseAddressStart(part);
          if (start >= 0) {
            LOOSE_TEXT_ADDR.lastIndex = start;
            const match2 = LOOSE_TEXT_ADDR.exec(part);
            if (match2) {
              data.address = [match2[0].trim()];
              addressControlled = data.textControl[i];
              data.text[i] = (part.slice(0, start) + " " + part.slice(start + match2[0].length)).trim();
              break;
            }
          }
          data.text[i] = data.text[i].trim();
        }
      }
    }
  }
  if (!data.text.length && data.comment.length) {
    data.text = data.comment;
    data.comment = [];
  }
  if (data.address.length > 1) {
    data.text = data.text.concat(data.address.splice(1));
  }
  const addressFromQuotedText = !data.address.length && data.textWasQuoted.some((wasQuoted) => wasQuoted);
  let text2 = data.text.join(" ");
  let addressValue = data.address.join(" ");
  if (!addressValue && isEncodedWordsOnly(text2.trim())) {
    return { address: "", name: decodeWords(text2) };
  }
  if (addressFromQuotedText && text2.indexOf("@") >= 0) {
    addressValue = quoteLocalPart(joinAtSpacing(text2, domainAt(text2)));
    addressControlled = data.textControl.some(Boolean);
    text2 = "";
  }
  ({ address: addressValue, text: text2 } = recoverAddrSpec(addressValue, text2));
  if (!text2 && addressComments.length) {
    text2 = addressComments.join(" ");
    textFromComment = true;
  }
  let mailbox2 = addressValue || (textFromComment ? "" : text2) || "";
  let rawName = text2 || addressValue || "";
  if (mailbox2 && (addressControlled || !addressValue && data.textControl.some(Boolean))) {
    if (rawName === mailbox2) {
      rawName = "";
    }
    mailbox2 = "";
  }
  const address = {
    address: mailbox2,
    name: decodeWords(rawName)
  };
  if (address.address === rawName || address.address === address.name) {
    if (address.address.match(/@/)) {
      address.name = "";
    } else {
      address.address = "";
    }
  }
  return address;
}
__name(_handleAddress, "_handleAddress");
var Tokenizer = class {
  static {
    __name(this, "Tokenizer");
  }
  /**
   * @param str Address field string
   */
  constructor(str3) {
    this.str = (str3 || "").toString();
    this.operatorCurrent = "";
    this.operatorExpecting = "";
    this.node = -1;
    this.escaped = false;
    this.inDomainLiteral = false;
    this.afterAt = false;
    this.inGroup = false;
    this.innerQuoted = false;
    this.innerComment = 0;
    this.innerLiteral = false;
    this.innerEscaped = false;
    this.list = new TokenList(this.str);
    this.operators = {
      '"': '"',
      "(": ")",
      "<": ">",
      ",": "",
      // A group is read in the same pass as the rest of the list, so its ':' only marks
      // where the name ends and its members are tokenized like any other address
      ":": "",
      // Semicolons are not a legal delimiter per the RFC2822 grammar other
      // than for terminating a group, but they are also not valid for any
      // other use in this context.  Given that some mail clients have
      // historically allowed the semicolon as a delimiter equivalent to the
      // comma in their UI, it makes sense to treat them the same as a comma
      // when used outside of a group.
      ";": ""
    };
  }
  /**
   * Tokenizes the original input string
   *
   * @return An array of operator|text tokens
   */
  tokenize() {
    const str3 = this.str;
    const len = str3.length;
    for (let i = 0; i < len; i++) {
      this.checkChar(str3.charAt(i), i);
    }
    this.closeText(len);
    const list = this.list;
    const slots = list.slots;
    let kept = 0;
    for (let i = 0, count = list.length; i < count; i++) {
      const kind = slots[i * 3];
      let start = slots[i * 3 + 1];
      let end = slots[i * 3 + 2];
      if (kind & TOKEN_DIRTY) {
        const value = this.cleanValue(start, end, kind).trim();
        if (!value) {
          continue;
        }
        list.cleaned.set(kept, value);
      } else if (!(kind & TOKEN_OPERATOR)) {
        while (start < end && isSpaceCode(str3.charCodeAt(start))) {
          start++;
        }
        while (end > start && isSpaceCode(str3.charCodeAt(end - 1))) {
          end--;
        }
        if (start === end) {
          continue;
        }
      }
      slots[kept * 3] = kind;
      slots[kept * 3 + 1] = start;
      slots[kept * 3 + 2] = end;
      kept++;
    }
    list.length = kept;
    return list;
  }
  /**
   * Ends the text run being collected, if there is one
   *
   * @param end Offset just past its last character
   */
  closeText(end) {
    if (this.node >= 0) {
      this.list.slots[this.node * 3 + 2] = end;
      this.node = -1;
    }
  }
  /**
   * Rebuilds the value of a text run that is no plain slice of the field, applying the
   * rules checkChar collects characters by: an escaping backslash is dropped, a line break
   * reads as a space and any other control character is left out
   *
   * @param start Offset of the first character of the run
   * @param end Offset just past its last character
   * @param kind Kind and flags of the run
   * @return Value of the run
   */
  cleanValue(start, end, kind) {
    const str3 = this.str;
    const escapes = (kind & TOKEN_ESCAPES) !== 0;
    let escaped = (kind & TOKEN_STARTS_ESCAPED) !== 0;
    let value = "";
    for (let i = start; i < end; i++) {
      const chr = str3.charAt(i);
      if (escapes && !escaped && chr === "\\") {
        escaped = true;
        continue;
      }
      escaped = false;
      if (chr === "\n") {
        value += " ";
      } else if (chr.charCodeAt(0) >= 33 || chr === " " || chr === "	") {
        value += chr;
      }
    }
    return value;
  }
  /**
   * Checks if a character is an operator or text and acts accordingly
   *
   * @param chr Character from the address field
   * @param i Offset of the character in the field
   */
  checkChar(chr, i) {
    if (!this.escaped && !this.operatorExpecting) {
      if (!this.inDomainLiteral && chr === "[" && this.afterAt) {
        this.inDomainLiteral = true;
      } else if (this.inDomainLiteral && (chr === "]" || chr === "," || chr === ";")) {
        this.inDomainLiteral = false;
      }
    }
    let nested = false;
    if (this.operatorExpecting === ">") {
      nested = this.trackInner(chr);
      if (!nested && chr === ";" && this.inGroup) {
        this.closeText(i);
        this.operatorExpecting = "";
        this.resetInner();
      }
    } else if (this.operatorExpecting === ")" && !this.escaped) {
      if (chr === "(") {
        this.innerComment++;
      } else if (chr === ")" && this.innerComment) {
        this.innerComment--;
        nested = true;
      }
    }
    if (this.escaped) {
    } else if (chr === this.operatorExpecting && !nested) {
      const nextChr = this.str.charAt(i + 1);
      this.closeText(i);
      this.list.push(nextChr && ![" ", "	", "\r", "\n", ",", ";"].includes(nextChr) ? TOKEN_OPERATOR | TOKEN_NO_BREAK : TOKEN_OPERATOR, i, i + 1);
      if (chr !== ")") {
        this.afterAt = false;
      }
      this.operatorExpecting = "";
      this.escaped = false;
      this.resetInner();
      return;
    } else if (!this.operatorExpecting && !(this.inDomainLiteral && chr === ":") && chr in this.operators) {
      this.closeText(i);
      this.list.push(TOKEN_OPERATOR, i, i + 1);
      if (chr === ":") {
        this.inGroup = true;
      } else if (chr === ";") {
        this.inGroup = false;
      }
      if (chr !== "(") {
        this.afterAt = false;
      }
      this.operatorExpecting = this.operators[chr];
      this.escaped = false;
      this.resetInner();
      return;
    } else if ((this.operatorExpecting === '"' || this.operatorExpecting === ")") && chr === "\\") {
      this.escaped = true;
      if (this.node >= 0) {
        this.list.slots[this.node * 3] |= TOKEN_DIRTY;
      }
      return;
    }
    if (this.node < 0) {
      this.node = this.list.push((this.operatorExpecting === '"' || this.operatorExpecting === ")" ? TOKEN_ESCAPES : 0) | (this.escaped ? TOKEN_STARTS_ESCAPED : 0), i, i);
    }
    if (chr === "\n") {
      chr = " ";
      this.list.slots[this.node * 3] |= TOKEN_DIRTY;
    }
    if (chr.charCodeAt(0) >= 33 || chr === " " || chr === "	") {
      if (!this.operatorExpecting && chr !== " " && chr !== "	") {
        this.afterAt = chr === "@";
      }
    } else {
      this.list.slots[this.node * 3] |= chr === "\r" ? TOKEN_DIRTY : TOKEN_DIRTY | TOKEN_CONTROL;
    }
    this.escaped = false;
  }
  /**
   * Tracks the quoted strings, comments and domain literals inside an angle-addr, which its
   * closer must not be read from. A backslash escapes the next character inside a quoted
   * string and a comment. A domain literal opens right after an "@" and ends at the "]".
   * dtext holds the list separators as well, and inside the brackets they never split the
   * list anyway.
   *
   * @param chr Character from the address field
   * @return true while the character sits inside one of them, the one that closes it included
   */
  trackInner(chr) {
    if (this.innerEscaped) {
      this.innerEscaped = false;
      return true;
    }
    if (this.innerQuoted) {
      if (chr === "\\") {
        this.innerEscaped = true;
      } else if (chr === '"') {
        this.innerQuoted = false;
      }
      return true;
    }
    if (this.innerComment) {
      if (chr === "\\") {
        this.innerEscaped = true;
      } else if (chr === "(") {
        this.innerComment++;
      } else if (chr === ")") {
        this.innerComment--;
      }
      return true;
    }
    if (this.innerLiteral) {
      if (chr === "]") {
        this.innerLiteral = false;
      }
      return true;
    }
    if (chr === '"') {
      this.innerQuoted = true;
      return true;
    }
    if (chr === "(") {
      this.innerComment = 1;
      return true;
    }
    if (chr === "[" && this.afterAt) {
      this.innerLiteral = true;
      return true;
    }
    if (!isSpaceCode(chr.charCodeAt(0))) {
      this.afterAt = chr === "@";
    }
    return false;
  }
  /**
   * Forgets the nesting collected for the operator that just opened or ended
   */
  resetInner() {
    this.innerQuoted = false;
    this.innerComment = 0;
    this.innerLiteral = false;
    this.innerEscaped = false;
  }
};
function mergeNameFragments(list) {
  const merged = [];
  for (let i = list.length - 1; i >= 0; i--) {
    const current = list[i];
    const next = merged.length ? merged[merged.length - 1] : null;
    if (next && current.address === "" && current.name && !current.group && next.address && next.name) {
      next.name = current.name + ", " + next.name;
    } else {
      merged.push(current);
    }
  }
  return merged.reverse();
}
__name(mergeNameFragments, "mergeNameFragments");
function parseAddressList(str3) {
  const tokens = new Tokenizer(str3).tokenize();
  const parsedAddresses = [];
  let group = null;
  let members = [];
  let from = 0;
  for (let i = 0, len = tokens.length; i <= len; i++) {
    const operator = i < len ? tokens.operatorAt(i) : "";
    if (i < len && operator !== "," && operator !== ";" && operator !== ":") {
      continue;
    }
    if (operator === ":") {
      if (!group) {
        group = { name: groupName(tokens, from, i), group: [] };
        members = [];
      }
      from = i + 1;
      continue;
    }
    if (i > from) {
      (group ? members : parsedAddresses).push(_handleAddress(tokens, from, i));
    }
    from = i + 1;
    if (group && (operator === ";" || i === len)) {
      group.group = mergeNameFragments(members);
      parsedAddresses.push(group);
      group = null;
    }
  }
  return mergeNameFragments(parsedAddresses);
}
__name(parseAddressList, "parseAddressList");
function addressParser(str3, options2) {
  const parsedAddresses = parseAddressList(str3);
  if (options2 && options2.flatten) {
    let addresses = [];
    let walkAddressList = /* @__PURE__ */ __name((list) => {
      list.forEach((address) => {
        if (address.group) {
          return walkAddressList(address.group);
        } else {
          addresses.push(address);
        }
      });
    }, "walkAddressList");
    walkAddressList(parsedAddresses);
    return addresses;
  }
  return parsedAddresses;
}
__name(addressParser, "addressParser");
var address_parser_default = addressParser;

// node_modules/postal-mime/dist/esm/base64-encoder.js
function base64ArrayBuffer(arrayBuffer) {
  let base64 = "";
  const encodings = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const bytes = new Uint8Array(arrayBuffer);
  const byteLength = bytes.byteLength;
  const byteRemainder = byteLength % 3;
  const mainLength = byteLength - byteRemainder;
  let a3, b2, c2, d;
  let chunk;
  for (let i = 0; i < mainLength; i = i + 3) {
    chunk = bytes[i] << 16 | bytes[i + 1] << 8 | bytes[i + 2];
    a3 = (chunk & 16515072) >> 18;
    b2 = (chunk & 258048) >> 12;
    c2 = (chunk & 4032) >> 6;
    d = chunk & 63;
    base64 += encodings[a3] + encodings[b2] + encodings[c2] + encodings[d];
  }
  if (byteRemainder === 1) {
    chunk = bytes[mainLength];
    a3 = (chunk & 252) >> 2;
    b2 = (chunk & 3) << 4;
    base64 += encodings[a3] + encodings[b2] + "==";
  } else if (byteRemainder === 2) {
    chunk = bytes[mainLength] << 8 | bytes[mainLength + 1];
    a3 = (chunk & 64512) >> 10;
    b2 = (chunk & 1008) >> 4;
    c2 = (chunk & 15) << 2;
    base64 += encodings[a3] + encodings[b2] + encodings[c2] + "=";
  }
  return base64;
}
__name(base64ArrayBuffer, "base64ArrayBuffer");

// node_modules/postal-mime/dist/esm/otp-token.js
var MAX_FIELD_LENGTH = 8192;
var NUMBER = /-?(?:\d{1,12}\.\d{1,3}|\d{1,15})/y;
var STRING = /"((?:[\x20\x21\x23-\x5b\x5d-\x7e]|\\["\\])*)"/y;
var TOKEN = /[A-Za-z*][!#$%&'*+\-.^_`|~0-9A-Za-z:/]*/y;
var BYTE_SEQUENCE = /:[A-Za-z0-9+/=]*:/y;
var BOOLEAN = /\?[01]/y;
var DATE = /@-?\d{1,15}/y;
var DISPLAY_STRING = /%"((?:[\x20\x21\x23\x24\x26-\x7e]|%[0-9a-f]{2})*)"/y;
var KEY = /[a-z*][a-z0-9_\-.*]*/y;
var SPACES = / */y;
function match(cursor, re) {
  re.lastIndex = cursor.pos;
  const result = re.exec(cursor.input);
  if (result) {
    cursor.pos = re.lastIndex;
  }
  return result;
}
__name(match, "match");
function parseString(cursor) {
  const result = match(cursor, STRING);
  return result && result[1].replace(/\\(["\\])/g, "$1");
}
__name(parseString, "parseString");
function isDisplayString(cursor) {
  const result = match(cursor, DISPLAY_STRING);
  if (!result) {
    return false;
  }
  try {
    decodeURIComponent(result[1]);
    return true;
  } catch {
    return false;
  }
}
__name(isDisplayString, "isDisplayString");
function parseBareItem(cursor) {
  const c2 = cursor.input.charAt(cursor.pos);
  switch (c2) {
    case '"':
      return parseString(cursor) ?? false;
    case ":":
      return !!match(cursor, BYTE_SEQUENCE);
    case "?":
      return !!match(cursor, BOOLEAN);
    case "@":
      return !!match(cursor, DATE);
    case "%":
      return isDisplayString(cursor);
  }
  return !!match(cursor, c2 === "-" || c2 >= "0" && c2 <= "9" ? NUMBER : TOKEN);
}
__name(parseBareItem, "parseBareItem");
function parseStringItem(value) {
  const cursor = { input: value, pos: 0 };
  match(cursor, SPACES);
  const item = parseString(cursor);
  if (item === null) {
    return null;
  }
  const params = /* @__PURE__ */ new Map();
  while (cursor.input[cursor.pos] === ";") {
    cursor.pos++;
    match(cursor, SPACES);
    const key = match(cursor, KEY);
    if (!key) {
      return null;
    }
    let paramValue = true;
    if (cursor.input[cursor.pos] === "=") {
      cursor.pos++;
      paramValue = parseBareItem(cursor);
      if (paramValue === false) {
        return null;
      }
    }
    params.set(key[0], paramValue);
  }
  match(cursor, SPACES);
  return cursor.pos === cursor.input.length ? { value: item, params } : null;
}
__name(parseStringItem, "parseStringItem");
function isOtpOrigin(origin) {
  let url;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  if (url.origin !== origin || !/^([a-z0-9_-]+\.)*[a-z0-9_-]+$|^\[[0-9a-f:.]+\]$/.test(url.hostname)) {
    return false;
  }
  const isLoopback = /^(localhost|.+\.localhost|127(\.\d+){3}|\[::1\])$/.test(url.hostname);
  return url.protocol === "https:" || url.protocol === "http:" && isLoopback;
}
__name(isOtpOrigin, "isOtpOrigin");
function getOtp(headers2) {
  let otpHeader;
  for (const header2 of headers2) {
    if (header2.key === "otp-token") {
      if (otpHeader) {
        return void 0;
      }
      otpHeader = header2;
    }
  }
  if (!otpHeader || otpHeader.value.length > MAX_FIELD_LENGTH) {
    return void 0;
  }
  const parsed = parseStringItem(otpHeader.value);
  const origin = parsed?.params.get("origin");
  if (!parsed?.value || typeof origin !== "string" || !isOtpOrigin(origin)) {
    return void 0;
  }
  return { code: parsed.value, origin };
}
__name(getOtp, "getOtp");

// node_modules/postal-mime/dist/esm/postal-mime.js
function isReadableStream(value) {
  return !!value && typeof value.getReader === "function";
}
__name(isReadableStream, "isReadableStream");
function isBlob(value) {
  return value instanceof Blob || Object.prototype.toString.call(value) === "[object Blob]";
}
__name(isBlob, "isBlob");
function isArrayBuffer(value) {
  const tag2 = Object.prototype.toString.call(value);
  return tag2 === "[object ArrayBuffer]" || tag2 === "[object SharedArrayBuffer]";
}
__name(isArrayBuffer, "isArrayBuffer");
var ATTACHMENT_ENCODINGS = /* @__PURE__ */ new Set(["arraybuffer", "base64", "utf8"]);
function parseAttachmentEncoding(value) {
  const encoding = String(value || "").replace(/[-_\s]/g, "").toLowerCase() || "arraybuffer";
  if (!ATTACHMENT_ENCODINGS.has(encoding)) {
    throw createError("EINVALIDOPTION", `Unknown attachment encoding ${encoding}`);
  }
  return encoding;
}
__name(parseAttachmentEncoding, "parseAttachmentEncoding");
function renderEntry(textEntry, textType, convert) {
  if (textEntry.type === "subMessage") {
    return textType === "html" ? formatHtmlHeader(textEntry.value) : formatTextHeader(textEntry.value);
  }
  if (!convert) {
    return textEntry.value;
  }
  return textType === "html" ? textToHtml(textEntry.value) : htmlToText(textEntry.value);
}
__name(renderEntry, "renderEntry");
var LINE_FEED = new Uint8Array([10]);
var MAX_NESTING_DEPTH = 256;
var MAX_HEADERS_SIZE = 2 * 1024 * 1024;
var MAX_PART_COUNT = 1e4;
var MAX_RFC822_NESTING_DEPTH = 10;
var MAX_FORWARDED_ADDRESSES = 1e4;
function countAddresses(addresses) {
  if (!addresses) {
    return 0;
  }
  let count = 0;
  for (const address of Array.isArray(addresses) ? addresses : [addresses]) {
    count += 1 + (address.group ? address.group.length : 0);
  }
  return count;
}
__name(countAddresses, "countAddresses");
function parseLimitOption(value, defaultValue, name, min = 0) {
  if (value === void 0 || value === null) {
    return defaultValue;
  }
  if (typeof value !== "number" || !Number.isInteger(value) || value < min) {
    throw createError("EINVALIDOPTION", `${name} must be a ${min ? "positive" : "non-negative"} integer`);
  }
  return value;
}
__name(parseLimitOption, "parseLimitOption");
function parseLimits(options2) {
  return {
    maxNestingDepth: parseLimitOption(options2.maxNestingDepth, MAX_NESTING_DEPTH, "maxNestingDepth"),
    maxHeadersSize: parseLimitOption(options2.maxHeadersSize, MAX_HEADERS_SIZE, "maxHeadersSize"),
    // The root part is always counted, so a limit of zero can parse nothing, not even
    // an empty message, and it threw EMAXPARTCOUNT from the constructor, where only
    // EINVALIDOPTION is thrown
    maxPartCount: parseLimitOption(options2.maxPartCount, MAX_PART_COUNT, "maxPartCount", 1),
    // A limit of 0 disables inline parsing entirely, so every message/rfc822 part
    // becomes an attachment.
    maxRfc822NestingDepth: parseLimitOption(options2.maxRfc822NestingDepth, MAX_RFC822_NESTING_DEPTH, "maxRfc822NestingDepth"),
    maxForwardedAddresses: parseLimitOption(options2.maxForwardedAddresses, MAX_FORWARDED_ADDRESSES, "maxForwardedAddresses")
  };
}
__name(parseLimits, "parseLimits");
var PostalMime = class _PostalMime {
  static {
    __name(this, "PostalMime");
  }
  /**
   * Parses a raw email message
   *
   * @param buf Raw email message
   * @param options Parser options
   * @returns The parsed email
   */
  // async so that an invalid option rejects the returned promise instead of throwing
  // synchronously, which would escape a `.catch()` chain
  static async parse(buf, options2) {
    const parser = new _PostalMime(options2);
    return parser.parse(buf);
  }
  constructor(options2, parent) {
    this.options = options2 || {};
    this.rfc822NestingDepth = parent ? parent.rfc822NestingDepth + 1 : 0;
    this.limits = parent ? parent.limits : parseLimits(this.options);
    this.counters = parent ? parent.counters : { headerSize: 0, partCount: 0, forwardedAddresses: 0 };
    this.root = this.currentNode = new MimeNode({ postalMime: this });
    this.boundaries = new BoundaryStack();
    this.textContent = {};
    this.textMap = /* @__PURE__ */ new Map();
    this.textTypes = /* @__PURE__ */ new Set();
    this.attachments = [];
    this.forceRfc822Attachments = false;
    this.attachmentEncoding = parseAttachmentEncoding(this.options.attachmentEncoding);
    this.started = false;
  }
  /** @internal */
  async finalize() {
    await this.root.finalize();
  }
  /** @internal */
  async processLine(line, lineBreak, isFinal) {
    const match2 = this.boundaries.match(line);
    if (match2) {
      if (match2.isTerminator) {
        await match2.node.finalize(true);
        this.currentNode = match2.node.parentNode || this.root;
      } else {
        await match2.node.finalizeChildNodes(true);
        this.currentNode = new MimeNode({
          postalMime: this,
          parentNode: match2.node,
          parentMultipartType: match2.node.contentType.multipart
        });
      }
      if (isFinal) {
        return this.finalize();
      }
      return;
    }
    if (this.currentNode.feed(line, lineBreak)) {
      return this.processLine(line, lineBreak, isFinal);
    }
    if (isFinal) {
      return this.finalize();
    }
  }
  // Reads the next line without its line break. The break itself, the exact bytes between
  // the line and the next one, is returned alongside, because the body decoders write it
  // back out: a part has to keep the line endings it was sent with, see PassThroughDecoder.
  /** @internal */
  readLine() {
    let startPos = this.readPos;
    let endPos = this.readPos;
    while (this.readPos < this.av.length) {
      const c2 = this.av[this.readPos++];
      if (c2 !== 13 && c2 !== 10) {
        endPos = this.readPos;
      }
      if (c2 === 10) {
        return {
          bytes: new Uint8Array(this.buf, startPos, endPos - startPos),
          lineBreak: this.av.subarray(endPos, this.readPos),
          done: this.readPos >= this.av.length
        };
      }
    }
    return {
      bytes: new Uint8Array(this.buf, startPos, endPos - startPos),
      lineBreak: LINE_FEED,
      done: this.readPos >= this.av.length
    };
  }
  // Records a text part or a nested message under the node that selects it
  /** @internal */
  addTextEntry(selector, textType, item) {
    let textEntry = this.textMap.get(selector);
    if (!textEntry) {
      textEntry = {};
      this.textMap.set(selector, textEntry);
    }
    const entries = textEntry[textType] || [];
    textEntry[textType] = entries;
    entries.push(item);
    this.textTypes.add(textType);
  }
  // Sorts every leaf of the tree into text content, nested messages and attachments.
  // `alternative` is the closest enclosing multipart/alternative, if any: its text parts
  // are collected under the alternative itself, so that the body is assembled from one
  // representation of it rather than from every one. `related` tells whether the part
  // sits inside a multipart/related, where a Content-ID makes it an inline resource
  /** @internal */
  async collectNode(node, alternative, related) {
    if (!node.contentType.multipart) {
      const inlineRfc822 = this.isInlineMessageRfc822(node);
      const rfc822DepthExceeded = inlineRfc822 && this.rfc822NestingDepth >= this.limits.maxRfc822NestingDepth;
      if (inlineRfc822 && !rfc822DepthExceeded) {
        await this.collectSubMessage(node);
      } else if (this.isInlineTextNode(node)) {
        const textType = node.contentType.parsed.value === "text/html" ? "html" : "plain";
        this.addTextEntry(alternative || node, textType, { type: "text", value: node.getTextContent() });
      } else if (node.content) {
        this.collectAttachment(node, node.content, related, rfc822DepthExceeded);
      }
    } else if (node.contentType.multipart === "alternative") {
      alternative = node;
    } else if (node.contentType.multipart === "related") {
      related = true;
    }
    for (let childNode of node.childNodes) {
      await this.collectNode(childNode, alternative, related);
    }
  }
  // Parses an inline message/rfc822 part with a nested parser and takes over its text
  // parts and attachments
  /** @internal */
  async collectSubMessage(node) {
    const subParser = new _PostalMime({
      // Options that decide how a part is classified stay with the parser that
      // was configured, the limits and their counters come from this parser.
      // Attachments are encoded by the parent parser, so raw buffers are kept here.
      attachmentEncoding: "arraybuffer"
    }, this);
    const subMessage = await subParser.parse(node.content || new ArrayBuffer(0));
    this.counters.forwardedAddresses += countAddresses(subMessage.from) + countAddresses(subMessage.to) + countAddresses(subMessage.cc) + countAddresses(subMessage.bcc);
    if (this.counters.forwardedAddresses > this.limits.maxForwardedAddresses) {
      throw createError("EMAXFORWARDEDADDRESSES", `Maximum forwarded address count of ${this.limits.maxForwardedAddresses} addresses exceeded`);
    }
    const hasPlain = subParser.textTypes.has("plain");
    const hasHtml = subParser.textTypes.has("html");
    if (hasPlain || !hasHtml) {
      this.addTextEntry(node, "plain", { type: "subMessage", value: subMessage });
    }
    if (hasHtml) {
      this.addTextEntry(node, "html", { type: "subMessage", value: subMessage });
    }
    subParser.textMap.forEach((subTextEntry, subTextNode) => {
      this.textMap.set(subTextNode, subTextEntry);
    });
    for (let attachment of subMessage.attachments) {
      this.attachments.push(attachment);
    }
  }
  /** @internal */
  collectAttachment(node, content, related, rfc822DepthExceeded) {
    const filename = node.contentDisposition.parsed.params.filename || node.contentType.parsed.params.name || null;
    const attachment = {
      // An RFC 2231 filename is percent decoded without folding, since the same decoder
      // produces the boundary, so the fold happens here, see foldLineBreaks
      filename: filename ? decodeWords(foldLineBreaks(filename)) : null,
      mimeType: node.contentType.parsed.value,
      disposition: node.contentDisposition.parsed.value || null
    };
    if (related && node.contentId && !rfc822DepthExceeded) {
      attachment.related = true;
    }
    if (rfc822DepthExceeded) {
      attachment.rfc822DepthExceeded = true;
    }
    if (node.contentDescription) {
      attachment.description = decodeWords(node.contentDescription);
    }
    if (node.contentId) {
      attachment.contentId = node.contentId;
    }
    switch (node.contentType.parsed.value) {
      // Special handling for calendar events
      case "text/calendar":
      case "application/ics": {
        if (node.contentType.parsed.params.method) {
          attachment.method = node.contentType.parsed.params.method.toString().toUpperCase().trim();
        }
        const decodedText = node.getTextContent();
        let end = decodedText.length;
        while (end > 0 && decodedText.charCodeAt(end - 1) === 10) {
          end--;
        }
        attachment.content = textEncoder.encode(decodedText.slice(0, end) + "\n");
        break;
      }
      // Regular attachments
      default:
        attachment.content = content;
    }
    this.attachments.push(attachment);
  }
  // Joins the collected text parts into the plain and html bodies
  /** @internal */
  renderTextContent() {
    const textContent = {};
    this.textMap.forEach((mapEntry) => {
      this.textTypes.forEach((textType) => {
        const output = textContent[textType] || [];
        textContent[textType] = output;
        const ownEntries = mapEntry[textType];
        const entries = ownEntries || mapEntry[textType === "html" ? "plain" : "html"] || [];
        for (const textEntry of entries) {
          output.push(renderEntry(textEntry, textType, !ownEntries));
        }
      });
    });
    Object.keys(textContent).forEach((textType) => {
      this.textContent[textType] = textContent[textType].join("\n");
    });
  }
  /** @internal */
  isInlineTextNode(node) {
    if (node.contentDisposition.parsed.value === "attachment") {
      return false;
    }
    switch (node.contentType.parsed.value) {
      case "text/html":
      case "text/plain":
        return true;
      case "text/calendar":
      case "text/csv":
      default:
        return false;
    }
  }
  /** @internal */
  isInlineMessageRfc822(node) {
    if (this.forceRfc822Attachments || node.contentType.parsed.value !== "message/rfc822") {
      return false;
    }
    const encoding = node.contentTransferEncoding.encoding;
    if (encoding === "base64" || encoding === "quoted-printable") {
      return false;
    }
    let disposition = node.contentDisposition.parsed.value || (this.options.rfc822Attachments ? "attachment" : "inline");
    return disposition === "inline";
  }
  // A delivery status or feedback report carries the offending message as a part. It is
  // evidence rather than content, so it is not inlined into the body of the report
  /** @internal */
  hasReportParts() {
    let found = false;
    let walk = /* @__PURE__ */ __name((node) => {
      if (!node.contentType.multipart) {
        if (["message/delivery-status", "message/feedback-report"].includes(node.contentType.parsed.value)) {
          found = true;
        }
      }
      for (let childNode of node.childNodes) {
        walk(childNode);
      }
    }, "walk");
    walk(this.root);
    return found;
  }
  /** @internal */
  async resolveStream(stream) {
    let chunkLen = 0;
    let chunks = [];
    const reader = stream.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      if (!ArrayBuffer.isView(value)) {
        const error = createError("EINVALIDINPUT", "Stream chunks must be Uint8Array values");
        reader.cancel(error).catch(() => {
        });
        throw error;
      }
      chunks.push(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
      chunkLen += value.byteLength;
    }
    const result = new Uint8Array(chunkLen);
    let chunkPointer = 0;
    for (let chunk of chunks) {
      result.set(chunk, chunkPointer);
      chunkPointer += chunk.length;
    }
    return result;
  }
  /** @internal */
  async resolveInput(buf) {
    let input2 = buf;
    if (isReadableStream(input2)) {
      input2 = await this.resolveStream(input2);
    }
    input2 = input2 || new ArrayBuffer(0);
    if (typeof input2 === "string") {
      input2 = textEncoder.encode(input2);
    }
    if (isBlob(input2)) {
      input2 = await blobToArrayBuffer(input2);
    }
    if (ArrayBuffer.isView(input2)) {
      return input2.buffer.slice(input2.byteOffset, input2.byteOffset + input2.byteLength);
    }
    if (!isArrayBuffer(input2)) {
      throw createError("EINVALIDINPUT", "Unsupported email input type");
    }
    return input2;
  }
  // Properties are added in the order the output has always had them, so the required
  // ones are filled in below rather than in the literal
  /** @internal */
  buildMessage() {
    const headers2 = this.root.headers;
    const message2 = {
      headers: headers2.map((entry) => ({
        key: entry.key,
        originalKey: entry.originalKey,
        value: entry.value
      }))
    };
    for (const key of ["from", "sender"]) {
      const addressHeader = headers2.find((line) => line.key === key);
      if (addressHeader && addressHeader.value) {
        const addresses = address_parser_default(addressHeader.value);
        if (addresses && addresses.length) {
          message2[key] = addresses[0];
        }
      }
    }
    for (const [key, camelKey] of [
      ["delivered-to", "deliveredTo"],
      ["return-path", "returnPath"]
    ]) {
      const addressHeader = headers2.find((line) => line.key === key);
      if (addressHeader && addressHeader.value) {
        const addresses = address_parser_default(addressHeader.value);
        if (addresses && addresses.length && addresses[0].address) {
          message2[camelKey] = addresses[0].address;
        }
      }
    }
    for (const [key, camelKey] of [
      ["to", "to"],
      ["cc", "cc"],
      ["bcc", "bcc"],
      ["reply-to", "replyTo"]
    ]) {
      const addresses = [];
      for (const entry of headers2) {
        if (entry.key === key && entry.value) {
          for (const address of address_parser_default(entry.value)) {
            addresses.push(address);
          }
        }
      }
      if (addresses.length) {
        message2[camelKey] = addresses;
      }
    }
    for (const [key, camelKey] of [
      ["subject", "subject"],
      ["message-id", "messageId"],
      ["in-reply-to", "inReplyTo"],
      ["references", "references"]
    ]) {
      const header2 = headers2.find((line) => line.key === key);
      if (header2 && header2.value) {
        message2[camelKey] = decodeWords(header2.value);
      }
    }
    let dateHeader = headers2.find((line) => line.key === "date");
    if (dateHeader) {
      let date = new Date(dateHeader.value);
      message2.date = date.toString() === "Invalid Date" ? dateHeader.value : date.toISOString();
    }
    const otp = getOtp(headers2);
    if (otp) {
      message2.otp = otp;
    }
    if (this.textContent.html) {
      message2.html = this.textContent.html;
    }
    if (this.textContent.plain) {
      message2.text = this.textContent.plain;
    }
    message2.attachments = this.attachments;
    message2.headerLines = this.root.rawHeaderLines.slice();
    return message2;
  }
  // Every attachment holds binary content at this point, since nested parsers are
  // created with the arraybuffer encoding. The string check narrows the public content
  // type rather than handling a reachable case
  /** @internal */
  encodeAttachments() {
    switch (this.attachmentEncoding) {
      case "arraybuffer":
        break;
      case "base64":
        for (let attachment of this.attachments) {
          if (attachment.content && typeof attachment.content !== "string") {
            attachment.content = base64ArrayBuffer(attachment.content);
            attachment.encoding = "base64";
          }
        }
        break;
      case "utf8": {
        let attachmentDecoder = new TextDecoder("utf8");
        for (let attachment of this.attachments) {
          if (attachment.content && typeof attachment.content !== "string") {
            attachment.content = attachmentDecoder.decode(attachment.content);
            attachment.encoding = "utf8";
          }
        }
        break;
      }
    }
  }
  /**
   * Parses a raw email message. A parser instance can be used once
   *
   * @param buf Raw email message
   * @returns The parsed email
   */
  async parse(buf) {
    if (this.started) {
      throw createError("EPARSERREUSED", "Can not reuse parser, create a new PostalMime object");
    }
    this.started = true;
    this.buf = await this.resolveInput(buf);
    this.av = new Uint8Array(this.buf);
    this.readPos = 0;
    while (this.readPos < this.av.length) {
      const line = this.readLine();
      await this.processLine(line.bytes, line.lineBreak, line.done);
    }
    this.forceRfc822Attachments = Boolean(this.options.forceRfc822Attachments) || this.hasReportParts();
    await this.collectNode(this.root, false, false);
    if (this.rfc822NestingDepth === 0) {
      this.renderTextContent();
    }
    const message2 = this.buildMessage();
    this.encodeAttachments();
    return message2;
  }
};

// server/payment-log.ts
async function prepareLog(db) {
  await db.prepare("CREATE TABLE IF NOT EXISTS studio_payment_log (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, order_no TEXT NOT NULL, stage TEXT NOT NULL, http INTEGER, issue TEXT, debug_id TEXT)").run();
}
__name(prepareLog, "prepareLog");
async function logPayment(db, order, stage, response) {
  if (!db) return;
  try {
    const detail = response && !response.ok ? await response.clone().json().catch(() => null) : null;
    const safe = /* @__PURE__ */ __name((value) => typeof value === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(value) ? value : null, "safe");
    const issue = safe(detail?.details?.[0]?.issue) || safe(detail?.name);
    await prepareLog(db);
    await db.batch([
      db.prepare("INSERT INTO studio_payment_log(at,order_no,stage,http,issue,debug_id) VALUES(?,?,?,?,?,?)").bind(Date.now(), order, stage, response?.status ?? null, issue, safe(response?.headers.get("paypal-debug-id"))),
      db.prepare("DELETE FROM studio_payment_log WHERE id <= (SELECT MAX(id)-2000 FROM studio_payment_log)")
    ]);
  } catch {
    console.error("Payment diagnostic unavailable");
  }
}
__name(logPayment, "logPayment");
async function paymentLog(db) {
  await prepareLog(db);
  return (await db.prepare("SELECT at,order_no,stage,http,issue,debug_id FROM studio_payment_log ORDER BY id DESC LIMIT 100").all()).results;
}
__name(paymentLog, "paymentLog");

// server/private-pricing/catalog.json
var catalog_default = { generated: "2026-11-24", currency: "USD", note: "Generated from data/price-books/*.xlsx by scripts/build-catalog.py. Do not edit by hand.", businessCards: { laminated: { variants: [{ id: "c300", label: "13pt\nshared sheet", thickness: "300 gsm \xB7 0.32 mm \u2248 13 pt", method: "\u62FC\u7248", surface: "\u8986\u819C\uFF1A\u5149\u819C\u3001\u54D1\u819C\uFF08\u6807\u914D\uFF0C\u540C\u4EF7\uFF09", sizes: "\u6807\u51C6 3.5\xD72 in / \u65B9\u5F62 2.56\xD72.56 in", minimum: 200, quantities: [200, 500, 1e3, 2e3, 5e3], leadTime: "2\u20133\uFF0C\u52A0\u5DE5\u827A 5\u20137", note: "Printed on shared press sheets with other orders, which keeps the price low.", tag: "" }, { id: "c320", label: "15pt\ndigital", thickness: "320 gsm \xB7 0.38 mm \u2248 15 pt", method: "\u6570\u7801", surface: "\u8986\u819C\uFF1A\u5149\u819C\u3001\u54D1\u819C\u3001\u661F\u5149\u819C\u3001\u89E6\u611F\u819C\uFF08\u6807\u914D\uFF0C\u540C\u4EF7\uFF09", sizes: "\u6807\u51C6 3.5\xD72 in / \u65B9\u5F62 2.56\xD72.56 in", minimum: 50, quantities: [50, 100, 200, 500, 1e3, 2e3, 5e3], leadTime: "2\u20133\uFF0C\u52A0\u5DE5\u827A 5\u20137", note: "Digitally printed, so color is more consistent than on 13pt\u2019s shared sheets.\nAll four laminations, hot foil, cold foil and raised UV.", tag: "" }, { id: "c640", label: "32pt\ndigital", thickness: "640 gsm \xB7 0.8 mm \u2248 32 pt", method: "\u6570\u7801", surface: "\u8986\u819C\uFF1A\u5149\u819C\u3001\u54D1\u819C\u3001\u661F\u5149\u819C\u3001\u89E6\u611F\u819C\uFF08\u6807\u914D\uFF0C\u540C\u4EF7\uFF09", sizes: "\u6807\u51C6 3.5\xD72 in / \u65B9\u5F62 2.56\xD72.56 in", minimum: 50, quantities: [50, 100, 200, 500, 1e3, 2e3, 5e3], leadTime: "2\u20133\uFF0C\u52A0\u5DE5\u827A 4\u20135", note: "Digitally printed, so color is more consistent than on 13pt\u2019s shared sheets.\nA thick card with the same options as 15pt.", tag: "" }], base: { c320: { std: { "50": 14, "100": 18, "200": 24, "500": 45, "1000": 80, "2000": 140, "3000": 195, "4000": 240, "5000": 275, "10000": 500 }, sq: { "50": 24, "100": 26, "200": 32, "500": 65, "1000": 120, "2000": 220, "3000": 300, "4000": 360, "5000": 400, "10000": 700 } }, c640: { std: { "50": 30, "100": 34, "200": 40, "500": 85, "1000": 160, "2000": 300, "3000": 420, "4000": 520, "5000": 600, "10000": 1100 }, sq: { "50": 40, "100": 44, "200": 50, "500": 110, "1000": 210, "2000": 400, "3000": 570, "4000": 720, "5000": 850, "10000": 1600 } }, c300: { std: { "200": 13, "500": 20, "1000": 30, "2000": 58, "3000": 84, "4000": 108, "5000": 130, "10000": 250 }, sq: { "200": 20, "500": 35, "1000": 60, "2000": 110, "3000": 150, "4000": 160, "5000": 175, "10000": 300 } } }, availability: { hotFoil: { c300: { state: "yes", oneSide: false }, c320: { state: "yes", oneSide: false }, c640: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762 \xD72" }, coldFoil: { c300: { state: "no", oneSide: false }, c320: { state: "yes", oneSide: false }, c640: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762 \xD72" }, raisedUV: { c300: { state: "no", oneSide: false }, c320: { state: "yes", oneSide: false }, c640: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762 \xD72" }, flatUV: { c300: { state: "yes", oneSide: false }, c320: { state: "no", oneSide: false }, c640: { state: "no", oneSide: false }, _note: "", _bothSides: "\u5355\u53CC\u9762\u540C\u4EF7" }, dieCut: { c300: { state: "yes", oneSide: false }, c320: { state: "yes", oneSide: false }, c640: { state: "yes", oneSide: false }, _note: "", _bothSides: "" }, paintedEdges: { c300: { state: "no", oneSide: false }, c320: { state: "no", oneSide: false }, c640: { state: "yes", oneSide: false }, _note: "", _bothSides: "" }, rounded: { c300: { state: "yes", oneSide: false }, c320: { state: "yes", oneSide: false }, c640: { state: "yes", oneSide: false }, _note: "", _bothSides: "" } }, finishPrices: [{ finish: "hotFoil", variants: ["c300"], size: "any", unit: "\u6BCF\u9762", totals: { "200": 20, "500": 45, "1000": 80, "2000": 160, "3000": 210, "4000": 280, "5000": 300, "10000": 600 } }, { finish: "hotFoil", variants: ["c320", "c640"], size: "any", unit: "\u6BCF\u9762", totals: { "50": 20, "100": 20, "200": 20, "500": 45, "1000": 80, "2000": 160, "3000": 210, "4000": 280, "5000": 300, "10000": 600 } }, { finish: "coldFoil", variants: ["c320", "c640"], size: "any", unit: "\u6BCF\u9762", totals: { "50": 20, "100": 20, "200": 20, "500": 45, "1000": 80, "2000": 160, "3000": 210, "4000": 280, "5000": 300, "10000": 600 } }, { finish: "raisedUV", variants: ["c320", "c640"], size: "any", unit: "\u6BCF\u9762", totals: { "50": 20, "100": 20, "200": 20, "500": 45, "1000": 80, "2000": 160, "3000": 210, "4000": 280, "5000": 300, "10000": 600 } }, { finish: "flatUV", variants: ["c300"], size: "std", unit: "\u6BCF\u9762", totals: { "200": 15, "500": 35, "1000": 70, "2000": 102, "3000": 126, "4000": 152, "5000": 170, "10000": 250 } }, { finish: "flatUV", variants: ["c300"], size: "sq", unit: "\u6BCF\u9762", totals: { "200": 16, "500": 40, "1000": 70, "2000": 130, "3000": 180, "4000": 260, "5000": 325, "10000": 650 } }, { finish: "rounded", variants: ["c300"], size: "any", unit: "\u6BCF\u5F20", totals: { "200": 7, "500": 15, "1000": 28, "2000": 52, "3000": 66, "4000": 84, "5000": 100, "10000": 180 } }, { finish: "rounded", variants: ["c320", "c640"], size: "any", unit: "\u6BCF\u5F20", totals: { "50": 7, "100": 7, "200": 7, "500": 15, "1000": 28, "2000": 52, "3000": 66, "4000": 84, "5000": 100, "10000": 180 } }, { finish: "flatUV", variants: ["c320", "c640"], size: "any", unit: "\u6BCF\u9762", totals: { "200": 15, "500": 35, "1000": 70, "2000": 102, "3000": 126, "4000": 152, "5000": 170, "10000": 250 }, derived: true }, { finish: "paintedEdges", variants: ["c640"], size: "any", unit: "\u6BCF\u5F20", totals: { "50": 50, "100": 50, "200": 50, "500": 100, "1000": 180, "2000": 350, "3000": 510, "4000": 660, "5000": 800, "10000": 1600 }, derived: true }] }, fine: { variants: [{ id: "a300", label: "13pt\nshared sheet", thickness: "300 gsm  0.32 mm \u2248 13 pt", method: "\u62FC\u7248", surface: "\u7EB8\uFF1ASmooth White\u3001Eggshell\u3001Linen\u3001Pearl White\u3001Yarou\u3001Bamboo Fiber", sizes: "\u6807\u51C6 3.5\xD72 in / \u65B9\u5F62 2.56\xD72.56 in", minimum: 200, quantities: [200, 500, 1e3, 2e3, 5e3], leadTime: "2\u20133\uFF0C\u52A0\u5DE5\u827A 4\u20135", note: "Printed on shared press sheets with other orders, which keeps the price low.", tag: "" }, { id: "a350", label: "16pt\ndigital", thickness: "350 gsm \xB7 0.4 mm \u2248 16 pt", method: "\u6570\u7801", surface: "\u7EB8\uFF1AIce White Smooth\u3001Linen\u3001Eggshell\u3001Pinhole\u3001Weimei White\u3001True Color\u3001Kraft\u3001Absorbent", sizes: "\u6807\u51C6 3.5\xD72 in / \u65B9\u5F62 2.56\xD72.56 in", minimum: 50, quantities: [50, 100, 200, 500, 1e3, 2e3, 5e3], leadTime: "2\u20133\uFF0C\u52A0\u5DE5\u827A 4\u20135", note: "Digitally printed, so color is more consistent than on 13pt\u2019s shared sheets.\nEight papers, including our best-selling Ice White Smooth.", tag: "" }, { id: "a700", label: "32pt\ndigital", thickness: "700 gsm \xB7 0.8 mm \u2248 32 pt", method: "\u6570\u7801", surface: "\u7EB8\uFF1AIce White Smooth\u3001Linen\u3001Pinhole\u3001Weimei White", sizes: "\u6807\u51C6 3.5\xD72 in / \u65B9\u5F62 2.56\xD72.56 in", minimum: 50, quantities: [50, 100, 200, 500, 1e3, 2e3, 5e3], leadTime: "3\u20134\uFF0C\u52A0\u5DE5\u827A 4\u20135", note: "Digitally printed, so color is more consistent than on 13pt\u2019s shared sheets.\nTwo 16pt sheets bonded together.", tag: "" }], base: { a350: { std: { "50": 20, "100": 30, "200": 40, "500": 75, "1000": 120, "2000": 220, "3000": 300, "4000": 360, "5000": 400, "10000": 700 }, sq: { "50": 25, "100": 35, "200": 50, "500": 100, "1000": 160, "2000": 300, "3000": 420, "4000": 520, "5000": 600, "10000": 1100 } }, a700: { std: { "50": 35, "100": 55, "200": 90, "500": 200, "1000": 300, "2000": 460, "3000": 630, "4000": 800, "5000": 950, "10000": 1800 }, sq: { "50": 40, "100": 65, "200": 110, "500": 250, "1000": 400, "2000": 660, "3000": 930, "4000": 1200, "5000": 1450, "10000": 2800 } }, a300: { std: { "200": 18, "500": 25, "1000": 45, "2000": 88, "3000": 129, "4000": 168, "5000": 205, "10000": 400 }, sq: { "200": 28, "500": 50, "1000": 80, "2000": 150, "3000": 210, "4000": 260, "5000": 300, "10000": 550 } } }, availability: { hotFoil: { a300: { state: "yes", oneSide: false }, a350: { state: "yes", oneSide: false }, a700: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762 \xD72" }, dieCut: { a300: { state: "yes", oneSide: false }, a350: { state: "yes", oneSide: false }, a700: { state: "yes", oneSide: false }, _note: "", _bothSides: "" }, paintedEdges: { a300: { state: "no", oneSide: false }, a350: { state: "no", oneSide: false }, a700: { state: "yes", oneSide: false }, _note: "", _bothSides: "" }, rounded: { a300: { state: "yes", oneSide: false }, a350: { state: "yes", oneSide: false }, a700: { state: "yes", oneSide: false }, _note: "", _bothSides: "" } }, finishPrices: [{ finish: "hotFoil", variants: ["a300"], size: "any", unit: "\u6BCF\u9762", totals: { "200": 20, "500": 45, "1000": 80, "2000": 160, "3000": 210, "4000": 280, "5000": 300, "10000": 600 } }, { finish: "hotFoil", variants: ["a350", "a700"], size: "any", unit: "\u6BCF\u9762", totals: { "50": 20, "100": 20, "200": 20, "500": 45, "1000": 80, "2000": 160, "3000": 210, "4000": 280, "5000": 300, "10000": 600 } }, { finish: "rounded", variants: ["a300"], size: "any", unit: "\u6BCF\u5F20", totals: { "200": 7, "500": 15, "1000": 28, "2000": 52, "3000": 66, "4000": 84, "5000": 100, "10000": 180 } }, { finish: "rounded", variants: ["a350", "a700"], size: "any", unit: "\u6BCF\u5F20", totals: { "50": 7, "100": 7, "200": 7, "500": 15, "1000": 28, "2000": 52, "3000": 66, "4000": 84, "5000": 100, "10000": 180 } }, { finish: "paintedEdges", variants: ["a700"], size: "any", unit: "\u6BCF\u5F20", totals: { "50": 50, "100": 50, "200": 50, "500": 100, "1000": 180, "2000": 350, "3000": 510, "4000": 660, "5000": 800, "10000": 1600 }, derived: true }] }, cotton: { variants: [{ id: "w300", label: "w300", thickness: "300 gsm \xB7 0.6 mm \u2248 24 pt", method: "\u51F8\u7248", surface: "", sizes: "\u6807\u51C6 3.5\xD72 in / \u65B9\u5F62 2.56\xD72.56 in", minimum: 50, quantities: [50, 100, 200, 500, 1e3, 2e3, 5e3], leadTime: "5\u20137", note: "", tag: "\u8584", colours: ["01", "02", "03", "04"] }, { id: "m360", label: "m360", thickness: "360 gsm \xB7 0.6 mm \u2248 24 pt", method: "\u51F8\u7248", surface: "", sizes: "\u6807\u51C6 3.5\xD72 in / \u65B9\u5F62 2.56\xD72.56 in", minimum: 50, quantities: [50, 100, 200, 500, 1e3, 2e3, 5e3], leadTime: "5\u20137", note: "", tag: "\u8584", colours: ["01", "02", "03", "04", "05", "06"] }, { id: "w450", label: "w450", thickness: "450 gsm \xB7 0.65 mm \u2248 26 pt", method: "\u51F8\u7248", surface: "", sizes: "\u6807\u51C6 3.5\xD72 in / \u65B9\u5F62 2.56\xD72.56 in", minimum: 50, quantities: [50, 100, 200, 500, 1e3, 2e3, 5e3], leadTime: "5\u20137", note: "", tag: "", colours: ["01", "02", "03", "04"] }, { id: "m530", label: "m530", thickness: "530 gsm \xB7 0.85 mm \u2248 33 pt", method: "\u51F8\u7248", surface: "", sizes: "\u6807\u51C6 3.5\xD72 in / \u65B9\u5F62 2.56\xD72.56 in", minimum: 50, quantities: [50, 100, 200, 500, 1e3, 2e3, 5e3], leadTime: "5\u20137", note: "", tag: "", colours: ["01", "02", "03", "04", "05", "06"] }, { id: "s700", label: "s700", thickness: "700 gsm \xB7 1 mm \u2248 39 pt", method: "\u51F8\u7248", surface: "", sizes: "\u6807\u51C6 3.5\xD72 in / \u65B9\u5F62 2.56\xD72.56 in", minimum: 50, quantities: [50, 100, 200, 500, 1e3, 2e3, 5e3], leadTime: "5\u20137", note: "", tag: "", colours: ["01", "02", "03", "04", "05", "06"] }], base: { w300: { any: { "50": 27.71, "100": 29.16, "200": 35, "500": 72.91, "1000": 122.5, "2000": 239.16, "3000": 350, "4000": 455, "5000": 554.16 } }, m360: { any: { "50": 27.71, "100": 29.16, "200": 35, "500": 72.91, "1000": 122.5, "2000": 239.16, "3000": 350, "4000": 455, "5000": 554.16 } }, w450: { any: { "50": 27.71, "100": 29.16, "200": 35, "500": 72.91, "1000": 122.5, "2000": 239.16, "3000": 350, "4000": 455, "5000": 554.16 } }, m530: { any: { "50": 31.67, "100": 33.33, "200": 40, "500": 83.33, "1000": 140, "2000": 273.33, "3000": 400, "4000": 520, "5000": 633.33 } }, s700: { any: { "50": 31.67, "100": 33.33, "200": 40, "500": 83.33, "1000": 140, "2000": 273.33, "3000": 400, "4000": 520, "5000": 633.33 } } }, availability: { spot: { w300: { state: "yes", oneSide: false }, m360: { state: "yes", oneSide: false }, w450: { state: "yes", oneSide: false }, m530: { state: "yes", oneSide: false }, s700: { state: "yes", oneSide: false }, _note: "", _bothSides: "" }, flood: { w300: { state: "no", oneSide: false }, m360: { state: "yes", oneSide: false }, w450: { state: "no", oneSide: false }, m530: { state: "yes", oneSide: false }, s700: { state: "yes", oneSide: false }, _note: "", _bothSides: "" }, hotFoil: { w300: { state: "yes", oneSide: false }, m360: { state: "yes", oneSide: false }, w450: { state: "yes", oneSide: false }, m530: { state: "yes", oneSide: false }, s700: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762 \xD72" }, deboss: { w300: { state: "yes", oneSide: true }, m360: { state: "yes", oneSide: true }, w450: { state: "yes", oneSide: false }, m530: { state: "yes", oneSide: false }, s700: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762 \xD72" }, emboss: { w300: { state: "yes", oneSide: true }, m360: { state: "yes", oneSide: true }, w450: { state: "yes", oneSide: false }, m530: { state: "yes", oneSide: false }, s700: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u51F9\u51F8\u4E0D\u5206\u5355\u53CC\u9762" }, doming: { w300: { state: "yes", oneSide: false }, m360: { state: "yes", oneSide: false }, w450: { state: "yes", oneSide: false }, m530: { state: "yes", oneSide: false }, s700: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762 \xD72" }, dieCut: { w300: { state: "yes", oneSide: false }, m360: { state: "yes", oneSide: false }, w450: { state: "yes", oneSide: false }, m530: { state: "yes", oneSide: false }, s700: { state: "yes", oneSide: false }, _note: "", _bothSides: "" }, laserCut: { w300: { state: "yes", oneSide: false }, m360: { state: "yes", oneSide: false }, w450: { state: "yes", oneSide: false }, m530: { state: "yes", oneSide: false }, s700: { state: "yes", oneSide: false }, _note: "", _bothSides: "" }, paintedEdges: { w300: { state: "no", oneSide: false }, m360: { state: "yes", oneSide: false }, w450: { state: "no", oneSide: false }, m530: { state: "yes", oneSide: false }, s700: { state: "yes", oneSide: false }, _note: "", _bothSides: "" }, duplex: { w300: { state: "yes", oneSide: false }, m360: { state: "yes", oneSide: false }, w450: { state: "yes", oneSide: false }, m530: { state: "yes", oneSide: false }, s700: { state: "yes", oneSide: false }, _note: "", _bothSides: "" }, nfc: { w300: { state: "yes", oneSide: false }, m360: { state: "yes", oneSide: false }, w450: { state: "yes", oneSide: false }, m530: { state: "yes", oneSide: false }, s700: { state: "yes", oneSide: false }, _note: "", _bothSides: "" }, rounded: { w300: { state: "yes", oneSide: false }, m360: { state: "yes", oneSide: false }, w450: { state: "yes", oneSide: false }, m530: { state: "yes", oneSide: false }, s700: { state: "yes", oneSide: false }, _note: "", _bothSides: "" } }, finishPrices: [{ finish: "spot", variants: ["w300", "m360", "w450", "m530", "s700"], size: "any", unit: "\u6BCF\u9762\u6BCF\u8272", totals: { "50": 15.83, "100": 16.67, "200": 20, "500": 41.67, "1000": 70, "2000": 136.67, "3000": 200, "4000": 260, "5000": 316.67 } }, { finish: "flood", variants: ["m360", "m530", "s700"], size: "any", unit: "\u6BCF\u9762", totals: { "50": 23.75, "100": 25, "200": 30, "500": 62.5, "1000": 105, "2000": 205, "3000": 300, "4000": 390, "5000": 475 } }, { finish: "hotFoil", variants: ["w300", "m360", "w450", "m530", "s700"], size: "any", unit: "\u6BCF\u9762", totals: { "50": 19.79, "100": 20.83, "200": 25, "500": 52.08, "1000": 87.5, "2000": 170.83, "3000": 250, "4000": 325, "5000": 395.83 } }, { finish: "deboss", variants: ["w300", "m360", "w450", "m530", "s700"], size: "any", unit: "\u6BCF\u9762", totals: { "50": 19.79, "100": 20.83, "200": 25, "500": 52.08, "1000": 87.5, "2000": 170.83, "3000": 250, "4000": 325, "5000": 395.83 } }, { finish: "emboss", variants: ["w300", "m360", "w450", "m530", "s700"], size: "any", unit: "\u6BCF\u9762", totals: { "50": 50, "100": 50, "200": 50, "500": 100, "1000": 180, "2000": 350, "3000": 510, "4000": 660, "5000": 800 } }, { finish: "doming", variants: ["w300", "m360", "w450", "m530", "s700"], size: "any", unit: "\u6BCF\u9762", totals: { "50": 23.75, "100": 25, "200": 30, "500": 62.5, "1000": 105, "2000": 205, "3000": 300, "4000": 390, "5000": 475 } }, { finish: "dieCut", variants: ["w300", "m360", "w450", "m530", "s700"], size: "any", unit: "\u6BCF\u5F20", totals: { "50": 50, "100": 50, "200": 50, "500": 100, "1000": 180, "2000": 350, "3000": 510, "4000": 660, "5000": 800 } }, { finish: "laserCut", variants: ["w300", "m360", "w450", "m530", "s700"], size: "any", unit: "\u6BCF\u5F20", totals: { "50": 50, "100": 50, "200": 50, "500": 100, "1000": 180, "2000": 350, "3000": 510, "4000": 660, "5000": 800 } }, { finish: "paintedEdges", variants: ["m360", "m530", "s700"], size: "any", unit: "\u6BCF\u5F20", totals: { "50": 50, "100": 50, "200": 50, "500": 100, "1000": 180, "2000": 350, "3000": 510, "4000": 660, "5000": 800 } }, { finish: "duplex", variants: ["w300", "m360", "w450", "m530", "s700"], size: "any", unit: "\u6BCF\u5F20", totals: { "50": 50, "100": 50, "200": 50, "500": 100, "1000": 180, "2000": 350, "3000": 510, "4000": 660, "5000": 800 } }, { finish: "rounded", variants: ["w300", "m360", "w450", "m530", "s700"], size: "any", unit: "\u6BCF\u5F20", totals: { "50": 7, "100": 7, "200": 7, "500": 15, "1000": 28, "2000": 52, "3000": 66, "4000": 84, "5000": 100 } }] }, pvc: { variants: [{ id: "pvc038", label: "15 mil\n0.38 mm", thickness: "0.38 mm \u2248 15 mil", method: "", surface: "\u8868\u9762\uFF1A\u78E8\u7802\u3001\u54D1\u5149\u3001\u4EAE\u5149\uFF08\u540C\u4EF7\uFF09", sizes: "85.5\xD754 mm", minimum: 50, quantities: [50, 100, 200, 500, 1e3, 2e3, 5e3], leadTime: "2\u20133", note: "", tag: "" }, { id: "pvc076", label: "30 mil\n0.76 mm \xB7 credit card", thickness: "0.76 mm \u2248 30 mil", method: "", surface: "\u8868\u9762\uFF1A\u78E8\u7802\u3001\u54D1\u5149\u3001\u4EAE\u5149\uFF08\u540C\u4EF7\uFF09", sizes: "85.5\xD754 mm", minimum: 50, quantities: [50, 100, 200, 500, 1e3, 2e3, 5e3], leadTime: "3\u20135", note: "The same thickness as a credit card.", tag: "" }, { id: "pvc084", label: "33 mil\n0.84 mm \xB7 from 10 cards", thickness: "0.84 mm \u2248 33 mil", method: "", surface: "\u8868\u9762\uFF1A\u78E8\u7802\u3001\u54D1\u5149\u3001\u4EAE\u5149\uFF08\u540C\u4EF7\uFF09", sizes: "85.5\xD754 mm", minimum: 10, quantities: [10, 20, 50, 100, 200, 500], leadTime: "5\u20137", note: "The only card you can order from 10.\nWe are confirming whether this price includes the NFC chip.", tag: "" }], base: { pvc084: { any: { "10": 100, "20": 110, "30": 120, "40": 140, "50": 150, "100": 280, "200": 500, "500": 1e3, "1000": 1800, "2000": 3200 } }, pvc038: { any: { "50": 30, "100": 32, "200": 36, "500": 80, "1000": 150, "2000": 280, "3000": 420, "4000": 520, "5000": 650, "10000": 1200 } }, pvc076: { any: { "50": 80, "100": 86, "200": 96, "500": 180, "1000": 320, "2000": 600, "3000": 900, "4000": 1120, "5000": 1400, "10000": 2500 } } }, availability: { backPrint: { pvc038: { state: "yes", oneSide: false }, pvc076: { state: "yes", oneSide: false }, pvc084: { state: "yes", oneSide: false }, _note: "", _bothSides: "" }, laserNumber: { pvc038: { state: "yes", oneSide: false }, pvc076: { state: "yes", oneSide: false }, pvc084: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762\u4EF7\u5F85\u786E\u8BA4" }, printNumber: { pvc038: { state: "yes", oneSide: false }, pvc076: { state: "yes", oneSide: false }, pvc084: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762\u4EF7\u5F85\u786E\u8BA4" }, hotFoil: { pvc038: { state: "no", oneSide: false }, pvc076: { state: "yes", oneSide: false }, pvc084: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762\u4EF7\u5F85\u786E\u8BA4" }, nfc: { pvc038: { state: "no", oneSide: false }, pvc076: { state: "yes", oneSide: false }, pvc084: { state: "yes", oneSide: false }, _note: "", _bothSides: "" } }, finishPrices: [{ finish: "laserNumber", variants: ["pvc038", "pvc076"], size: "any", unit: "\u6BCF\u9762", totals: { "50": 12, "100": 12, "200": 14, "500": 30, "1000": 50, "2000": 100, "3000": 135, "4000": 180, "5000": 200, "10000": 400 } }, { finish: "laserNumber", variants: ["pvc084"], size: "any", unit: "\u6BCF\u9762", totals: { "10": 2.4, "20": 2.4, "30": 2.1, "40": 2.4, "50": 2.5, "100": 5, "200": 9, "500": 22.5, "1000": 40, "2000": 80 } }, { finish: "printNumber", variants: ["pvc038", "pvc076"], size: "any", unit: "\u6BCF\u9762", totals: { "50": 12, "100": 12, "200": 14, "500": 30, "1000": 50, "2000": 100, "3000": 135, "4000": 180, "5000": 200, "10000": 400 } }, { finish: "printNumber", variants: ["pvc084"], size: "any", unit: "\u6BCF\u9762", totals: { "10": 2.4, "20": 2.4, "30": 2.1, "40": 2.4, "50": 2.5, "100": 5, "200": 9, "500": 22.5, "1000": 40, "2000": 80 } }, { finish: "hotFoil", variants: ["pvc076"], size: "any", unit: "\u6BCF\u9762", totals: { "50": 20, "100": 20, "200": 20, "500": 45, "1000": 80, "2000": 160, "3000": 210, "4000": 280, "5000": 300, "10000": 600 } }] }, metal: { variants: [{ id: "m03", label: "12pt\n0.3 mm", thickness: "0.3 mm \u2248 12 pt", method: "", surface: "\u78E8\u7802\u3001\u54D1\u5149\u3001\u955C\u9762\u3001\u62C9\u4E1D", sizes: "89\xD751 mm / 85\xD754 mm / 80\xD750 mm", minimum: 5, quantities: [5, 25, 50, 100, 200, 500, 1e3, 2e3], leadTime: "12-15", note: "Metal details come from our current store and are being confirmed with the factory.\nWith engraving, color print or plating, the current store lists $420\u2013500 for 50 cards.", tag: "" }, { id: "m05", label: "20pt\n0.5 mm", thickness: "0.5 mm \u2248 20 pt", method: "", surface: "\u78E8\u7802\u3001\u54D1\u5149\u3001\u955C\u9762", sizes: "89\xD751 mm / 85\xD754 mm / 80\xD750 mm", minimum: 5, quantities: [5, 25, 50, 100, 200, 500, 1e3, 2e3], leadTime: "12-15", note: "Metal details come from our current store and are being confirmed with the factory.\nWith engraving, color print or plating, the current store lists $420\u2013500 for 50 cards.", tag: "" }, { id: "m08", label: "32pt\n0.8 mm", thickness: "0.8 mm \u2248 32 pt", method: "", surface: "\u78E8\u7802\u3001\u54D1\u5149\u3001\u955C\u9762", sizes: "89\xD751 mm / 85\xD754 mm / 80\xD750 mm", minimum: 5, quantities: [5, 25, 50, 100, 200, 500, 1e3, 2e3], leadTime: "12-15", note: "Metal details come from our current store and are being confirmed with the factory.\nWith engraving, color print or plating, the current store lists $420\u2013500 for 50 cards.", tag: "" }, { id: "m10", label: "40pt\n1 mm", thickness: "1mm \u2248 40 pt", method: "", surface: "\u78E8\u7802\u3001\u54D1\u5149\u3001\u955C\u9762", sizes: "89\xD751 mm / 85\xD754 mm / 80\xD750 mm", minimum: 5, quantities: [5, 25, 50, 100, 200, 500, 1e3, 2e3], leadTime: "12-15", note: "Metal details come from our current store and are being confirmed with the factory.\nWith engraving, color print or plating, the current store lists $420\u2013500 for 50 cards.", tag: "" }], base: { m03: { any: { "5": 60, "25": 65, "50": 70, "100": 80, "200": 154, "500": 370, "1000": 710, "2000": 1380 } }, m05: { any: { "5": 75, "25": 81.25, "50": 87.5, "100": 100, "200": 192, "500": 465, "1000": 890, "2000": 1720 } }, m08: { any: { "5": 90, "25": 97.5, "50": 105, "100": 120, "200": 232, "500": 555, "1000": 1070, "2000": 2080 } }, m10: { any: { "5": 105, "25": 113.75, "50": 122.5, "100": 140, "200": 270, "500": 650, "1000": 1240, "2000": 2420 } } }, availability: { engrave: { m03: { state: "yes", oneSide: false }, m05: { state: "yes", oneSide: false }, m08: { state: "yes", oneSide: false }, m10: { state: "yes", oneSide: false }, _note: "", _bothSides: "-" }, colorPrint: { m03: { state: "yes", oneSide: false }, m05: { state: "yes", oneSide: false }, m08: { state: "yes", oneSide: false }, m10: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762\u4EF7\u683Cx2" }, colorFill: { m03: { state: "yes", oneSide: false }, m05: { state: "yes", oneSide: false }, m08: { state: "yes", oneSide: false }, m10: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762\u4EF7\u683Cx2" }, laserNumber: { m03: { state: "yes", oneSide: false }, m05: { state: "yes", oneSide: false }, m08: { state: "yes", oneSide: false }, m10: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762\u4EF7\u683Cx2" }, screenNumber: { m03: { state: "yes", oneSide: false }, m05: { state: "yes", oneSide: false }, m08: { state: "yes", oneSide: false }, m10: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762\u4EF7\u683Cx2" }, nfc: { m03: { state: "yes", oneSide: false }, m05: { state: "yes", oneSide: false }, m08: { state: "yes", oneSide: false }, m10: { state: "yes", oneSide: false }, _note: "", _bothSides: "-" }, clearCoat: { m03: { state: "yes", oneSide: false }, m05: { state: "yes", oneSide: false }, m08: { state: "yes", oneSide: false }, m10: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762\u4EF7\u683Cx2" }, etch: { m03: { state: "yes", oneSide: false }, m05: { state: "yes", oneSide: false }, m08: { state: "yes", oneSide: false }, m10: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762\u4EF7\u683Cx2" }, shape: { m03: { state: "yes", oneSide: false }, m05: { state: "yes", oneSide: false }, m08: { state: "yes", oneSide: false }, m10: { state: "yes", oneSide: false }, _note: "", _bothSides: "-" } }, finishPrices: [{ finish: "engrave", variants: ["m03", "m05", "m08", "m10"], size: "any", unit: "\u6574\u5361", totals: { "5": 51.45, "25": 54.25, "50": 57, "100": 60, "200": 114, "500": 270, "1000": 510, "2000": 980 } }, { finish: "colorPrint", variants: ["m03", "m05", "m08", "m10"], size: "any", unit: "\u6BCF\u9762", totals: { "5": 85.75, "25": 90.25, "50": 95, "100": 100, "200": 190, "500": 451.5, "1000": 857, "2000": 1630 } }, { finish: "colorFill", variants: ["m03", "m05", "m08", "m10"], size: "any", unit: "\u6BCF\u9762", totals: { "5": 21.45, "25": 22.5, "50": 24, "100": 25, "200": 48, "500": 115, "1000": 210, "2000": 400 } }, { finish: "laserNumber", variants: ["m03", "m05", "m08", "m10"], size: "any", unit: "\u6BCF\u9762", totals: { "5": 34.3, "25": 36, "50": 38, "100": 40, "200": 76, "500": 180, "1000": 340, "2000": 660 } }, { finish: "screenNumber", variants: ["m03", "m05", "m08", "m10"], size: "any", unit: "\u6BCF\u9762", totals: { "5": 17.15, "25": 18, "50": 19, "100": 20, "200": 38, "500": 90, "1000": 170, "2000": 320 } }, { finish: "nfc", variants: ["m03", "m05", "m08", "m10"], size: "any", unit: "\u6574\u5361", totals: { "5": 128.65, "25": 135.5, "50": 142.5, "100": 150, "200": 286, "500": 675, "1000": 1290, "2000": 2440 } }, { finish: "clearCoat", variants: ["m03", "m05", "m08", "m10"], size: "any", unit: "\u6BCF\u9762", totals: { "5": 34.3, "25": 36, "50": 38, "100": 40, "200": 76, "500": 180, "1000": 340, "2000": 660 } }, { finish: "etch", variants: ["m03", "m05", "m08", "m10"], size: "any", unit: "\u6BCF\u9762", totals: { "5": 51.45, "25": 54.25, "50": 57, "100": 60, "200": 114, "500": 270, "1000": 510, "2000": 980 } }, { finish: "shape", variants: ["m03", "m05", "m08", "m10"], size: "any", unit: "\u6574\u5361", totals: { "5": 51.45, "25": 54.25, "50": 57, "100": 60, "200": 114, "500": 270, "1000": 510, "2000": 980 } }] }, foilColours: ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"] }, cards: { variants: [{ id: "cl300", label: "Laminated Paper 13pt", labelZh: "\u94DC\u7248\u7EB8 13pt\nLaminated Paper 13pt", thickness: "300 gsm \xB7 0.32 mm \u2248 13 pt", method: "\u62FC\u7248", minimum: 200, quantities: [200, 500, 1e3, 2e3, 5e3], leadTime: "2\u20133\uFF0C\u52A0\u5DE5\u827A 5\u20137", note: "Printed on shared press sheets with other orders, which keeps the price low." }, { id: "cl320", label: "Laminated Paper 15pt", labelZh: "\u94DC\u7248\u7EB8 15pt\nLaminated Paper 15pt", thickness: "320 gsm \xB7 0.38 mm \u2248 15 pt", method: "\u6570\u7801", minimum: 50, quantities: [50, 100, 200, 500, 1e3, 2e3, 5e3], leadTime: "2\u20133\uFF0C\u52A0\u5DE5\u827A 5\u20137", note: "Digitally printed, so color is more consistent than on 13pt\u2019s shared sheets.\nAll four laminations, hot foil, cold foil and raised UV." }, { id: "cl640", label: "Laminated Paper 32pt", labelZh: "\u94DC\u7248\u7EB8 32pt\nLaminated Paper 32pt", thickness: "640 gsm \xB7 0.8 mm \u2248 32 pt", method: "\u6570\u7801", minimum: 50, quantities: [50, 100, 200, 500, 1e3, 2e3, 5e3], leadTime: "2\u20133\uFF0C\u52A0\u5DE5\u827A 5\u20137", note: "Digitally printed, so color is more consistent than on 13pt\u2019s shared sheets.\nA thick card with the same options as 15pt." }, { id: "cf300", label: "Fine Paper 13pt", labelZh: "\u827A\u672F\u7EB8 13pt\nFine Paper 13pt", thickness: "300 gsm \xB7 0.32 mm \u2248 13 pt", method: "\u62FC\u7248", minimum: 200, quantities: [200, 500, 1e3, 2e3, 5e3], leadTime: "4\u20135", note: "Printed on shared press sheets with other orders, which keeps the price low." }, { id: "cf350", label: "Fine Paper 16pt", labelZh: "\u827A\u672F\u7EB8 16pt\nFine Paper 16pt", thickness: "350 gsm \xB7 0.4 mm \u2248 16 pt", method: "\u6570\u7801", minimum: 50, quantities: [50, 100, 200, 500, 1e3, 2e3, 5e3], leadTime: "4\u20135", note: "Digitally printed, so color is more consistent than on 13pt\u2019s shared sheets.\nEight papers, including our best-selling Ice White Smooth." }, { id: "cf700", label: "Fine Paper 32pt", labelZh: "\u827A\u672F\u7EB8 32pt\nFine Paper 32pt", thickness: "700 gsm \xB7 0.8 mm \u2248 32 pt", method: "\u6570\u7801", minimum: 50, quantities: [50, 100, 200, 500, 1e3, 2e3, 5e3], leadTime: "4\u20135", note: "Digitally printed, so color is more consistent than on 13pt\u2019s shared sheets.\nTwo 16pt sheets bonded together." }], sizes: [{ id: "4x6", label: "4 \xD7 6 in", w: 101.6, h: 152.4, area: 0.01548384 }, { id: "5x7", label: "5 \xD7 7 in", w: 127, h: 177.8, area: 0.0225806 }, { id: "6x9", label: "6 \xD7 9 in", w: 152.4, h: 228.6, area: 0.03483864 }, { id: "a6", label: "105 \xD7 148 mm", w: 105, h: 148, area: 0.01554 }, { id: "a5", label: "148 \xD7 210 mm", w: 148, h: 210, area: 0.03108 }, { id: "sq55", label: "5.5 \xD7 5.5 in", w: 139.7, h: 139.7, area: 0.01951609 }, { id: "dl", label: "99 \xD7 210 mm", w: 99, h: 210, area: 0.02079 }], base: { cl300: { "4x6": { "200": 33.82, "500": 60.39, "1000": 88.57, "2000": 152.98, "3000": 217.39, "4000": 273.75, "5000": 332.13 }, "5x7": { "200": 37.94, "500": 67.74, "1000": 99.35, "2000": 171.61, "3000": 243.87, "4000": 307.1, "5000": 372.58 }, "6x9": { "200": 52.68, "500": 94.06, "1000": 137.96, "2000": 238.3, "3000": 338.63, "4000": 426.42, "5000": 517.35 }, a6: { "200": 31.33, "500": 55.94, "1000": 82.05, "2000": 141.72, "3000": 201.4, "4000": 253.61, "5000": 307.69 }, a5: { "200": 46.99, "500": 83.92, "1000": 123.08, "2000": 212.59, "3000": 302.1, "4000": 380.42, "5000": 461.54 }, sq55: { "200": 36.07, "500": 64.4, "1000": 94.46, "2000": 163.15, "3000": 231.85, "4000": 291.96, "5000": 354.22 }, dl: { "200": 38.42, "500": 68.61, "1000": 100.62, "2000": 173.8, "3000": 246.99, "4000": 311.02, "5000": 377.34 } }, cl320: { "4x6": { "50": 35.3, "100": 47.07, "200": 64.72, "500": 117.68, "1000": 194.17, "2000": 353.03, "3000": 476.59, "4000": 588.39, "5000": 676.64 }, "5x7": { "50": 36.58, "100": 48.77, "200": 67.06, "500": 121.94, "1000": 201.19, "2000": 365.81, "3000": 493.84, "4000": 609.68, "5000": 701.13 }, "6x9": { "50": 37.63, "100": 50.17, "200": 68.98, "500": 125.42, "1000": 206.94, "2000": 376.26, "3000": 507.95, "4000": 627.1, "5000": 721.16 }, a6: { "50": 31.7, "100": 42.27, "200": 58.12, "500": 105.67, "1000": 174.36, "2000": 317.02, "3000": 427.97, "4000": 528.36, "5000": 607.61 }, a5: { "50": 39.16, "100": 52.21, "200": 71.79, "500": 130.54, "1000": 215.38, "2000": 391.61, "3000": 528.67, "4000": 652.68, "5000": 750.58 }, sq55: { "50": 35.13, "100": 46.84, "200": 64.4, "500": 117.1, "1000": 193.21, "2000": 351.29, "3000": 474.24, "4000": 585.48, "5000": 673.31 }, dl: { "50": 37.42, "100": 49.9, "200": 68.61, "500": 124.74, "1000": 205.82, "2000": 374.22, "3000": 505.2, "4000": 623.7, "5000": 717.25 } }, cl640: { "4x6": { "50": 83.61, "100": 83.61, "200": 83.61, "500": 185.81, "1000": 343.74, "2000": 650.32, "3000": 891.87, "4000": 1114.84, "5000": 1300.64 }, "5x7": { "50": 69.1, "100": 69.1, "200": 69.1, "500": 153.55, "1000": 284.06, "2000": 537.42, "3000": 737.03, "4000": 921.29, "5000": 1074.84 }, "6x9": { "50": 56.44, "100": 56.44, "200": 56.44, "500": 125.42, "1000": 232.03, "2000": 438.97, "3000": 602.01, "4000": 752.51, "5000": 877.93 }, a6: { "50": 69.93, "100": 69.93, "200": 69.93, "500": 155.4, "1000": 287.49, "2000": 543.9, "3000": 745.92, "4000": 932.4, "5000": 1087.8 }, a5: { "50": 61.54, "100": 61.54, "200": 61.54, "500": 136.75, "1000": 252.99, "2000": 478.63, "3000": 656.41, "4000": 820.51, "5000": 957.26 }, sq55: { "50": 73.77, "100": 73.77, "200": 73.77, "500": 163.94, "1000": 303.28, "2000": 573.77, "3000": 786.89, "4000": 983.61, "5000": 1147.55 }, dl: { "50": 78.59, "100": 78.59, "200": 78.59, "500": 174.64, "1000": 323.08, "2000": 611.23, "3000": 838.25, "4000": 1047.82, "5000": 1222.45 } }, cf300: { "4x6": { "200": 44.22, "500": 78.97, "1000": 115.82, "2000": 200.05, "3000": 284.28, "4000": 357.99, "5000": 434.32 }, "5x7": { "200": 53.11, "500": 94.84, "1000": 139.1, "2000": 240.26, "3000": 341.42, "4000": 429.93, "5000": 521.61 }, "6x9": { "200": 76.09, "500": 135.87, "1000": 199.28, "2000": 344.21, "3000": 489.13, "4000": 615.95, "5000": 747.29 }, a6: { "200": 41.77, "500": 74.59, "1000": 109.4, "2000": 188.97, "3000": 268.53, "4000": 338.15, "5000": 410.26 }, a5: { "200": 67.88, "500": 121.21, "1000": 177.78, "2000": 307.07, "3000": 436.36, "4000": 549.49, "5000": 666.67 }, sq55: { "200": 49.18, "500": 87.82, "1000": 128.81, "2000": 222.48, "3000": 316.16, "4000": 398.13, "5000": 483.02 }, dl: { "200": 52.39, "500": 93.55, "1000": 137.21, "2000": 237.01, "3000": 336.8, "4000": 424.12, "5000": 514.55 } }, cf350: { "4x6": { "50": 51.1, "100": 76.65, "200": 102.19, "500": 191.61, "1000": 306.58, "2000": 562.06, "3000": 766.45, "4000": 919.74, "5000": 1021.93 }, "5x7": { "50": 54.19, "100": 81.29, "200": 108.39, "500": 203.23, "1000": 325.16, "2000": 596.13, "3000": 812.9, "4000": 975.48, "5000": 1083.87 }, "6x9": { "50": 52.26, "100": 78.39, "200": 104.52, "500": 195.97, "1000": 313.55, "2000": 574.84, "3000": 783.87, "4000": 940.64, "5000": 1045.16 }, a6: { "50": 46.62, "100": 69.93, "200": 93.24, "500": 174.83, "1000": 279.72, "2000": 512.82, "3000": 699.3, "4000": 839.16, "5000": 932.4 }, a5: { "50": 55.94, "100": 83.92, "200": 111.89, "500": 209.79, "1000": 335.66, "2000": 615.38, "3000": 839.16, "4000": 1006.99, "5000": 1118.88 }, sq55: { "50": 52.69, "100": 79.04, "200": 105.39, "500": 197.6, "1000": 316.16, "2000": 579.63, "3000": 790.4, "4000": 948.48, "5000": 1053.87 }, dl: { "50": 56.13, "100": 84.2, "200": 112.27, "500": 210.5, "1000": 336.8, "2000": 617.46, "3000": 842, "4000": 1010.39, "5000": 1122.66 } }, cf700: { "4x6": { "50": 83.61, "100": 125.42, "200": 217.39, "500": 473.81, "1000": 724.64, "2000": 1114.84, "3000": 1505.03, "4000": 1895.22, "5000": 2229.67 }, "5x7": { "50": 86.71, "100": 130.06, "200": 225.44, "500": 491.35, "1000": 751.48, "2000": 1156.13, "3000": 1560.77, "4000": 1965.42, "5000": 2312.25 }, "6x9": { "50": 87.79, "100": 131.69, "200": 228.26, "500": 497.5, "1000": 760.88, "2000": 1170.58, "3000": 1580.28, "4000": 1989.98, "5000": 2341.16 }, a6: { "50": 74.59, "100": 111.89, "200": 193.94, "500": 422.69, "1000": 646.46, "2000": 994.56, "3000": 1342.66, "4000": 1690.75, "5000": 1989.12 }, a5: { "50": 91.38, "100": 137.06, "200": 237.58, "500": 517.79, "1000": 791.92, "2000": 1218.34, "3000": 1644.75, "4000": 2071.17, "5000": 2436.67 }, sq55: { "50": 84.31, "100": 126.46, "200": 219.2, "500": 477.75, "1000": 730.68, "2000": 1124.13, "3000": 1517.57, "4000": 1911.02, "5000": 2248.25 }, dl: { "50": 89.81, "100": 134.72, "200": 233.51, "500": 508.94, "1000": 778.38, "2000": 1197.5, "3000": 1616.63, "4000": 2035.76, "5000": 2395.01 } } }, finishFormula: { coef: { foil: { "50": 16.8, "100": 8.4, "200": 4.2, "500": 3.7, "1000": 3.3, "2000": 3.3, "3000": 2.9, "4000": 2.9, "5000": 2.5 }, uvRound: { "50": 12, "100": 9, "200": 6, "500": 4.5, "1000": 3.6, "2000": 3.3, "3000": 3, "4000": 2.7, "5000": 2.4 }, dieCut: { "50": 12, "100": 9, "200": 6, "500": 4.5, "1000": 3.6, "2000": 3.3, "3000": 3, "4000": 2.7, "5000": 2.4 } }, tiers: [{ max: 5e-3, rate: { foil: 5, uvRound: 7, dieCut: 7 } }, { max: 85e-4, rate: { foil: 4.85, uvRound: 6.5, dieCut: 6.5 } }, { max: 0.012, rate: { foil: 4.7, uvRound: 6, dieCut: 6 } }, { max: 0.0155, rate: { foil: 4.65, uvRound: 5.5, dieCut: 5.5 } }, { max: 0.019, rate: { foil: 4.5, uvRound: 5, dieCut: 5 } }, { max: 0.0225, rate: { foil: 4.35, uvRound: 4.5, dieCut: 4.5 } }, { max: 0.026, rate: { foil: 4.2, uvRound: 4, dieCut: 4 } }, { max: 0.0295, rate: { foil: 4.05, uvRound: 3.5, dieCut: 3.5 } }, { max: 0.033, rate: { foil: 3.9, uvRound: 3, dieCut: 3 } }, { max: 0.0365, rate: { foil: 3.75, uvRound: 2.5, dieCut: 2.5 } }] }, papers: [{ id: "p0", zh: "\u8377\u5170\u767D\u5361", name: "Smooth White", bestseller: false, thickness: ["13pt"], texture: "Smooth", note: "" }, { id: "p1", zh: "\u86CB\u58F3\u7EB9", name: "Eggshell", bestseller: false, thickness: ["13pt"], texture: "Eggshell", note: "" }, { id: "p2", zh: "\u5E03\u7EB9\u83B1\u5C3C", name: "Linen", bestseller: false, thickness: ["13pt"], texture: "Linen weave", note: "" }, { id: "p3", zh: "\u51B0\u767D\u73E0\u5149", name: "Pearl White", bestseller: false, thickness: ["13pt"], texture: "Pearlescent", note: "A pearl layer sits on the surface. How it takes ink and pen is checked on a sample." }, { id: "p4", zh: "\u96C5\u67D4", name: "Yarou", bestseller: false, thickness: ["13pt"], texture: "To be confirmed", note: "" }, { id: "p5", zh: "\u7AF9\u4E1D\u7EB9", name: "Bamboo Fiber", bestseller: false, thickness: ["13pt"], texture: "Fine fiber lines", note: "" }, { id: "p6", zh: "\u767D\u6ED1\u5F71\uFF08\u51B0\u767D\uFF09", name: "Ice White Smooth", bestseller: true, thickness: ["16pt", "32pt"], texture: "Smooth", note: "" }, { id: "p7", zh: "\u5FB7\u56FD\u7ECF\u5178\u9EBB\u7EB1\u7EB9\u8D85\u81EA", name: "Linen", bestseller: false, thickness: ["16pt", "32pt"], texture: "Linen weave", note: "" }, { id: "p8", zh: "\u82F1\u56FD\u5C3C\u6851\u86CB\u58F3\u7EB9", name: "Eggshell", bestseller: false, thickness: ["16pt"], texture: "Eggshell", note: "" }, { id: "p9", zh: "\u54E5\u8499\u5FB7\u9488\u5B54\u8D85\u81EA", name: "Pinhole", bestseller: false, thickness: ["16pt", "32pt"], texture: "To be confirmed", note: "" }, { id: "p10", zh: "\u767D\u552F\u7F8E", name: "Weimei White", bestseller: false, thickness: ["16pt", "32pt"], texture: "To be confirmed", note: "" }, { id: "p11", zh: "\u771F\u5F69\u5370\u753B", name: "True Color", bestseller: false, thickness: ["16pt"], texture: "To be confirmed", note: "340gsm, not 350gsm." }, { id: "p12", zh: "\u8FDB\u53E3\u725B\u5361", name: "Kraft", bestseller: false, thickness: ["16pt"], texture: "Kraft", note: "" }, { id: "p13", zh: "\u5438\u6C34\u68C9\u7EB8", name: "Absorbent", bestseller: false, thickness: ["16pt"], texture: "Soft, absorbent", note: "0.53 mm, thicker than the rest of this group." }], availability: { hotFoil: { cl300: { state: "yes", oneSide: false }, cl320: { state: "yes", oneSide: false }, cl640: { state: "yes", oneSide: false }, cf300: { state: "yes", oneSide: false }, cf350: { state: "yes", oneSide: false }, cf700: { state: "yes", oneSide: false }, _note: "", _bothSides: "\u53CC\u9762 \xD72" }, coldFoil: { cl300: { state: "no", oneSide: false }, cl320: { state: "yes", oneSide: false }, cl640: { state: "yes", oneSide: false }, cf300: { state: "no", oneSide: false }, cf350: { state: "no", oneSide: false }, cf700: { state: "no", oneSide: false }, _note: "\u94DC\u7248\u7EB8 13pt\uFF1A13pt can\u2019t take cold foil. Choose 15pt or 32pt.\n\u827A\u672F\u7EB8 13pt / \u827A\u672F\u7EB8 16pt / \u827A\u672F\u7EB8 32pt\uFF1ACold foil on Fine Paper is being confirmed.", _bothSides: "\u53CC\u9762 \xD72" }, raisedUV: { cl300: { state: "no", oneSide: false }, cl320: { state: "yes", oneSide: false }, cl640: { state: "yes", oneSide: false }, cf300: { state: "no", oneSide: false }, cf350: { state: "no", oneSide: false }, cf700: { state: "no", oneSide: false }, _note: "\u94DC\u7248\u7EB8 13pt\uFF1A13pt takes flat UV, not raised UV. Choose 15pt or 32pt for raised UV.", _bothSides: "\u53CC\u9762 \xD72" }, flatUV: { cl300: { state: "yes", oneSide: false }, cl320: { state: "no", oneSide: false }, cl640: { state: "no", oneSide: false }, cf300: { state: "yes", oneSide: false }, cf350: { state: "yes", oneSide: false }, cf700: { state: "yes", oneSide: false }, _note: "\u94DC\u7248\u7EB8 15pt\uFF1AFlat UV on 15pt is being confirmed. Raised UV is available.\n\u94DC\u7248\u7EB8 32pt\uFF1AFlat UV on 32pt is being confirmed. Raised UV is available.", _bothSides: "\u5355\u53CC\u9762\u540C\u4EF7" }, dieCut: { cl300: { state: "yes", oneSide: false }, cl320: { state: "yes", oneSide: false }, cl640: { state: "yes", oneSide: false }, cf300: { state: "yes", oneSide: false }, cf350: { state: "yes", oneSide: false }, cf700: { state: "yes", oneSide: false }, _note: "", _bothSides: "" }, paintedEdges: { cl300: { state: "no", oneSide: false }, cl320: { state: "no", oneSide: false }, cl640: { state: "no", oneSide: false }, cf300: { state: "no", oneSide: false }, cf350: { state: "no", oneSide: false }, cf700: { state: "no", oneSide: false }, _note: "\u94DC\u7248\u7EB8 13pt / \u94DC\u7248\u7EB8 15pt / \u827A\u672F\u7EB8 13pt / \u827A\u672F\u7EB8 16pt\uFF1APainted edges need a thick card; on 32pt they are being confirmed.\n\u94DC\u7248\u7EB8 32pt / \u827A\u672F\u7EB8 32pt\uFF1APainted edges on 32pt are being confirmed.", _bothSides: "" } }, laminationVariants: { none: ["cf300", "cf350", "cf700"], gloss: ["cl300", "cl320", "cl640"], matte: ["cl300", "cl320", "cl640"], sparkle: ["cl320", "cl640"], softTouch: ["cl320", "cl640"] }, products: [{ name: "Laminated Paper", zh: "\u94DC\u7248\u7EB8", type: "product", parent: "\u6BCD\u89C4\u5219", url: "/cards-and-postcards/laminated-paper", blurb: "Smooth coated cards and postcards, laminated as standard, so photos and color stay bright.", variants: { allow: ["cl300", "cl320", "cl640"], default: "cl320" }, papers: { allow: [], default: null }, laminations: { allow: ["gloss", "matte", "sparkle", "softTouch"], default: "matte" }, sizes: { allow: ["4x6", "5x7", "6x9", "a6", "a5", "sq55", "dl"], default: "4x6" }, corners: { allow: ["square", "rounded"], default: "square" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 5e3], default: 50 }, finishes: { allow: ["hotFoil", "coldFoil", "raisedUV", "flatUV", "dieCut", "paintedEdges"], default: null } }, { name: "Fine Paper", zh: "\u827A\u672F\u7EB8", type: "product", parent: "\u6BCD\u89C4\u5219", url: "/cards-and-postcards/fine-paper", blurb: "Uncoated cards and postcards with a natural feel that take a pen.", variants: { allow: ["cf300", "cf350", "cf700"], default: "cf350" }, papers: { allow: ["p0", "p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8", "p9", "p10", "p11", "p12", "p13"], default: "p6" }, laminations: { allow: ["none"], default: "none" }, sizes: { allow: ["4x6", "5x7", "6x9", "a6", "a5", "sq55", "dl"], default: "4x6" }, corners: { allow: ["square", "rounded"], default: "square" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 5e3], default: 50 }, finishes: { allow: ["hotFoil", "coldFoil", "flatUV", "dieCut", "paintedEdges"], default: null } }, { name: "Postcards", zh: "\u660E\u4FE1\u7247", type: "preset", parent: "Laminated Paper", url: "/cards-and-postcards/postcards", blurb: "4 \xD7 6, 5 \xD7 7 and 6 \xD7 9 in postcards on Laminated Paper, printed full color on both sides.", variants: { allow: ["cl300", "cl320", "cl640"], default: "cl320" }, papers: { allow: [], default: null }, laminations: { allow: ["gloss", "matte", "sparkle", "softTouch"], default: "matte" }, sizes: { allow: ["4x6", "5x7", "6x9"], default: "4x6" }, corners: { allow: ["square", "rounded"], default: "square" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 5e3], default: 50 }, finishes: { allow: ["hotFoil", "coldFoil", "raisedUV", "flatUV", "dieCut", "paintedEdges"], default: null } }, { name: "Invitations", zh: "\u9080\u8BF7\u5361", type: "preset", parent: "Fine Paper", url: "/cards-and-postcards/invitations", blurb: "5 \xD7 7 in, A5 and DL invitations on uncoated Fine Paper.", variants: { allow: ["cf300", "cf350", "cf700"], default: "cf350" }, papers: { allow: ["p0", "p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8", "p9", "p10", "p11", "p12", "p13"], default: "p6" }, laminations: { allow: ["none"], default: "none" }, sizes: { allow: ["5x7", "a5", "dl"], default: "5x7" }, corners: { allow: ["square", "rounded"], default: "square" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 5e3], default: 50 }, finishes: { allow: ["hotFoil", "coldFoil", "flatUV", "dieCut", "paintedEdges"], default: null } }, { name: "Thank-you Cards", zh: "\u611F\u8C22\u5361", type: "preset", parent: "Fine Paper", url: "/cards-and-postcards/thank-you-cards", blurb: "A6 and 4 \xD7 6 in thank-you cards on uncoated Fine Paper you can write on.", variants: { allow: ["cf300", "cf350", "cf700"], default: "cf350" }, papers: { allow: ["p0", "p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8", "p9", "p10", "p11", "p12", "p13"], default: "p6" }, laminations: { allow: ["none"], default: "none" }, sizes: { allow: ["4x6", "a6"], default: "a6" }, corners: { allow: ["square", "rounded"], default: "square" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 5e3], default: 50 }, finishes: { allow: ["hotFoil", "coldFoil", "flatUV", "dieCut", "paintedEdges"], default: null } }] }, flyers: { tiers: [0.028, 0.042, 0.059, 0.076, 0.093, 0.11, 0.127, 0.144], rates: { "coated-paper-157gsm": [2.1, 1.9, 1.7, 1.5, 1.35, 1.2, 1.1, 1], "coated-paper-200gsm": [2.3, 2.1, 1.9, 1.7, 1.55, 1.4, 1.3, 1.2], "coated-paper-300gsm": [2.6, 2.4, 2.2, 2, 1.85, 1.7, 1.6, 1.55], "pearl-paper-240gsm": [2.6, 2.4, 2.2, 2, 1.85, 1.7, 1.6, 1.55], "white-card-250gsm": [2.4, 2.2, 2, 1.8, 1.65, 1.5, 1.4, 1.3], "fine-ultra-white-300gsm": [3.4, 3.2, 3, 2.8, 2.6, 2.4, 2.2, 2], fold: [2.3, 2.1, 1.9, 1.7, 1.55, 1.4, 1.3, 1.2] }, paperCoef: { "200": 6.5, "500": 4.5, "1000": 3.5, "2000": 3.45, "3000": 3.4, "4000": 3.35, "5000": 3.3 }, foldCoef: { "200": 1, "500": 0.87, "1000": 0.77, "2000": 0.72, "3000": 0.67, "4000": 0.62, "5000": 0.57 }, papers: [{ id: "coated-paper-157gsm", zh: "157g\u94DC\u7248\u7EB8", name: "Coated Paper 157gsm", gsm: 157, us: "\u2248 106 lb text", coated: true, description: "", folds: "\u4E0D\u6298\u3001\u5BF9\u6298\u3001\u98CE\u7434 3 \u6298\u3001\u5305\u5FC3 3 \u6298\u3001\u5173\u95E8 4 \u6298\u3001\u98CE\u7434 4 \u6298\u3001\u98CE\u7434 5 \u6298", note: "", foldIds: ["none", "half", "z", "tri", "gate", "acc4", "acc5"], lamIds: ["matte", "gloss", "varnish", "softTouch"] }, { id: "coated-paper-200gsm", zh: "200g\u94DC\u7248\u7EB8", name: "Coated Paper 200gsm", gsm: 200, us: "\u2248 74 lb cover", coated: true, description: "", folds: "\u4E0D\u6298\u3001\u5BF9\u6298\u3001\u98CE\u7434 3 \u6298\u3001\u5305\u5FC3 3 \u6298\u3001\u5173\u95E8 4 \u6298\u3001\u98CE\u7434 4 \u6298\u3001\u98CE\u7434 5 \u6298", note: "", foldIds: ["none", "half", "z", "tri", "gate", "acc4", "acc5"], lamIds: ["matte", "gloss", "varnish", "softTouch"] }, { id: "coated-paper-300gsm", zh: "300g\u94DC\u7248\u7EB8", name: "Coated Paper 300gsm", gsm: 300, us: "\u2248 111 lb cover", coated: true, description: "", folds: "\u4E0D\u6298\u3001\u5BF9\u6298\u3001\u98CE\u7434 3 \u6298\u3001\u5305\u5FC3 3 \u6298", note: "Heavier paper (240 gsm and up) needs a score line before folding, or the fold can crack.", foldIds: ["none", "half", "z", "tri"], lamIds: ["matte", "gloss", "varnish", "softTouch"] }, { id: "pearl-paper-240gsm", zh: "240g\u73E0\u5149\u7EB8", name: "Pearl Paper 240gsm", gsm: 240, us: "\u2248 89 lb cover", coated: false, description: "", folds: "\u4E0D\u6298\u3001\u5BF9\u6298\u3001\u98CE\u7434 3 \u6298\u3001\u5305\u5FC3 3 \u6298", note: "Heavier paper (240 gsm and up) needs a score line before folding, or the fold can crack.", foldIds: ["none", "half", "z", "tri"], lamIds: ["none"] }, { id: "white-card-250gsm", zh: "250g\u767D\u5361\u7EB8", name: "White Card 250gsm", gsm: 250, us: "\u2248 92 lb cover", coated: false, description: "A smooth, bright white card. Not coated, so it isn\u2019t laminated or varnished.", folds: "\u4E0D\u6298\u3001\u5BF9\u6298\u3001\u98CE\u7434 3 \u6298\u3001\u5305\u5FC3 3 \u6298", note: "Heavier paper (240 gsm and up) needs a score line before folding, or the fold can crack.", foldIds: ["none", "half", "z", "tri"], lamIds: ["none"] }, { id: "fine-ultra-white-300gsm", zh: "300\u7F8E\u5170\u5178\u96C5\u8D85\u767D", name: "Fine Ultra White 300gsm", gsm: 300, us: "\u2248 111 lb cover", coated: false, description: "", folds: "\u4E0D\u6298\u3001\u5BF9\u6298\u3001\u98CE\u7434 3 \u6298\u3001\u5305\u5FC3 3 \u6298", note: "Heavier paper (240 gsm and up) needs a score line before folding, or the fold can crack.", foldIds: ["none", "half", "z", "tri"], lamIds: ["none"] }], sizes: [{ id: "fl-4x6", label: "4 \xD7 6 in", w: 101.6, h: 152.4, area: 0.01548384, sold: true }, { id: "fl-5x7", label: "5 \xD7 7 in", w: 127, h: 177.8, area: 0.0225806, sold: true }, { id: "fl-4x9", label: "4 \xD7 9 in (Rack card)", w: 101.6, h: 228.6, area: 0.02322576, sold: true }, { id: "fl-5_5x8_5", label: "5.5 \xD7 8.5 in (Half letter)", w: 139.7, h: 215.9, area: 0.03016123, sold: true }, { id: "fl-8_5x11", label: "8.5 \xD7 11 in (Letter)", w: 215.9, h: 279.4, area: 0.06032246, sold: true }, { id: "fl-8_5x14", label: "8.5 \xD7 14 in (Legal)", w: 215.9, h: 355.6, area: 0.07677404, sold: true }, { id: "fl-11x17", label: "11 \xD7 17 in (Tabloid)", w: 279.4, h: 431.8, area: 0.12064492, sold: true }, { id: "fl-a5", label: "148 \xD7 210 mm", w: 148, h: 210, area: 0.03108, sold: false }, { id: "fl-a4", label: "210 \xD7 297 mm", w: 210, h: 297, area: 0.06237, sold: false }], custom: { min: 100, max: 600, maxArea: 0.144 }, products: [{ name: "Flyers", zh: "\u5355\u9875", type: "product", parent: "\u6BCD\u89C4\u5219", url: "/flyers-and-brochures/flyers", blurb: "Flat, unfolded flyers on six papers, from 4 \xD7 6 to 11 \xD7 17 in or a size of your own.", papers: { allow: ["coated-paper-157gsm", "coated-paper-200gsm", "coated-paper-300gsm", "pearl-paper-240gsm", "white-card-250gsm", "fine-ultra-white-300gsm"], default: "coated-paper-157gsm" }, laminations: { allow: ["none", "matte", "gloss", "varnish", "softTouch"], default: "varnish" }, folds: { allow: ["none"], default: "none" }, sizes: { allow: ["fl-4x6", "fl-5x7", "fl-4x9", "fl-5_5x8_5", "fl-8_5x11", "fl-8_5x14", "fl-11x17", "custom"], default: "fl-8_5x11" }, quantities: { allow: [200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 500 } }, { name: "Brochures", zh: "\u6298\u9875", type: "product", parent: "\u6BCD\u89C4\u5219", url: "/flyers-and-brochures/brochures", blurb: "Folded brochures: half fold, tri-fold, Z-fold, gate fold and 4- or 5-panel accordion, on six papers.", papers: { allow: ["coated-paper-157gsm", "coated-paper-200gsm", "coated-paper-300gsm", "pearl-paper-240gsm", "white-card-250gsm", "fine-ultra-white-300gsm"], default: "coated-paper-157gsm" }, laminations: { allow: ["none", "matte", "gloss", "varnish", "softTouch"], default: "varnish" }, folds: { allow: ["half", "z", "tri", "gate", "acc4", "acc5"], default: "tri" }, sizes: { allow: ["fl-8_5x11", "fl-8_5x14", "fl-11x17", "custom"], default: "fl-8_5x11" }, quantities: { allow: [200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 500 } }, { name: "Tri-Fold Brochures", zh: "\u4E09\u6298\u9875", type: "preset", parent: "Brochures", url: "/flyers-and-brochures/tri-fold-brochures", blurb: "The classic three-panel brochure: 8.5 \xD7 11 in, letter-folded.", papers: { allow: ["coated-paper-157gsm", "coated-paper-200gsm", "coated-paper-300gsm", "pearl-paper-240gsm", "white-card-250gsm", "fine-ultra-white-300gsm"], default: "coated-paper-157gsm" }, laminations: { allow: ["none", "matte", "gloss", "varnish", "softTouch"], default: "varnish" }, folds: { allow: ["tri"], default: "tri" }, sizes: { allow: ["fl-8_5x11"], default: "fl-8_5x11" }, quantities: { allow: [200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 500 } }, { name: "Menu Printing", zh: "\u83DC\u5355", type: "preset", parent: "Brochures", url: "/flyers-and-brochures/menu-printing", blurb: "Folded menus for restaurants, caf\xE9s and takeout: half fold, tri-fold or Z-fold.", papers: { allow: ["coated-paper-157gsm", "coated-paper-200gsm", "coated-paper-300gsm", "pearl-paper-240gsm", "white-card-250gsm", "fine-ultra-white-300gsm"], default: "coated-paper-200gsm" }, laminations: { allow: ["none", "matte", "gloss", "varnish", "softTouch"], default: "matte" }, folds: { allow: ["half", "z", "tri"], default: "tri" }, sizes: { allow: ["fl-8_5x11", "fl-8_5x14", "fl-11x17"], default: "fl-8_5x11" }, quantities: { allow: [200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 500 } }, { name: "Wedding Programs", zh: "\u5A5A\u793C\u8282\u76EE\u5355", type: "preset", parent: "Brochures", url: "/flyers-and-brochures/wedding-programs", blurb: "Ceremony programs: 8.5 \xD7 11 in folded in half to 5.5 \xD7 8.5 in.", papers: { allow: ["coated-paper-157gsm", "coated-paper-200gsm", "coated-paper-300gsm", "pearl-paper-240gsm", "white-card-250gsm", "fine-ultra-white-300gsm"], default: "fine-ultra-white-300gsm" }, laminations: { allow: ["none", "matte", "gloss", "varnish", "softTouch"], default: "none" }, folds: { allow: ["half"], default: "half" }, sizes: { allow: ["fl-8_5x11"], default: "fl-8_5x11" }, quantities: { allow: [200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 200 } }, { name: "Rack Cards", zh: "\u5C55\u67B6\u5361", type: "preset", parent: "Flyers", url: "/flyers-and-brochures/rack-cards", blurb: "Tall 4 \xD7 9 in cards for brochure racks, front desks and counters.", papers: { allow: ["coated-paper-300gsm", "white-card-250gsm"], default: "coated-paper-300gsm" }, laminations: { allow: ["none", "matte", "gloss", "varnish", "softTouch"], default: "gloss" }, folds: { allow: ["none"], default: "none" }, sizes: { allow: ["fl-4x9"], default: "fl-4x9" }, quantities: { allow: [200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 500 } }, { name: "Bi-Fold Brochures", zh: "\u5BF9\u6298\u9875", type: "preset", parent: "Brochures", url: "/flyers-and-brochures/bi-fold-brochures", blurb: "Brochures folded once down the middle.", papers: { allow: ["coated-paper-157gsm", "coated-paper-200gsm", "coated-paper-300gsm", "pearl-paper-240gsm", "white-card-250gsm", "fine-ultra-white-300gsm"], default: "coated-paper-157gsm" }, laminations: { allow: ["none", "matte", "gloss", "varnish", "softTouch"], default: "varnish" }, folds: { allow: ["half"], default: "half" }, sizes: { allow: ["fl-8_5x11", "fl-8_5x14", "fl-11x17", "custom"], default: "fl-8_5x11" }, quantities: { allow: [200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 500 } }, { name: "Real Estate Flyers", zh: "\u623F\u4EA7\u5355\u9875", type: "preset", parent: "Flyers", url: "/flyers-and-brochures/real-estate-flyers", blurb: "Letter-size flyers for listings and open houses.", papers: { allow: ["coated-paper-157gsm", "coated-paper-200gsm", "coated-paper-300gsm", "pearl-paper-240gsm", "white-card-250gsm", "fine-ultra-white-300gsm"], default: "coated-paper-157gsm" }, laminations: { allow: ["none", "matte", "gloss", "varnish", "softTouch"], default: "varnish" }, folds: { allow: ["none"], default: "none" }, sizes: { allow: ["fl-8_5x11"], default: "fl-8_5x11" }, quantities: { allow: [200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 500 } }, { name: "Fine Paper Flyers", zh: "\u7279\u79CD\u7EB8\u5355\u9875", type: "preset", parent: "Flyers", url: "/flyers-and-brochures/fine-paper-flyers", blurb: "Flyers on pearl, white card or fine ultra white paper.", papers: { allow: ["pearl-paper-240gsm", "white-card-250gsm", "fine-ultra-white-300gsm"], default: "fine-ultra-white-300gsm" }, laminations: { allow: ["none"], default: "none" }, folds: { allow: ["none"], default: "none" }, sizes: { allow: ["fl-4x6", "fl-5x7", "fl-4x9", "fl-5_5x8_5", "fl-8_5x11", "fl-8_5x14", "fl-11x17", "custom"], default: "fl-8_5x11" }, quantities: { allow: [200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 500 } }], folds: [{ id: "none", name: "No fold", panels: 1, text: "A flat sheet, delivered unfolded." }, { id: "half", name: "Half fold (bi-fold)", panels: 2, text: "Folded once down the middle: 2 panels on each side." }, { id: "tri", name: "Tri-fold (letter fold)", panels: 3, text: "Folded in thirds, one end tucked inside the other: 3 panels on each side." }, { id: "z", name: "Z-fold", panels: 3, text: "Folded in thirds in a zigzag, like a Z: 3 panels on each side." }, { id: "gate", name: "Gate fold", panels: 4, text: "Both ends fold in to meet in the middle, like a pair of doors." }, { id: "acc4", name: "4-panel accordion", panels: 4, text: "Three zigzag folds: 4 panels on each side." }, { id: "acc5", name: "5-panel accordion", panels: 5, text: "Four zigzag folds: 5 panels on each side." }], laminations: [{ id: "none", name: "No coating", text: "The paper as it is, with no film or varnish." }, { id: "matte", name: "Matte lamination", text: "A thin matte film: no glare, softer colour." }, { id: "gloss", name: "Gloss lamination", text: "A thin gloss film: brighter colour with a shine." }, { id: "varnish", name: "Gloss varnish", text: "A clear gloss coat over the print instead of a film." }, { id: "softTouch", name: "Soft-touch lamination", text: "A velvety matte film that feels soft in the hand." }] }, stickers: { bands: { sp10: { name: "Paper", rate: 10, materials: ["128\u514B\u94DC\u7248\u7EB8\u4E0D\u5E72\u80F6", "157\u514B\u94DC\u7248\u7EB8\u4E0D\u5E72\u80F6", "\u827E\u5229\u4E0D\u5E72\u80F6", "\u6D45\u8272\u725B\u76AE\u7EB8\u4E0D\u5E72\u80F6", "\u6DF1\u8272\u725B\u76AE\u7EB8\u4E0D\u5E72\u80F6", "\u4E66\u5199\u7EB8\u4E0D\u5E72\u80F6"] }, sf14: { name: "Textured", rate: 14, materials: ["\u7C73\u767D\u8349\u9999\u7EB8\u4E0D\u5E72\u80F6", "\u7C73\u767D\u6BDB\u68C9\u4E0D\u5E72\u80F6", "\u6DF1\u9EC4\u8349\u9999\u7EB8\u4E0D\u5E72\u80F6", "\u6811\u7EB9\u7EB8\u4E0D\u5E72\u80F6", "\u5E03\u7EB9\u7EB8\u8D85\u767D\u4E0D\u5E72\u80F6", "\u73E0\u5149\u8D85\u767D\u4E0D\u5E72\u80F6", "\u521A\u53E4\u6C34\u7EB9\u8D85\u767D\u4E0D\u5E72\u80F6", "\u7F8E\u7EB9\u7EB8\u4E0D\u5E72\u80F6"] }, sf18: { name: "Gold flake & pearl", rate: 18, materials: ["\u5927\u7EA2\u6D12\u91D1\u4E0D\u5E72\u80F6", "\u7F8E\u7EB9\u6D12\u91D1\u4E0D\u5E72\u80F6", "\u6D41\u91D1\u73E0\u5149\u4E0D\u5E72\u80F6"] }, sc18: { name: "Film", rate: 18, materials: ["\u539A\u5E95PP\u5408\u6210\u7EB8", "5\u4E1D\u900F\u660E", "5\u4E1D\u54D1\u94F6"] } }, coef: { "50": 12, "100": 7, "200": 4.5, "500": 4, "1000": 3.8, "2000": 3.6, "3000": 3.4, "4000": 3.2, "5000": 3 }, materials: [{ zh: "128\u514B\u94DC\u7248\u7EB8\u4E0D\u5E72\u80F6", name: "Coated Paper 128gsm", band: "sp10", rate: 10, laminate: true, warning: "", description: "", id: "m0" }, { zh: "157\u514B\u94DC\u7248\u7EB8\u4E0D\u5E72\u80F6", name: "Coated Paper 157gsm", band: "sp10", rate: 10, laminate: true, warning: "", description: "", id: "m1" }, { zh: "\u827E\u5229\u4E0D\u5E72\u80F6", name: "White Label Paper", band: "sp10", rate: 10, laminate: false, warning: "", description: "", id: "m2" }, { zh: "\u6D45\u8272\u725B\u76AE\u7EB8\u4E0D\u5E72\u80F6", name: "Light Kraft", band: "sp10", rate: 10, laminate: false, warning: "We don\u2019t print white ink, so on kraft, white areas show the brown paper and light colors look darker.", description: "", id: "m3" }, { zh: "\u6DF1\u8272\u725B\u76AE\u7EB8\u4E0D\u5E72\u80F6", name: "Brown Kraft", band: "sp10", rate: 10, laminate: false, warning: "We don\u2019t print white ink, so on kraft, white areas show the brown paper and light colors look darker.", description: "", id: "m4" }, { zh: "\u4E66\u5199\u7EB8\u4E0D\u5E72\u80F6", name: "Writable (uncoated)", band: "sp10", rate: 10, laminate: false, warning: "", description: "Uncoated, so it takes pen and pencil.", id: "m5" }, { zh: "\u7C73\u767D\u8349\u9999\u7EB8\u4E0D\u5E72\u80F6", name: "Off-White Grass Fiber", band: "sf14", rate: 14, laminate: false, warning: "", description: "", id: "m6" }, { zh: "\u7C73\u767D\u6BDB\u68C9\u4E0D\u5E72\u80F6", name: "Off-White Cotton", band: "sf14", rate: 14, laminate: false, warning: "", description: "", id: "m7" }, { zh: "\u6DF1\u9EC4\u8349\u9999\u7EB8\u4E0D\u5E72\u80F6", name: "Dark Yellow Grass Fiber", band: "sf14", rate: 14, laminate: false, warning: "", description: "", id: "m8" }, { zh: "\u6811\u7EB9\u7EB8\u4E0D\u5E72\u80F6", name: "Woodgrain", band: "sf14", rate: 14, laminate: false, warning: "", description: "", id: "m9" }, { zh: "\u5E03\u7EB9\u7EB8\u8D85\u767D\u4E0D\u5E72\u80F6", name: "Linen, Bright White", band: "sf14", rate: 14, laminate: false, warning: "", description: "", id: "m10" }, { zh: "\u73E0\u5149\u8D85\u767D\u4E0D\u5E72\u80F6", name: "Pearl Shimmer, Bright White", band: "sf14", rate: 14, laminate: false, warning: "", description: "", id: "m11" }, { zh: "\u521A\u53E4\u6C34\u7EB9\u8D85\u767D\u4E0D\u5E72\u80F6", name: "Laid, Bright White", band: "sf14", rate: 14, laminate: false, warning: "", description: "", id: "m12" }, { zh: "\u7F8E\u7EB9\u7EB8\u4E0D\u5E72\u80F6", name: "Washi", band: "sf14", rate: 14, laminate: false, warning: "", description: "", id: "m13" }, { zh: "\u5927\u7EA2\u6D12\u91D1\u4E0D\u5E72\u80F6", name: "Red with Gold Flakes", band: "sf18", rate: 18, laminate: false, warning: "", description: "", id: "m14" }, { zh: "\u7F8E\u7EB9\u6D12\u91D1\u4E0D\u5E72\u80F6", name: "Washi with Gold Flakes", band: "sf18", rate: 18, laminate: false, warning: "", description: "", id: "m15" }, { zh: "\u6D41\u91D1\u73E0\u5149\u4E0D\u5E72\u80F6", name: "Gold Shimmer", band: "sf18", rate: 18, laminate: false, warning: "", description: "", id: "m16" }, { zh: "\u539A\u5E95PP\u5408\u6210\u7EB8", name: "White Waterproof (PP)", band: "sc18", rate: 18, laminate: false, warning: "", description: "A thick white plastic (PP) film that resists water and tearing.", id: "m17" }, { zh: "5\u4E1D\u900F\u660E", name: "Clear", band: "sc18", rate: 18, laminate: false, warning: "We don\u2019t print white ink, so on clear and matte silver, white areas show the film and light colors look see-through.", description: "Clear film, 0.05 mm (about 2 mil). No white ink.", id: "m18" }, { zh: "5\u4E1D\u54D1\u94F6", name: "07", band: "sc18", rate: 18, laminate: false, warning: "We don\u2019t print white ink, so on clear and matte silver, white areas show the film and light colors look see-through.", description: "Matte silver film, 0.05 mm (about 2 mil). No white ink.", id: "m19" }], sizes: [{ id: "s1in", label: "1 \xD7 1 in", w: 25.4, h: 25.4, area: 64516e-8, perSheet: 150, sheet: false, shapes: "\u76F4\u89D2 / \u5706\u89D2 / \u5706\u5F62 / \u4EFB\u610F\u5F62\u72B6" }, { id: "s1_5in", label: "1.5 \xD7 1.5 in", w: 38.1, h: 38.1, area: 145161e-8, perSheet: 70, sheet: false, shapes: "\u76F4\u89D2 / \u5706\u89D2 / \u5706\u5F62 / \u4EFB\u610F\u5F62\u72B6" }, { id: "s2in", label: "2 \xD7 2 in", w: 50.8, h: 50.8, area: 258064e-8, perSheet: 40, sheet: false, shapes: "\u76F4\u89D2 / \u5706\u89D2 / \u5706\u5F62 / \u4EFB\u610F\u5F62\u72B6" }, { id: "s2_5in", label: "2.5 \xD7 2.5 in", w: 63.5, h: 63.5, area: 403225e-8, perSheet: 24, sheet: false, shapes: "\u76F4\u89D2 / \u5706\u89D2 / \u5706\u5F62 / \u4EFB\u610F\u5F62\u72B6" }, { id: "s3in", label: "3 \xD7 3 in", w: 76.2, h: 76.2, area: 580644e-8, perSheet: 15, sheet: false, shapes: "\u76F4\u89D2 / \u5706\u89D2 / \u5706\u5F62 / \u4EFB\u610F\u5F62\u72B6" }, { id: "s1x2", label: "1 \xD7 2 in", w: 25.4, h: 50.8, area: 129032e-8, perSheet: 80, sheet: false, shapes: "\u76F4\u89D2 / \u5706\u89D2 / \u4EFB\u610F\u5F62\u72B6" }, { id: "s2x3", label: "2 \xD7 3 in", w: 50.8, h: 76.2, area: 387096e-8, perSheet: 25, sheet: false, shapes: "\u76F4\u89D2 / \u5706\u89D2 / \u4EFB\u610F\u5F62\u72B6" }, { id: "s2x3_5", label: "2 \xD7 3.5 in", w: 50.8, h: 88.9, area: 451612e-8, perSheet: 24, sheet: false, shapes: "\u76F4\u89D2 / \u5706\u89D2 / \u4EFB\u610F\u5F62\u72B6" }, { id: "s3x4", label: "3 \xD7 4 in", w: 76.2, h: 101.6, area: 774192e-8, perSheet: 12, sheet: false, shapes: "\u76F4\u89D2 / \u5706\u89D2 / \u4EFB\u610F\u5F62\u72B6" }, { id: "s4x6", label: "4 \xD7 6 in", w: 101.6, h: 152.4, area: 0.01548384, perSheet: 4, sheet: false, shapes: "\u76F4\u89D2 / \u5706\u89D2 / \u4EFB\u610F\u5F62\u72B6" }, { id: "sheet-a6", label: "A6 sheet", w: 105, h: 148, area: 0.01554, perSheet: 8, sheet: true, shapes: "\u4EFB\u610F\u5F62\u72B6" }, { id: "sheet-4x6", label: "4 \xD7 6 sheet", w: 101.6, h: 152.4, area: 0.01548384, perSheet: 4, sheet: true, shapes: "\u4EFB\u610F\u5F62\u72B6" }, { id: "sheet-5x7", label: "5 \xD7 7 sheet", w: 127, h: 177.8, area: 0.0225806, perSheet: 4, sheet: true, shapes: "\u4EFB\u610F\u5F62\u72B6" }, { id: "sheet-a5", label: "A5 sheet", w: 148, h: 210, area: 0.03108, perSheet: 4, sheet: true, shapes: "\u4EFB\u610F\u5F62\u72B6" }], custom: { minW: 18, minH: 18, maxW: 430, maxH: 301 }, products: [{ name: "Paper Stickers", zh: "\u666E\u901A\u7EB8", type: "product", parent: "\u6BCD\u89C4\u5219", url: "/stickers-and-labels/paper", blurb: "", variants: { allow: ["sp10"], default: "sp10" }, materials: { allow: ["m0", "m1", "m2", "m3", "m4", "m5"], default: "m1" }, shapes: { allow: ["square", "rounded", "circle", "custom"], default: "circle" }, sizes: { allow: ["s1in", "s1_5in", "s2in", "s2_5in", "s3in", "s1x2", "s2x3", "s2x3_5", "s3x4", "s4x6", "sheet-a6", "sheet-4x6", "sheet-5x7", "sheet-a5", "custom"], default: "s2in" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 100 }, laminations: { allow: ["none", "gloss", "matte", "sparkle"], default: "none" }, delivery: { allow: ["single", "mixed"], default: "single" } }, { name: "Fine Paper Stickers", zh: "\u7CBE\u54C1\u7EB8", type: "product", parent: "\u6BCD\u89C4\u5219", url: "/stickers-and-labels/fine-paper", blurb: "Textured, gold-flake and shimmer papers for weddings, candles, wine and gift packaging.", variants: { allow: ["sf14", "sf18"], default: "sf14" }, materials: { allow: ["m6", "m7", "m8", "m9", "m10", "m11", "m12", "m13", "m14", "m15", "m16"], default: "m7" }, shapes: { allow: ["square", "rounded", "circle", "custom"], default: "circle" }, sizes: { allow: ["s1in", "s1_5in", "s2in", "s2_5in", "s3in", "s1x2", "s2x3", "s2x3_5", "s3x4", "s4x6", "sheet-a6", "sheet-4x6", "sheet-5x7", "sheet-a5", "custom"], default: "s2in" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 100 }, laminations: { allow: ["none"], default: "none" }, delivery: { allow: ["single", "mixed"], default: "single" } }, { name: "Clear & Waterproof Stickers", zh: "\u8584\u819C", type: "product", parent: "\u6BCD\u89C4\u5219", url: "/stickers-and-labels/clear-waterproof", blurb: "Clear, matte silver and white plastic films for bottles, jars and cosmetics.", variants: { allow: ["sc18"], default: "sc18" }, materials: { allow: ["m17", "m18", "m19"], default: "m17" }, shapes: { allow: ["square", "rounded", "circle", "custom"], default: "square" }, sizes: { allow: ["s1in", "s1_5in", "s2in", "s2_5in", "s3in", "s1x2", "s2x3", "s2x3_5", "s3x4", "s4x6", "sheet-a6", "sheet-4x6", "sheet-5x7", "sheet-a5", "custom"], default: "s2x3" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 100 }, laminations: { allow: ["none", "gloss", "matte", "sparkle"], default: "none" }, delivery: { allow: ["single", "mixed"], default: "single" } }, { name: "Custom Sticker Sheets", zh: "\u8D34\u7EB8\u9875", type: "preset", parent: "Paper Stickers", url: "/stickers-and-labels/custom-sticker-sheets", blurb: "", variants: { allow: ["sp10"], default: "sp10" }, materials: { allow: ["m0", "m1", "m2", "m3", "m4", "m5"], default: "m1" }, shapes: { allow: ["custom"], default: "custom" }, sizes: { allow: ["sheet-a6", "sheet-4x6", "sheet-5x7", "sheet-a5"], default: "sheet-a6" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 50 }, laminations: { allow: ["none", "gloss", "matte", "sparkle"], default: "none" }, delivery: { allow: ["mixed"], default: "mixed" } }, { name: "Return Address Labels", zh: "\u56DE\u90AE\u5730\u5740\u6807\u7B7E", type: "preset", parent: "Paper Stickers", url: "/stickers-and-labels/return-address-labels", blurb: "Small rectangle labels with your name and return address.", variants: { allow: ["sp10"], default: "sp10" }, materials: { allow: ["m0", "m1", "m2", "m3", "m4", "m5"], default: "m1" }, shapes: { allow: ["square", "rounded"], default: "square" }, sizes: { allow: ["s1x2", "custom"], default: "s1x2" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 200 }, laminations: { allow: ["none", "gloss", "matte", "sparkle"], default: "none" }, delivery: { allow: ["single"], default: "single" } }, { name: "Logo Stickers", zh: "Logo \u8D34\u7EB8", type: "preset", parent: "Paper Stickers", url: "/stickers-and-labels/logo-stickers", blurb: "Round and square stickers with your logo, for packaging and giveaways.", variants: { allow: ["sp10"], default: "sp10" }, materials: { allow: ["m0", "m1", "m2", "m3", "m4", "m5"], default: "m1" }, shapes: { allow: ["square", "rounded", "circle"], default: "circle" }, sizes: { allow: ["s1in", "s1_5in", "s2in", "s2_5in", "s3in", "custom"], default: "s2in" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 100 }, laminations: { allow: ["none", "gloss", "matte", "sparkle"], default: "none" }, delivery: { allow: ["single", "mixed"], default: "single" } }, { name: "Thank You Stickers", zh: "\u611F\u8C22\u8D34", type: "preset", parent: "Paper Stickers", url: "/stickers-and-labels/thank-you-stickers", blurb: "Round thank-you stickers to seal orders, mailers and gift bags.", variants: { allow: ["sp10"], default: "sp10" }, materials: { allow: ["m0", "m1", "m2", "m3", "m4", "m5"], default: "m1" }, shapes: { allow: ["circle"], default: "circle" }, sizes: { allow: ["s1in", "s1_5in", "s2in", "s2_5in", "s3in"], default: "s1_5in" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 100 }, laminations: { allow: ["none", "gloss", "matte", "sparkle"], default: "none" }, delivery: { allow: ["single", "mixed"], default: "single" } }, { name: "Circle Stickers", zh: "\u5706\u5F62\u8D34\u7EB8", type: "preset", parent: "Paper Stickers", url: "/stickers-and-labels/circle-stickers", blurb: "Round paper stickers from 1 to 3 inches across, or any size you need.", variants: { allow: ["sp10"], default: "sp10" }, materials: { allow: ["m0", "m1", "m2", "m3", "m4", "m5"], default: "m1" }, shapes: { allow: ["circle"], default: "circle" }, sizes: { allow: ["s1in", "s1_5in", "s2in", "s2_5in", "s3in", "custom"], default: "s2in" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 100 }, laminations: { allow: ["none", "gloss", "matte", "sparkle"], default: "none" }, delivery: { allow: ["single", "mixed"], default: "single" } }, { name: "Clear Labels", zh: "\u900F\u660E\u6807\u7B7E", type: "preset", parent: "Clear & Waterproof Stickers", url: "/stickers-and-labels/clear-labels", blurb: "Clear film labels that let the jar or bottle show through.", variants: { allow: ["sc18"], default: "sc18" }, materials: { allow: ["m18"], default: "m18" }, shapes: { allow: ["square", "rounded", "circle", "custom"], default: "square" }, sizes: { allow: ["s1in", "s1_5in", "s2in", "s2_5in", "s3in", "s1x2", "s2x3", "s2x3_5", "s3x4", "s4x6", "sheet-a6", "sheet-4x6", "sheet-5x7", "sheet-a5", "custom"], default: "s2x3" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 100 }, laminations: { allow: ["none", "gloss", "matte", "sparkle"], default: "none" }, delivery: { allow: ["single", "mixed"], default: "single" } }, { name: "Envelope Seals", zh: "\u4FE1\u5C01\u5C01\u53E3\u8D34", type: "preset", parent: "Fine Paper Stickers", url: "/stickers-and-labels/envelope-seals", blurb: "Round gold-flake and shimmer seals for wedding invitations and letters.", variants: { allow: ["sf18"], default: "sf18" }, materials: { allow: ["m14", "m15", "m16"], default: "m15" }, shapes: { allow: ["circle"], default: "circle" }, sizes: { allow: ["s1in", "s1_5in", "s2in", "custom"], default: "s1_5in" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 100 }, laminations: { allow: ["none"], default: "none" }, delivery: { allow: ["single", "mixed"], default: "single" } }, { name: "Candle & Wine Labels", zh: "\u8721\u70DB / \u9152\u6807", type: "preset", parent: "Fine Paper Stickers", url: "/stickers-and-labels/candle-wine-labels", blurb: "Textured paper labels for candles, wine and spirits.", variants: { allow: ["sf14"], default: "sf14" }, materials: { allow: ["m6", "m7", "m8", "m9", "m10", "m11", "m12", "m13"], default: "m7" }, shapes: { allow: ["square", "rounded"], default: "square" }, sizes: { allow: ["s2x3", "s2x3_5", "s3x4", "s4x6", "custom"], default: "s3x4" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 100 }, laminations: { allow: ["none"], default: "none" }, delivery: { allow: ["single", "mixed"], default: "single" } }, { name: "Waterproof Labels", zh: "\u9632\u6C34\u6807\u7B7E", type: "preset", parent: "Clear & Waterproof Stickers", url: "/stickers-and-labels/waterproof-labels", blurb: "White plastic (PP) labels that resist water.", variants: { allow: ["sc18"], default: "sc18" }, materials: { allow: ["m17"], default: "m17" }, shapes: { allow: ["square", "rounded", "circle", "custom"], default: "square" }, sizes: { allow: ["s1in", "s1_5in", "s2in", "s2_5in", "s3in", "s1x2", "s2x3", "s2x3_5", "s3x4", "s4x6", "sheet-a6", "sheet-4x6", "sheet-5x7", "sheet-a5", "custom"], default: "s2x3" }, quantities: { allow: [50, 100, 200, 500, 1e3, 2e3, 3e3, 4e3, 5e3], default: 100 }, laminations: { allow: ["none", "gloss", "matte", "sparkle"], default: "none" }, delivery: { allow: ["single", "mixed"], default: "single" } }] }, sleeves: { name: "Card Sleeves, Envelopes & Invitations", zh: "\u5361\u5957\u4FE1\u5C01\u9080\u8BF7\u51FD", products: [{ id: "card-sleeves", name: "Card Sleeves", zh: "\u5361\u5957", blurb: "Custom card sleeves and pocket folders with custom shape or arched notch.", image: "card-sleeves.png", minimum: "To confirm", lead: "To confirm", options: ["Custom size", "Custom shape", "Paper stock", "Print sides", "Finishes"], priceNote: "Priced at proof / \u6821\u6837\u65F6\u62A5\u4EF7." }, { id: "pocket-folders", name: "Pocket Folders", zh: "\u53E3\u888B\u6587\u4EF6\u5939", blurb: "Presentation and pocket folders with custom pockets and die-cut shapes.", image: "pocket-folders.png", minimum: "To confirm", lead: "To confirm", options: ["Custom size", "Custom shape", "Paper stock", "Print sides", "Finishes"], priceNote: "Priced at proof / \u6821\u6837\u65F6\u62A5\u4EF7." }, { id: "custom-envelopes", name: "Custom Envelopes", zh: "\u5B9A\u5236\u4FE1\u5C01", blurb: "Custom envelopes with printed or plain liners and optional seal details.", image: "custom-envelopes.png", minimum: "To confirm", lead: "To confirm", options: ["Custom size", "Custom shape", "Paper stock", "Print sides", "Finishes"], priceNote: "Priced at proof / \u6821\u6837\u65F6\u62A5\u4EF7." }, { id: "invitation-suites", name: "Invitation Suites", zh: "\u9080\u8BF7\u51FD\u5957\u88C5", blurb: "Coordinated invitation card, sleeve, envelope and seal sets.", image: "invitation-suites.png", minimum: "To confirm", lead: "To confirm", options: ["Custom size", "Custom shape", "Paper stock", "Print sides", "Finishes"], priceNote: "Priced at proof / \u6821\u6837\u65F6\u62A5\u4EF7." }, { id: "embossed-foil-sleeves", name: "Embossed & Foil Sleeves", zh: "\u538B\u51F9\u51F8\u4E0E\u70EB\u91D1\u5361\u5957", blurb: "Premium sleeves with embossed, debossed or foil details.", image: "embossed-foil-sleeves.png", minimum: "To confirm", lead: "To confirm", options: ["Custom size", "Custom shape", "Paper stock", "Print sides", "Finishes"], priceNote: "Priced at proof / \u6821\u6837\u65F6\u62A5\u4EF7." }, { id: "gift-card-sleeves", name: "Gift Card Sleeves", zh: "\u793C\u54C1\u5361\u5957", blurb: "Gift card sleeves with optional ribbon closure and custom finishing.", image: "gift-card-sleeves.png", minimum: "To confirm", lead: "To confirm", options: ["Custom size", "Custom shape", "Paper stock", "Print sides", "Finishes"], priceNote: "Priced at proof / \u6821\u6837\u65F6\u62A5\u4EF7." }, { id: "wedding-invitations", name: "Wedding Invitations & Save the Dates", zh: "\u5A5A\u793C\u9080\u8BF7\u51FD\u4E0E Save the Date", blurb: "Wedding invitations and Save the Date cards with coordinated paper, envelopes, sleeves and finishing.", image: "wedding-save-date-01.webp", minimum: "To confirm", lead: "To confirm", options: ["Custom size", "Custom shape", "Paper stock", "Print sides", "Finishes"], priceNote: "Priced at proof / \u6821\u6837\u65F6\u62A5\u4EF7." }] }, finishText: { hotFoil: { name: "Hot foil", text: "Metallic foil pressed in with heat. Choose one or more of 12 foil colours.", perSide: true }, coldFoil: { name: "Cold foil", text: "Foil applied during printing, so it can be printed over in colour.", perSide: true }, raisedUV: { name: "Raised spot UV", text: "A clear, glossy layer you can feel, on just the parts you choose.", perSide: true }, flatUV: { name: "Flat spot UV", text: "A flat, clear gloss on just the parts you choose.", perSide: false }, rounded: { name: "Rounded corners", text: "Rounded instead of square corners.", perSide: false }, paintedEdges: { name: "Painted edges", text: "Colour on the four edges of the card.", perSide: false }, spot: { name: "Letterpress ink colour", text: "One hand-mixed Pantone ink, pressed into the cotton.", perSide: false }, flood: { name: "Full-bleed flood", text: "Ink across the whole side.", perSide: true }, deboss: { name: "Blind deboss", text: "Your design pressed into the paper, with or without ink.", perSide: true }, emboss: { name: "Emboss", text: "Your design raised up from the paper.", perSide: true }, doming: { name: "Doming (resin)", text: "A raised, clear resin dome over a small area.", perSide: true }, dieCut: { name: "Die-cut shape", text: "Cut to a custom outline instead of a rectangle.", perSide: false }, laserCut: { name: "Laser cut-out", text: "Fine cut-out details through the card.", perSide: false }, duplex: { name: "Duplex (two layers)", text: "Two sheets bonded together for extra thickness, or a colour between them.", perSide: false }, laserNumber: { name: "Laser numbering", text: "A unique laser-marked number on every card.", perSide: true }, printNumber: { name: "Printed numbering", text: "A unique printed number on every card, such as a member ID.", perSide: true }, screenNumber: { name: "Screen-printed numbering", text: "A unique screen-printed number on every card.", perSide: true }, engrave: { name: "Laser engraving", text: "Your design engraved into the metal.", perSide: false }, colorPrint: { name: "Full-colour print", text: "Full colour printed on the metal surface.", perSide: true }, colorFill: { name: "Colour fill", text: "A solid ink colour on the metal surface.", perSide: true }, nfc: { name: "NFC chip", text: "A tap-to-share NFC chip inside the card.", perSide: false }, clearCoat: { name: "Protective clear coat", text: "A clear coat that protects the printed metal surface.", perSide: true }, etch: { name: "Etching", text: "Design etched into the metal for a fine, recessed texture.", perSide: true }, shape: { name: "Custom shape", text: "Cut to a custom outline.", perSide: false }, backPrint: { name: "Print on the back", text: "Print the second side.", perSide: false } } };

// public/shop/settings.json
var settings_default = { _readme: "Owner settings. Cotton carts use the store's weight-based shipping estimate. Other carts retain configured free-shipping thresholds or zones[].rates, otherwise using the published store tariff. payments.stripe=true only after STRIPE_SECRET_KEY is added in Cloudflare (see README-FOR-AI.md).", currency: "USD", taxNote: "Not added by us", payments: { stripe: false }, shipping: { enabled: false, freeOver: null, zones: [{ name: "United States", countries: ["US"], rates: { standard: null, express: null }, days: { standard: "6\u201310", express: "3\u20135" } }, { name: "Canada, UK, EU, Australia", countries: ["CA", "GB", "IE", "DE", "FR", "NL", "BE", "ES", "IT", "SE", "DK", "FI", "AT", "PT", "PL", "AU", "NZ", "CH", "NO"], rates: { standard: null, express: null }, days: { standard: "7\u201312", express: "3\u20136" } }, { name: "Rest of world", countries: ["*"], rates: { standard: null, express: null }, days: { standard: "8\u201315", express: "4\u20137" } }] }, countries: [{ code: "US", name: "United States" }, { code: "CA", name: "Canada" }, { code: "GB", name: "United Kingdom" }, { code: "AU", name: "Australia" }, { code: "NZ", name: "New Zealand" }, { code: "IE", name: "Ireland" }, { code: "DE", name: "Germany" }, { code: "FR", name: "France" }, { code: "NL", name: "Netherlands" }, { code: "BE", name: "Belgium" }, { code: "ES", name: "Spain" }, { code: "IT", name: "Italy" }, { code: "PT", name: "Portugal" }, { code: "AT", name: "Austria" }, { code: "CH", name: "Switzerland" }, { code: "SE", name: "Sweden" }, { code: "NO", name: "Norway" }, { code: "DK", name: "Denmark" }, { code: "FI", name: "Finland" }, { code: "PL", name: "Poland" }, { code: "SG", name: "Singapore" }, { code: "HK", name: "Hong Kong" }, { code: "JP", name: "Japan" }, { code: "KR", name: "South Korea" }, { code: "AE", name: "United Arab Emirates" }, { code: "SA", name: "Saudi Arabia" }, { code: "IL", name: "Israel" }, { code: "MX", name: "Mexico" }, { code: "BR", name: "Brazil" }, { code: "ZA", name: "South Africa" }, { code: "MY", name: "Malaysia" }, { code: "TH", name: "Thailand" }, { code: "VN", name: "Vietnam" }, { code: "PH", name: "Philippines" }, { code: "IN", name: "India" }, { code: "OTHER", name: "Other country (tell us in the notes)" }] };

// server/private-pricing/cotton-pricing.js
(() => {
  const quantities = [50, 100, 200, 500, 1e3, 2e3, 3e3, 4e3, 5e3];
  const tiers = /* @__PURE__ */ __name((values) => Object.fromEntries(quantities.map((q, i) => [q, values[i]])), "tiers");
  const light = tiers([0.5542, 0.2916, 0.175, 0.14582, 0.1225, 0.11958, 0.116666666666667, 0.11375, 0.110832]);
  const heavy = tiers([0.6333333333, 0.3333333333, 0.2, 0.1666666667, 0.14, 0.1366666667, 0.1333333333, 0.13, 0.1266666667]);
  const craft = tiers([1, 0.5, 0.25, 0.2, 0.18, 0.175, 0.17, 0.165, 0.16]);
  const foil = tiers([0.3958, 0.2083, 0.125, 0.1042, 0.0875, 0.0854, 0.0833, 0.0813, 0.0792]);
  const flood = tiers([0.475, 0.25, 0.15, 0.125, 0.105, 0.1025, 0.1, 0.0975, 0.095]);
  const spot = tiers([0.3166666667, 0.1666666667, 0.1, 0.0833333333, 0.07, 0.0683333333, 0.0666666667, 0.065, 0.0633333333]);
  const rounded = tiers([0.14, 0.07, 0.035, 0.03, 0.028, 0.026, 0.022, 0.021, 0.02]);
  const papers = { w300: light, m360: light, w450: light, m530: heavy, s700: heavy };
  const aliases = { w300: "w300", m360: "m360", w450: "w450", m530: "m530", s700: "s700" };
  const finishes = { spot, flood, foil, deboss: foil, emboss: craft, doming: flood, diecut: craft, laser: craft, edge: craft, duplex: craft, rounded };
  const unit = /* @__PURE__ */ __name((table2, qty) => table2?.[qty] ?? null, "unit");
  globalThis.LacqueraCottonPricing = {
    markup: 1.12,
    base: /* @__PURE__ */ __name((paper, qty) => unit(papers[aliases[paper] || paper], qty), "base"),
    finish: /* @__PURE__ */ __name((id, qty) => unit(finishes[id], qty), "finish")
  };
})();

// public/shop/design-quantities.mjs
function designQuantities(selection, quantityKey = "qty") {
  const rows = selection?.designQuantities;
  if (rows === void 0) return null;
  if (!Array.isArray(rows) || !rows.length || rows.length > 50 || rows.some((quantity) => !Number.isSafeInteger(quantity) || quantity <= 0))
    throw Error("Enter between 1 and 50 designs with positive whole quantities.");
  const total = rows.reduce((sum, quantity) => sum + quantity, 0);
  if (!Number.isSafeInteger(total) || Number(selection[quantityKey]) !== total || Number(selection.designs) !== rows.length)
    throw Error("The total quantity and number of designs must match the design quantities.");
  return [...rows];
}
__name(designQuantities, "designQuantities");
function designUnit(id = "", language = "en") {
  const key = id === "sample-kit" || id.includes("suites") || id === "wedding-invitations" ? "sets" : id === "sticker-sheets" ? "sheets" : /sticker|label|seals/.test(id) ? "stickers" : id.includes("brochure") ? "brochures" : id.includes("envelope") ? "envelopes" : id.includes("folder") ? "folders" : id.includes("sleeve") ? "sleeves" : /flyer|menu|program/.test(id) ? "copies" : "cards";
  return language.startsWith("zh") ? { sets: "\u5957", sheets: "\u5F20", stickers: "\u679A", brochures: "\u518C", envelopes: "\u5C01", folders: "\u4E2A", sleeves: "\u4E2A", copies: "\u4EFD", cards: "\u5F20" }[key] : language.startsWith("fr") ? { sets: "ensembles", sheets: "feuilles", stickers: "autocollants", brochures: "brochures", envelopes: "enveloppes", folders: "chemises", sleeves: "\xE9tuis", copies: "exemplaires", cards: "cartes" }[key] : key;
}
__name(designUnit, "designUnit");
function designSummary(rows, language = "en", unit = "items") {
  const zh = language === "zh-CN";
  return rows.map((quantity, index) => `${zh ? "\u6B3E\u5F0F" : "Design"} ${index + 1}: ${quantity} ${unit}`).join(" \xB7 ");
}
__name(designSummary, "designSummary");

// server/private-pricing/pricing.mjs
var round2 = /* @__PURE__ */ __name((n) => Math.round((n + Number.EPSILON) * 100) / 100, "round2");
var legacyFoils = [
  "Black Gold",
  "Blue Gold",
  "Bright Gold",
  "Bright Silver",
  "Green Gold",
  "Matte Gold",
  "Matte Silver",
  "Red Gold",
  "Rose Gold",
  "Aged Gold",
  "Muted Purple Gold",
  "Laser Silver"
];
function canonicalSelection(id, selection) {
  const sel = structuredClone(selection);
  if (!sel || typeof sel !== "object" || Array.isArray(sel)) return sel;
  const foil = /* @__PURE__ */ __name((name) => legacyFoils.includes(name) ? String(legacyFoils.indexOf(name) + 1).padStart(2, "0") : name, "foil");
  const hot = sel.finishes?.hotFoil;
  if (hot?.colourNames) hot.colourNames = hot.colourNames.map(foil);
  if (hot?.pvcColours) hot.pvcColours = hot.pvcColours.map((colour) => ({ ...colour, name: foil(colour.name) }));
  if (id === "bc-cotton") {
    const colors = String(sel.variant).startsWith("w") ? ["White", "Light Tan", "Espresso", "Black"] : String(sel.variant).startsWith("m") ? ["Beige", "Cream White", "Earth Gray", "Navy", "Teal", "Black"] : ["White", "Bright Red", "Navy", "Charcoal", "Denim Blue", "Black"];
    if (colors.includes(sel.surface)) sel.surface = String(colors.indexOf(sel.surface) + 1).padStart(2, "0");
  }
  return sel;
}
__name(canonicalSelection, "canonicalSelection");
var PRODUCTS = {
  "sample-kit": { engine: "sample", name: "Free Sample Kit", short: "Sample Kit", category: "samples", path: "/sample-kit/" },
  "bc-laminated": { engine: "bc", line: "laminated", name: "Laminated Paper Business Cards", short: "Laminated Paper", category: "business-cards", path: "/business-cards/laminated-paper/" },
  "bc-fine": { engine: "bc", line: "fine", name: "Fine Paper Business Cards", short: "Fine Paper", category: "business-cards", path: "/business-cards/fine-paper/" },
  "bc-cotton": { engine: "bc", line: "cotton", name: "Cotton Letterpress Business Cards", short: "Cotton Letterpress", category: "business-cards", path: "/business-cards/cotton-letterpress/" },
  "bc-pvc": { engine: "bc", line: "pvc", name: "Plastic PVC Business Cards", short: "Plastic PVC", category: "business-cards", path: "/business-cards/pvc/" },
  "bc-metal": { engine: "bc", line: "metal", name: "Metal Business Cards", short: "Metal", category: "business-cards", path: "/business-cards/metal/" },
  "card-laminated": { engine: "card", preset: "Laminated Paper", name: "Laminated Cards & Postcards", short: "Laminated Paper Cards", category: "cards-and-postcards", path: "/cards-and-postcards/laminated-paper/" },
  "card-fine": { engine: "card", preset: "Fine Paper", name: "Fine Paper Cards", short: "Fine Paper Cards", category: "cards-and-postcards", path: "/cards-and-postcards/fine-paper/" },
  "postcards": { engine: "card", preset: "Postcards", name: "Postcards", short: "Postcards", category: "cards-and-postcards", path: "/cards-and-postcards/postcards/" },
  "invitations": { engine: "card", preset: "Invitations", name: "Invitation Cards", short: "Invitations", category: "cards-and-postcards", path: "/cards-and-postcards/invitations/" },
  "thank-you-cards": { engine: "card", preset: "Thank-you Cards", name: "Thank You Cards", short: "Thank-you Cards", category: "cards-and-postcards", path: "/cards-and-postcards/thank-you-cards/" },
  "flyers": { engine: "flyer", preset: "Flyers", name: "Flyers", short: "Flyers", category: "flyers-and-brochures", path: "/flyers-and-brochures/flyers/" },
  "brochures": { engine: "flyer", preset: "Brochures", name: "Brochures", short: "Brochures", category: "flyers-and-brochures", path: "/flyers-and-brochures/brochures/" },
  "tri-fold-brochures": { engine: "flyer", preset: "Tri-Fold Brochures", name: "Tri-Fold Brochures", short: "Tri-Fold Brochures", category: "flyers-and-brochures", path: "/flyers-and-brochures/tri-fold-brochures/" },
  "bi-fold-brochures": { engine: "flyer", preset: "Bi-Fold Brochures", name: "Bi-Fold Brochures", short: "Bi-Fold Brochures", category: "flyers-and-brochures", path: "/flyers-and-brochures/bi-fold-brochures/" },
  "menu-printing": { engine: "flyer", preset: "Menu Printing", name: "Menu Printing", short: "Menus", category: "flyers-and-brochures", path: "/flyers-and-brochures/menu-printing/" },
  "wedding-programs": { engine: "flyer", preset: "Wedding Programs", name: "Wedding Programs", short: "Wedding Programs", category: "flyers-and-brochures", path: "/flyers-and-brochures/wedding-programs/" },
  "rack-cards": { engine: "flyer", preset: "Rack Cards", name: "Rack Cards", short: "Rack Cards", category: "flyers-and-brochures", path: "/flyers-and-brochures/rack-cards/" },
  "real-estate-flyers": { engine: "flyer", preset: "Real Estate Flyers", name: "Real Estate Flyers", short: "Real Estate Flyers", category: "flyers-and-brochures", path: "/flyers-and-brochures/real-estate-flyers/" },
  "fine-paper-flyers": { engine: "flyer", preset: "Fine Paper Flyers", name: "Fine Paper Flyers", short: "Fine Paper Flyers", category: "flyers-and-brochures", path: "/flyers-and-brochures/fine-paper-flyers/" },
  "paper-stickers": { engine: "sticker", preset: "Paper Stickers", name: "Paper Stickers", short: "Paper Stickers", category: "stickers-and-labels", path: "/stickers-and-labels/paper/" },
  "fine-paper-stickers": { engine: "sticker", preset: "Fine Paper Stickers", name: "Fine Paper Stickers", short: "Fine Paper Stickers", category: "stickers-and-labels", path: "/stickers-and-labels/fine-paper/" },
  "clear-waterproof-stickers": { engine: "sticker", preset: "Clear & Waterproof Stickers", name: "Clear & Waterproof Stickers", short: "Clear & Waterproof", category: "stickers-and-labels", path: "/stickers-and-labels/clear-waterproof/" },
  "sticker-sheets": { engine: "sticker", preset: "Custom Sticker Sheets", name: "Custom Sticker Sheets", short: "Sticker Sheets", category: "stickers-and-labels", path: "/stickers-and-labels/custom-sticker-sheets/" },
  "return-address-labels": { engine: "sticker", preset: "Return Address Labels", name: "Return Address Labels", short: "Return Address Labels", category: "stickers-and-labels", path: "/stickers-and-labels/return-address-labels/" },
  "logo-stickers": { engine: "sticker", preset: "Logo Stickers", name: "Logo Stickers", short: "Logo Stickers", category: "stickers-and-labels", path: "/stickers-and-labels/logo-stickers/" },
  "thank-you-stickers": { engine: "sticker", preset: "Thank You Stickers", name: "Thank You Stickers", short: "Thank You Stickers", category: "stickers-and-labels", path: "/stickers-and-labels/thank-you-stickers/" },
  "circle-stickers": { engine: "sticker", preset: "Circle Stickers", name: "Circle Stickers", short: "Circle Stickers", category: "stickers-and-labels", path: "/stickers-and-labels/circle-stickers/" },
  "clear-labels": { engine: "sticker", preset: "Clear Labels", name: "Clear Labels", short: "Clear Labels", category: "stickers-and-labels", path: "/stickers-and-labels/clear-labels/" },
  "envelope-seals": { engine: "sticker", preset: "Envelope Seals", name: "Envelope Seal Stickers", short: "Envelope Seals", category: "stickers-and-labels", path: "/stickers-and-labels/envelope-seals/" },
  "candle-wine-labels": { engine: "sticker", preset: "Candle & Wine Labels", name: "Candle & Wine Labels", short: "Candle & Wine Labels", category: "stickers-and-labels", path: "/stickers-and-labels/candle-wine-labels/" },
  "waterproof-labels": { engine: "sticker", preset: "Waterproof Labels", name: "Waterproof Labels", short: "Waterproof Labels", category: "stickers-and-labels", path: "/stickers-and-labels/waterproof-labels/" },
  "card-sleeves": { engine: "sleeve", name: "Card Sleeves", short: "Card Sleeves", category: "sleeves-envelopes-invitations", path: "/sleeves-envelopes-invitations/card-sleeves/" },
  "pocket-folders": { engine: "sleeve", name: "Pocket Folders", short: "Pocket Folders", category: "sleeves-envelopes-invitations", path: "/sleeves-envelopes-invitations/pocket-folders/" },
  "custom-envelopes": { engine: "sleeve", name: "Custom Envelopes", short: "Custom Envelopes", category: "sleeves-envelopes-invitations", path: "/sleeves-envelopes-invitations/custom-envelopes/" },
  "invitation-suites": { engine: "sleeve", name: "Invitation Suites", short: "Invitation Suites", category: "sleeves-envelopes-invitations", path: "/sleeves-envelopes-invitations/invitation-suites/" },
  "embossed-foil-sleeves": { engine: "sleeve", name: "Embossed & Foil Sleeves", short: "Embossed & Foil Sleeves", category: "sleeves-envelopes-invitations", path: "/sleeves-envelopes-invitations/embossed-foil-sleeves/" },
  "gift-card-sleeves": { engine: "sleeve", name: "Gift Card Sleeves", short: "Gift Card Sleeves", category: "sleeves-envelopes-invitations", path: "/sleeves-envelopes-invitations/gift-card-sleeves/" },
  "wedding-invitations": { engine: "sleeve", name: "Wedding Invitations & Save the Dates", short: "Wedding Invitations & Save the Dates", category: "sleeves-envelopes-invitations", path: "/sleeves-envelopes-invitations/wedding-invitations/" }
};
var SURFACES = {
  laminated: /* @__PURE__ */ __name((v2) => v2 === "c300" ? ["Gloss", "Matte"] : ["Matte", "Gloss", "Sparkle", "Soft-touch"], "laminated"),
  fine: /* @__PURE__ */ __name((v2, c2) => c2.businessCards.fine.variants.find((x) => x.id === v2).surface.replace(/^纸：/, "").split("\u3001").map((s) => s.trim()), "fine"),
  cotton: /* @__PURE__ */ __name((v2, c2) => c2.businessCards.cotton.variants.find((x) => x.id === v2).colours || (c2.businessCards.cotton.variants.find((x) => x.id === v2).surface.split("\u989C\u8272\uFF1A")[1] || "").split("\u3001").map((s) => s.trim()), "cotton"),
  pvc: /* @__PURE__ */ __name(() => ["Frosted", "Matte", "Gloss"], "pvc"),
  metal: /* @__PURE__ */ __name((v2) => v2 === "m03" ? ["Brushed", "Frosted", "Matte", "Mirror"] : ["Frosted", "Matte", "Mirror"], "metal")
};
function cleanLead(t) {
  const s = String(t || "").replace(/个工作日|工作日/g, "").replace(/\s+/g, " ").trim();
  const m = s.match(/^([\d–-]+)\s*[，,]?\s*(?:加工艺\s*([\d–-]+))?/);
  if (!m) return s;
  return m[1].replace("-", "\u2013") + " days" + (m[2] ? ` (${m[2].replace("-", "\u2013")} with finishes)` : "");
}
__name(cleanLead, "cleanLead");
var BC_SIZES = {
  std: "3.5 \xD7 2 in (US standard)",
  sq: "2.56 \xD7 2.56 in (square)",
  pvc: "85.5 \xD7 54 mm (credit-card size)",
  metal: ["89 \xD7 51 mm", "85 \xD7 54 mm", "80 \xD7 50 mm"]
};
function preset(catalog, p2) {
  const book = { card: catalog.cards, flyer: catalog.flyers, sticker: catalog.stickers }[p2.engine];
  return book.products.find((x) => x.name === p2.preset);
}
__name(preset, "preset");
function options(catalog, id, sel) {
  const p2 = PRODUCTS[id];
  if (p2.engine === "sample") return { quantities: [1] };
  if (p2.engine === "sleeve") return sleeveOptions(catalog, p2, sel);
  if (p2.engine === "bc") return bcOptions(catalog, p2, sel);
  if (p2.engine === "card") return cardOptions(catalog, p2, sel);
  if (p2.engine === "flyer") return flyerOptions(catalog, p2, sel);
  return stickerOptions(catalog, p2, sel);
}
__name(options, "options");
function bcOptions(c2, p2, sel) {
  const line = c2.businessCards[p2.line];
  const v2 = line.variants.find((x) => x.id === sel.variant) || line.variants[0];
  const finishes = Object.entries(line.availability).filter(([f2]) => !["spot", "rounded", "backPrint"].includes(f2) && !(p2.line === "cotton" && f2 === "flood")).map(([f2, a3]) => ({
    id: f2,
    ...c2.finishText[f2],
    state: a3[v2.id]?.state || "no",
    oneSide: p2.line === "pvc" && f2 === "laserNumber" || !!a3[v2.id]?.oneSide,
    doubles: p2.line === "pvc" && ["printNumber", "hotFoil"].includes(f2) || /×\s*2|x2/i.test(a3._bothSides || ""),
    reason: reasonFor(a3._note, v2)
  }));
  const sizes = p2.line === "pvc" ? [{ id: "any", name: BC_SIZES.pvc }] : p2.line === "metal" ? BC_SIZES.metal.map((m) => ({ id: "any", name: m, metal: m })) : [{ id: "std", name: BC_SIZES.std }, { id: "sq", name: BC_SIZES.sq }];
  return {
    variants: line.variants.map((x) => ({ id: x.id, name: variantName(p2.line, x), note: x.note, lead: cleanLead(x.leadTime) })),
    surfaces: SURFACES[p2.line](v2.id, c2),
    sizes,
    quantities: v2.quantities,
    corners: ["pvc", "metal"].includes(p2.line) ? ["rounded"] : ["square", "rounded"],
    finishes,
    foilColours: c2.businessCards.foilColours,
    ink: p2.line === "cotton",
    flood: p2.line === "cotton" && line.availability.flood?.[v2.id]?.state === "yes"
  };
}
__name(bcOptions, "bcOptions");
function variantName(line, v2) {
  const t = String(v2.thickness).replace(/\s+/g, " ");
  if (line === "cotton") {
    const paper = (String(v2.surface).match(/纸：([^；;]+)/) || [])[1] || v2.label;
    const pt2 = (t.match(/≈\s*([\d.]+)\s*pt/) || [])[1];
    return paper.replace("(placeholder)", "").replace(/\s+/g, " ").replace(/(\d+)g\b/, "$1 gsm").trim() + (pt2 ? ` \xB7 ${pt2}pt` : "");
  }
  if (line === "pvc") return t.split("\u2248").pop().trim() + " (" + t.split("\u2248")[0].trim() + ")";
  if (line === "metal") return t.replace(/\s*≈.*/, "").replace(/(\d)mm/, "$1 mm").trim() + " metal";
  const pt = ((t.match(/≈\s*([\d.]+)\s*pt/) || [])[1] || "") + "pt";
  const gsm = (t.match(/(\d+)\s*gsm/) || [])[1];
  return `${pt} \xB7 ${gsm} gsm` + (v2.method === "\u62FC\u7248" ? " \xB7 value" : "");
}
__name(variantName, "variantName");
function reasonFor(note, v2) {
  if (!note) return "";
  const key = String(v2.label).split(" ")[0];
  const line = String(note).split("\n").find((l2) => l2.includes(key)) || "";
  return (line.split("\uFF1A")[1] || line.split(":")[1] || "").trim();
}
__name(reasonFor, "reasonFor");
function cardOptions(c2, p2, sel) {
  const pr = preset(c2, p2);
  const vs = c2.cards.variants.filter((v3) => pr.variants.allow.includes(v3.id));
  const v2 = vs.find((x) => x.id === sel.variant) || vs[0];
  const thick = (v2.label.match(/(\d+pt)/) || [])[1];
  const papers = c2.cards.papers.filter((pp) => pr.papers.allow.includes(pp.id) && pp.thickness.includes(thick));
  const lams = pr.laminations.allow.filter((l2) => (c2.cards.laminationVariants[l2] || []).includes(v2.id));
  const finishes = pr.finishes.allow.map((f2) => {
    const a3 = c2.cards.availability[f2] || {};
    return { id: f2, ...c2.finishText[f2], state: a3[v2.id]?.state || "no", doubles: /×\s*2/.test(a3._bothSides || ""), reason: f2 === "paintedEdges" ? "Painted edges on cards are being confirmed with the factory." : reasonFor(a3._note, v2) };
  });
  return {
    variants: vs.map((x) => ({ id: x.id, name: x.label.replace(/^(Laminated|Fine) Paper /, "") + " \xB7 " + (String(x.thickness).match(/(\d+)\s*gsm/) || [])[1] + " gsm", note: x.note, lead: cleanLead(x.leadTime) })),
    papers,
    laminations: lams,
    sizes: c2.cards.sizes.filter((s) => pr.sizes.allow.includes(s.id)),
    quantities: pr.quantities.allow.filter((q) => v2.quantities.includes(q)),
    corners: pr.corners.allow,
    finishes,
    foilColours: c2.businessCards.foilColours
  };
}
__name(cardOptions, "cardOptions");
function flyerOptions(c2, p2, sel) {
  const f2 = c2.flyers, pr = preset(c2, p2);
  const papers = f2.papers.filter((pp) => pr.papers.allow.includes(pp.id) && pp.foldIds.some((x) => pr.folds.allow.includes(x)));
  const paper = papers.find((x) => x.id === sel.paper) || papers[0];
  return {
    papers,
    folds: f2.folds.filter((x) => pr.folds.allow.includes(x.id) && paper.foldIds.includes(x.id)),
    laminations: f2.laminations.filter((x) => pr.laminations.allow.includes(x.id) && paper.lamIds.includes(x.id)),
    sizes: f2.sizes.filter((s) => pr.sizes.allow.includes(s.id)),
    custom: pr.sizes.allow.includes("custom"),
    quantities: pr.quantities.allow
  };
}
__name(flyerOptions, "flyerOptions");
function stickerOptions(c2, p2, sel) {
  const s = c2.stickers, pr = preset(c2, p2);
  const mats = s.materials.filter((m) => pr.materials.allow.includes(m.id));
  const mat = mats.find((m) => m.id === sel.material) || mats[0];
  const shapes = pr.shapes.allow;
  const sizes = s.sizes.filter((z) => pr.sizes.allow.includes(z.id) && ((sel.shape !== "circle" && !p2.squareOnly) || z.w === z.h) && (z.sheet ? sel.shape === "custom" : true));
  return {
    materials: mats,
    shapes,
    sizes,
    custom: pr.sizes.allow.includes("custom"),
    quantities: pr.quantities.allow,
    laminations: pr.laminations.allow.filter((l2) => l2 === "none" || mat.laminate && ["gloss", "matte"].includes(l2)),
    delivery: pr.delivery.allow,
    warning: mat.warning
  };
}
__name(stickerOptions, "stickerOptions");
function sleeveOptions(c2, p2) {
  const product = c2.sleeves.products.find((x) => x.name === p2.name);
  return { variants: product?.options || [], quantities: [50, 100, 200, 500, 1e3], priceNote: product?.priceNote || "Priced at proof / \u6821\u6837\u65F6\u62A5\u4EF7." };
}
__name(sleeveOptions, "sleeveOptions");
function quote(catalog, id, sel, context = {}) {
  sel = canonicalSelection(id, sel);
  const p2 = PRODUCTS[id];
  if (!p2) return { ok: false, errors: ["Unknown product."] };
  if (sel?.designQuantities !== void 0) {
    try {
      const rows = designQuantities(sel), available = options(catalog, id, sel).quantities;
      if (p2.engine === "sample" || rows.some((quantity) => !available.includes(quantity))) throw Error("Choose an available quantity for each design.");
      const { designQuantities: ignored, ...single } = sel;
      if (p2.engine !== "sticker") {
        const parts = rows.map((qty) => quote(catalog, id, { ...single, qty, designs: 1 }, context));
        const invalid2 = parts.find((part) => !part.ok);
        if (invalid2) return invalid2;
        const total = round2(parts.reduce((sum, part) => sum + part.total, 0));
        const lines = parts.flatMap((part, index) => [{ label: designSummary([rows[index]], "en", designUnit(id)).replace("Design 1:", `Design ${index + 1}:`), amount: 0 }, ...part.lines]);
        return {
          ...parts[0],
          total,
          qty: sel.qty,
          unit: total / sel.qty,
          lines,
          warnings: [...new Set(parts.flatMap((part) => part.warnings || []))],
          quoted: lines.filter((line) => line.amount == null).map((line) => line.label)
        };
      }
      const result = quote(catalog, id, { ...single, qty: rows[0], designs: 1 }, { ...context, designTotal: p2.engine === "sticker" ? sel.qty : void 0 });
      if (!result.ok) return result;
      return {
        ...result,
        qty: sel.qty,
        unit: result.total / sel.qty,
        lines: [{ label: designSummary(rows, "en", designUnit(id)), amount: 0 }, ...result.lines]
      };
    } catch (error) {
      return { ok: false, errors: [error.message], warnings: [], lines: [], total: 0, qty: 0, quoted: [] };
    }
  }
  if (p2.engine === "sample") {
    const qty = Number(sel?.qty);
    if (!Number.isSafeInteger(qty) || qty < 1 || qty > 20) return { ok: false, errors: ["Choose between 1 and 20 sample kits."], lines: [], total: 0, quoted: [] };
    return { ok: true, errors: [], warnings: [], lines: [{ label: `${qty} \xD7 Free Sample Kit`, amount: 0 }], total: 0, quoted: [], unit: 0, qty, product: p2.name };
  }
  try {
    const r = { bc: quoteBC, card: quoteCard, flyer: quoteFlyer, sticker: quoteSticker, sleeve: quoteSleeve }[p2.engine](catalog, p2, sel || {}, context);
    r.total = round2(r.lines.reduce((s, l2) => s + (l2.amount || 0), 0));
    r.quoted = r.lines.filter((l2) => l2.amount == null).map((l2) => l2.label);
    r.ok = !r.errors.length;
    r.unit = r.qty ? r.total / r.qty : 0;
    r.product = p2.name;
    return r;
  } catch (e) {
    return { ok: false, errors: ["This combination is not available. Please choose another option."], lines: [], total: 0, quoted: [] };
  }
}
__name(quote, "quote");
function tableLookup(t, qty) {
  const v2 = t?.[String(qty)];
  return v2 == null ? null : Number(v2);
}
__name(tableLookup, "tableLookup");
function pvcShippingWeight(sel) {
  const gsm = { pvc038: 450, pvc076: 1e3, pvc084: 1260 }[sel.variant];
  const qty = Number(sel.qty);
  if (!gsm || sel.size !== "any" || !Number.isInteger(qty) || qty < 1) return null;
  return 85.5 * 54 / 1e6 * gsm * qty + 350;
}
__name(pvcShippingWeight, "pvcShippingWeight");
function quoteBC(c2, p2, sel) {
  const line = c2.businessCards[p2.line];
  const v2 = line.variants.find((x) => x.id === sel.variant);
  const errors = [], warnings = [], lines = [];
  if (!v2) return { errors: ["Choose a card thickness."], lines, warnings };
  const qty = Number(sel.qty);
  if (!v2.quantities.includes(qty)) errors.push(`${variantName(p2.line, v2)} is sold in quantities of ${v2.quantities.join(", ")}.`);
  if (p2.line === "cotton" && !["std", "sq"].includes(sel.size || "std")) errors.push("Choose a supported card size.");
  const size = ["pvc", "metal", "cotton"].includes(p2.line) ? "any" : sel.size || "std";
  const cotton = globalThis.LacqueraCottonPricing;
  const cottonBase = p2.line === "cotton" ? cotton.base(v2.id, qty) : null;
  const base = p2.line === "cotton" ? cottonBase == null ? null : cottonBase * qty * cotton.markup : tableLookup(line.base[v2.id]?.[size] || line.base[v2.id]?.any, qty);
  const sizeLabel = p2.line === "pvc" ? BC_SIZES.pvc : p2.line === "metal" ? sel.metalSize || BC_SIZES.metal[0] : BC_SIZES[sel.size || "std"];
  lines.push({ label: `${qty} \xD7 ${variantName(p2.line, v2)}${sel.surface ? ", " + sel.surface : ""}, ${sizeLabel}`, amount: p2.line === "pvc" && v2.id === "pvc084" ? null : base });
  const find = /* @__PURE__ */ __name((f2) => line.finishPrices.filter((x) => x.finish === f2 && x.variants.includes(v2.id)).sort((a3, b2) => (b2.size === size) - (a3.size === size))[0], "find");
  const cottonFinish = { hotFoil: "foil", dieCut: "diecut", laserCut: "laser", paintedEdges: "edge" };
  const priceOf = /* @__PURE__ */ __name((f2, mult = 1) => {
    if (p2.line === "cotton") {
      const unit = cotton.finish(cottonFinish[f2] || f2, qty);
      return unit == null ? null : unit * qty * mult * cotton.markup;
    }
    const e = find(f2), t = e && tableLookup(e.totals, qty);
    return t == null ? null : round2(t * mult);
  }, "priceOf");
  if (p2.line === "cotton") {
    const front = Number(sel.ink?.front ?? 0), back = Number(sel.ink?.back ?? 0);
    if (![front, back].every((n) => Number.isInteger(n) && n >= 0 && n <= 3)) errors.push("Letterpress allows up to 3 ink colours per side.");
    else for (const [side, colours] of [["Front", front], ["Back", back]]) {
      lines.push({ label: `${side} printing · ${colours ? `${colours} spot colour${colours === 1 ? "" : "s"}` : "no ink"}`, amount: priceOf("spot", colours) });
    }
    const flood = sel.finishes?.flood;
    if (flood?.sides) {
      if (line.availability.flood?.[v2.id]?.state !== "yes") errors.push("This finish is not available on this stock.");
      else lines.push({ label: `Full-bleed flood colour, ${flood.sides === 2 ? "both sides" : "one side"}`, amount: priceOf("flood", flood.sides) });
    }
  }
  if (sel.corners === "rounded" && !["pvc", "metal"].includes(p2.line)) lines.push({ label: "Rounded corners", amount: priceOf("rounded") });
  for (const [f2, o] of Object.entries(sel.finishes || {})) {
    if (!o || !o.on && !o.sides || f2 === "flood") continue;
    const a3 = line.availability[f2]?.[v2.id];
    const txt = c2.finishText[f2] || { name: f2 };
    if (!a3 || a3.state === "no") {
      errors.push(`${txt.name} isn't available on ${variantName(p2.line, v2)}. ${reasonFor(line.availability[f2]?._note, v2)}`.trim());
      continue;
    }
    const sides = o.sides === 2 ? 2 : 1;
    if (sides === 2 && (a3.oneSide || p2.line === "pvc" && f2 === "laserNumber")) {
      errors.push(`${txt.name} can only go on one side of this card.`);
      continue;
    }
    const doubles = p2.line === "pvc" && ["printNumber", "hotFoil"].includes(f2) || /×\s*2|x2/i.test(line.availability[f2]?._bothSides || "");
    let mult = doubles ? sides : 1;
    let label = txt.name;
    if (p2.line === "pvc" && f2 === "hotFoil") {
      const colours = o.pvcColours;
      if (!Array.isArray(colours) || !colours.length || colours.some((x) => !c2.businessCards.foilColours.includes(x.name) || ![1, 2].includes(x.sides)) || new Set(colours.map((x) => x.name)).size !== colours.length) {
        errors.push("Choose at least one valid foil colour and its sides.");
        continue;
      }
      for (const colour of colours) lines.push({ label: `${label} \xB7 ${colour.name}, ${colour.sides === 2 ? "both sides" : "one side"}`, amount: v2.id === "pvc084" ? null : priceOf(f2, colour.sides) });
      continue;
    }
    if (f2 === "hotFoil") {
      const n = Math.max(1, +o.colours || 1);
      mult *= n;
      label += ` \xB7 ${n} colour${n > 1 ? "s" : ""}`;
      if (o.colourNames?.length) label += ` (${o.colourNames.join(", ")})`;
    }
    if (p2.line === "pvc" && ["laserNumber", "printNumber"].includes(f2)) label += sides === 2 ? ", both sides" : o.side === "back" ? ", back" : ", front";
    else if (doubles || o.sides) label += sides === 2 ? ", both sides" : ", one side";
    const uncertainPVC = p2.line === "pvc" && (f2 === "nfc" || v2.id === "pvc084" && ["laserNumber", "printNumber"].includes(f2));
    lines.push({ label, amount: a3.state === "tbc" || uncertainPVC ? null : priceOf(f2, mult) });
  }
  if (p2.line === "laminated" && sel.surface === "Gloss" && sel.finishes?.flatUV?.on) errors.push("Flat UV doesn\u2019t show on gloss film. Choose matte for UV.");
  if (sel.corners === "rounded" && sel.finishes?.dieCut?.on) errors.push("A die-cut shape sets the whole outline, so corners stay square.");
  if (p2.line === "metal" && !Object.values(sel.finishes || {}).some((o) => o && (o.on || o.sides))) warnings.push("Metal cards are decorated by engraving, etching or colour print. Choose at least one.");
  if (v2.method === "\u62FC\u7248") warnings.push("Printed on shared sheets with other orders, which keeps the price low. Colour can vary slightly between batches.");
  const lightCotton = ["w300", "w450"].includes(v2.id) ? ["01", "02"] : ["m360", "m530"].includes(v2.id) ? ["01", "02"] : ["01"];
  if (p2.line === "cotton" && sel.finishes?.laserCut?.on && (lightCotton.includes(sel.surface) || /White|Cream|Beige|Tan/.test(sel.surface || "")) && parseInt(v2.thickness) > 350) warnings.push("On light paper over 350 gsm, laser-cut edges can scorch slightly. Dark papers cut cleanly.");
  const hasFinish = lines.length > 1;
  return {
    lines,
    errors,
    warnings,
    qty,
    lead: leadFor(v2.leadTime, hasFinish),
    ...p2.line === "pvc" ? { shippingWeightGrams: pvcShippingWeight(sel) } : {}
  };
}
__name(quoteBC, "quoteBC");
function leadFor(text2, finishing) {
  const t = String(text2 || "").replace(/\s+/g, " ");
  const m = t.match(/^([\d–-]+)(?:.*?加工艺\s*([\d–-]+))?/);
  if (!m) return t;
  return (finishing && m[2] ? m[2] : m[1]).replace("-", "\u2013") + " business days";
}
__name(leadFor, "leadFor");
function tierRate(tiers, area, key) {
  for (const t of tiers) if (area <= t.max + 1e-12) return t.rate[key];
  return tiers[tiers.length - 1].rate[key];
}
__name(tierRate, "tierRate");
function quoteCard(c2, p2, sel) {
  const k = c2.cards, pr = preset(c2, p2);
  const errors = [], warnings = [], lines = [];
  const v2 = k.variants.find((x) => x.id === sel.variant && pr.variants.allow.includes(x.id));
  const size = k.sizes.find((s) => s.id === sel.size && pr.sizes.allow.includes(s.id));
  const qty = Number(sel.qty);
  if (!v2 || !size) return { errors: ["Choose a thickness and size."], lines, warnings };
  if (!v2.quantities.includes(qty) || !pr.quantities.allow.includes(qty)) errors.push(`${v2.label} is sold in quantities of ${v2.quantities.filter((q) => pr.quantities.allow.includes(q)).join(", ")}.`);
  const paper = k.papers.find((x) => x.id === sel.paper);
  const lam = sel.lamination;
  if (lam && !(k.laminationVariants[lam] || []).includes(v2.id)) errors.push("This lamination isn\u2019t available on this thickness.");
  const base = tableLookup(k.base[v2.id]?.[size.id], qty);
  const lamName = { none: "", gloss: "gloss", matte: "matte", sparkle: "sparkle", softTouch: "soft-touch" }[lam] || "";
  lines.push({ label: `${qty} \xD7 ${v2.label}${paper ? ", " + paper.name : ""}${lamName ? ", " + lamName + " lamination" : ""}, ${size.label}`, amount: base });
  const ff = k.finishFormula, area = size.area;
  const formula = /* @__PURE__ */ __name((group2) => round2(area * qty * tierRate(ff.tiers, area, group2) * (ff.coef[group2][String(qty)] || 0)), "formula");
  if (sel.corners === "rounded") lines.push({ label: "Rounded corners", amount: formula("uvRound"), est: true });
  const group = { hotFoil: "foil", coldFoil: "foil", raisedUV: "foil", flatUV: "uvRound", dieCut: "dieCut" };
  for (const [f2, o] of Object.entries(sel.finishes || {})) {
    if (!o || !o.on && !o.sides) continue;
    const a3 = k.availability[f2]?.[v2.id];
    const txt = c2.finishText[f2];
    if (!pr.finishes.allow.includes(f2) || !a3 || a3.state !== "yes") {
      errors.push(`${txt.name} isn\u2019t available on ${v2.label}.`);
      continue;
    }
    if (!group[f2]) {
      lines.push({ label: txt.name, amount: null });
      continue;
    }
    const sides = o.sides === 2 ? 2 : 1, doubles = /×\s*2/.test(k.availability[f2]._bothSides || "");
    let mult = doubles ? sides : 1, label = txt.name;
    if (f2 === "hotFoil") {
      const n = Math.max(1, +o.colours || 1);
      mult *= n;
      label += ` \xB7 ${n} colour${n > 1 ? "s" : ""}`;
      if (o.colourNames?.length) label += ` (${o.colourNames.join(", ")})`;
    }
    if (doubles) label += sides === 2 ? ", both sides" : ", one side";
    lines.push({ label, amount: round2(formula(group[f2]) * mult), est: ["flatUV", "dieCut"].includes(f2) });
  }
  if (lam === "gloss" && sel.finishes?.flatUV?.on) errors.push("Flat UV doesn\u2019t show on gloss film. Choose matte for UV.");
  if (sel.corners === "rounded" && sel.finishes?.dieCut?.on) errors.push("A die-cut shape sets the whole outline, so corners stay square.");
  if (v2.method === "\u62FC\u7248") warnings.push("Printed on shared sheets with other orders, which keeps the price low. Colour can vary slightly between batches.");
  return { lines, errors, warnings, qty, lead: leadFor(v2.leadTime, lines.length > 1) };
}
__name(quoteCard, "quoteCard");
function flyerArea(f2, sel, pr) {
  if (sel.size === "custom") {
    const w2 = +sel.custom?.w, h = +sel.custom?.h;
    return { w: w2, h, area: w2 * h / 1e6, label: `${w2} \xD7 ${h} mm (custom)` };
  }
  const s = f2.sizes.find((x) => x.id === sel.size && pr.sizes.allow.includes(x.id));
  return s && { w: s.w, h: s.h, area: s.area, label: s.label };
}
__name(flyerArea, "flyerArea");
function quoteFlyer(c2, p2, sel) {
  const f2 = c2.flyers, pr = preset(c2, p2);
  const errors = [], warnings = [], lines = [];
  const paper = f2.papers.find((x) => x.id === sel.paper && pr.papers.allow.includes(x.id));
  const fold = f2.folds.find((x) => x.id === sel.fold && pr.folds.allow.includes(x.id));
  const qty = Number(sel.qty);
  const sz = flyerArea(f2, sel, pr);
  if (!paper || !fold || !sz) return { errors: ["Choose a paper, fold and size."], lines, warnings };
  if (!paper.foldIds.includes(fold.id)) errors.push(`${fold.name} is only made on 157 gsm and 200 gsm coated paper.`);
  if (!paper.lamIds.includes(sel.lamination)) errors.push(paper.coated ? "Coated paper takes one finish: matte, gloss, gloss varnish or soft-touch." : `${paper.name} isn\u2019t laminated or varnished.`);
  if (!pr.quantities.allow.includes(qty)) errors.push(`Choose ${pr.quantities.allow.join(", ")} pieces.`);
  if (sel.size === "custom") {
    if (!(sz.w >= f2.custom.min && sz.h >= f2.custom.min && sz.w <= f2.custom.max && sz.h <= f2.custom.max)) errors.push(`Custom sizes run from ${f2.custom.min} to ${f2.custom.max} mm on each side.`);
  }
  const ti = f2.tiers.findIndex((t) => sz.area <= t + 1e-12);
  const lam = f2.laminations.find((x) => x.id === sel.lamination);
  const desc = `${qty} \xD7 ${p2.engine === "flyer" && fold.id === "none" ? "flyers" : "brochures, " + fold.name.toLowerCase()}, ${paper.name}${lam && lam.id !== "none" ? ", " + lam.name.toLowerCase() : ""}, ${sz.label}`;
  if (ti < 0) {
    lines.push({ label: desc + " (larger than 0.144 m\xB2, priced by the studio)", amount: null });
    return { lines, errors, warnings, qty, lead: "3\u20135 business days" };
  }
  const paperCost = round2(sz.area * qty * f2.rates[paper.id][ti] * f2.paperCoef[String(qty)]);
  lines.push({ label: desc, amount: paperCost });
  if (fold.id !== "none") lines.push({ label: `Folding (${fold.name.toLowerCase()})`, amount: round2(sz.area * qty * f2.rates.fold[ti] * f2.foldCoef[String(qty)]) });
  if (fold.id !== "none" && paper.gsm >= 240) warnings.push("Heavier paper (240 gsm and up) is scored before folding so the fold doesn\u2019t crack.");
  if (sel.lamination === "softTouch" && fold.panels > 2) warnings.push("Soft-touch lamination can show light cracking along folds of brochures with more than two panels.");
  return { lines, errors, warnings, qty, lead: "3\u20135 business days" };
}
__name(quoteFlyer, "quoteFlyer");
function quoteSticker(c2, p2, sel, context) {
  const s = c2.stickers, pr = preset(c2, p2);
  const errors = [], warnings = [], lines = [];
  const mat = s.materials.find((m) => m.id === sel.material && pr.materials.allow.includes(m.id));
  if (!mat) return { errors: ["Choose a material."], lines, warnings };
  const qty = Number(sel.qty), designs = sel.designs == null ? 1 : Number(sel.designs);
  if (!pr.quantities.allow.includes(qty)) errors.push(`Choose ${pr.quantities.allow.join(", ")} per design.`);
  if (!Number.isSafeInteger(designs) || designs < 1 || designs > 50) errors.push("Choose between 1 and 50 designs.");
  if (!pr.shapes.allow.includes(sel.shape)) errors.push("Choose an available sticker shape.");
  if (sel.size === "custom" && !pr.sizes.allow.includes("custom")) errors.push("Custom dimensions are not available for this product.");
  if (errors.length) return { errors, warnings, lines };
  let w2, h, label, sheet = false;
  if (sel.size === "custom") {
    w2 = +sel.custom?.w;
    h = sel.shape === "circle" ? w2 : +sel.custom?.h;
    label = sel.shape === "circle" ? `${w2} mm diameter` : `${w2} \xD7 ${h} mm`;
    const C = s.custom;
    if (!(Math.min(w2, h) >= C.minW && Math.max(w2, h) <= C.maxW && Math.min(w2, h) <= C.maxH)) errors.push(`Custom stickers run from ${C.minW} \xD7 ${C.minH} mm up to ${C.maxW} \xD7 ${C.maxH} mm.`);
  } else {
    const z = s.sizes.find((x) => x.id === sel.size && pr.sizes.allow.includes(x.id));
    if (!z) return { errors: ["Choose a size."], lines, warnings };
    w2 = z.w;
    h = z.h;
    label = z.label;
    sheet = z.sheet;
    if (sel.shape === "circle" && w2 !== h) errors.push("Circles need a square size.");
    if (sheet && sel.shape !== "custom") errors.push("Sticker sheets require a custom shape.");
  }
  if (p2.squareOnly && w2 !== h) errors.push("Square stickers need equal width and height.");
  const area = Math.max(w2 * h, 38.1 * 38.1) / 1e6, total = context.designTotal ?? qty * designs;
  if (s.coef[String(total)] == null && !context.customQuote) {
    errors.push("This total quantity needs a custom quotation. Please contact us.");
    return { errors, warnings, lines, qty: total };
  }
  const rate3 = s.bands[mat.band].rate;
  const shape = { square: "square corners", rounded: "rounded corners", circle: "circle", custom: "custom shape" }[sel.shape] || "";
  lines.push({ label: `${context.designTotal ?? qty}${designs > 1 ? " \xD7 " + designs + " designs" : ""} ${sheet ? "sticker sheets" : "stickers"}, ${mat.name}, ${shape}, ${label}`, amount: s.coef[String(total)] == null ? null : round2(area * total * rate3 * s.coef[String(total)] * 1.12 * 1.05) });
  if (sel.lamination && sel.lamination !== "none") {
    if (!mat.laminate || !pr.laminations.allow.includes(sel.lamination) || !["gloss", "matte"].includes(sel.lamination)) errors.push("Only gloss or matte lamination on coated paper is available.");
    else lines.push({ label: { gloss: "Gloss", matte: "Matte" }[sel.lamination] + " lamination", amount: 0 });
  }
  if (mat.warning) warnings.push(mat.warning);
  warnings.push("Stickers are laser cut, so light materials can show a faint warm edge.");
  return { lines, errors, warnings, qty: total, lead: "3\u20134 business days" };
}
__name(quoteSticker, "quoteSticker");
function quoteSleeve(c2, p2, sel) {
  const product = c2.sleeves.products.find((x) => x.name === p2.name);
  const qty = Number(sel.qty) || 100;
  const errors = product ? [] : ["This product is not available."];
  return {
    lines: product ? [{ label: `${qty} \xD7 ${product.name} \u2014 priced at proof / \u6821\u6837\u65F6\u62A5\u4EF7`, amount: null }] : [],
    errors,
    warnings: [],
    qty,
    lead: "To confirm with proof"
  };
}
__name(quoteSleeve, "quoteSleeve");

// public/shop/pvc-freight.mjs
var BANDS = [
  { below: 100, rate: 162, fee: 25 },
  { below: 200, rate: 161, fee: 25 },
  { below: 340, rate: 163, fee: 27 },
  { below: 450, rate: 163, fee: 28 },
  { below: 700, rate: 164, fee: 38 },
  { below: 1e3, rate: 163, fee: 38 },
  { below: 2e3, rate: 163, fee: 38 },
  { below: 3e3, rate: 163, fee: 38 }
];
function pvcFreightCny(actualGrams, country, countries) {
  if (!Number.isFinite(actualGrams) || actualGrams <= 0 || !Array.isArray(countries) || !countries.some((c2) => c2.code === country && country !== "OTHER")) return null;
  const weight = Math.max(50, Math.ceil(actualGrams));
  const band = BANDS.find((b2) => weight < b2.below) || BANDS[BANDS.length - 1];
  const cny = Math.round(((weight * band.rate / 1e3 + band.fee) * (country === "US" ? 1 : 1.05) + Number.EPSILON) * 100) / 100;
  return { weight, cny };
}
__name(pvcFreightCny, "pvcFreightCny");

// server/smtp.ts
var host = "smtp.resend.com";
var sender = "info@lacqueras.com";
var destination = "lacqueras@gmail.com";
async function smtpEnabled(env) {
  if (!env.DB) return false;
  return await env.DB.prepare("SELECT value FROM studio_settings WHERE key='smtp_enabled'").first("value") === "true";
}
__name(smtpEnabled, "smtpEnabled");
async function smtpMail(env, mail) {
  if (!env.RESEND_API_KEY) throw Error("Missing Resend credential");
  const { WorkerMailer, LogLevel } = await Promise.resolve().then(() => (init_dist(), dist_exports));
  await WorkerMailer.send({
    host,
    port: 465,
    secure: true,
    startTls: false,
    authType: "plain",
    credentials: { username: "resend", password: env.RESEND_API_KEY },
    logLevel: LogLevel.NONE,
    responseTimeoutMs: 1e4,
    socketTimeoutMs: 15e3
  }, {
    ...mail,
    from: { name: "Lacquera", email: sender },
    subject: mail.subject.replace(/[\r\n]/g, " ")
  });
}
__name(smtpMail, "smtpMail");
async function smtpSettings(env, input2) {
  if (input2) {
    if (!["enable", "disable", "test"].includes(String(input2.action))) return Response.json({ error: "Unknown action." }, { status: 400 });
    if (input2.action !== "disable" && !env.RESEND_API_KEY) return Response.json({ error: "Configure RESEND_API_KEY in the Worker secrets first." }, { status: 409 });
    if (input2.action === "test") {
      const recipient = input2.recipient === void 0 ? destination : String(input2.recipient).trim();
      if (recipient.length > 254 || !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(recipient)) return Response.json({ error: "Enter a valid test email address." }, { status: 400 });
      try {
        await smtpMail(env, { to: recipient, subject: "Lacquera SMTP delivery test", text: "This test confirms that the Lacquera website can submit mail from info@lacqueras.com over SMTP." });
      } catch {
        return Response.json({ error: "SMTP delivery failed. Check the Resend credential and sending domain." }, { status: 502 });
      }
    } else {
      await env.DB.prepare("INSERT INTO studio_settings(key,value) VALUES('smtp_enabled',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(input2.action === "enable")).run();
    }
  }
  return Response.json({ enabled: await smtpEnabled(env), credential: !!env.RESEND_API_KEY, host, port: 465, username: "resend", sender, destination });
}
__name(smtpSettings, "smtpSettings");

// server/notify.ts
var STUDIO_URL = "https://lacqueras.com/studio/";
var DEFAULT_FROM = "Lacquera Alerts <onboarding@resend.dev>";
var TIMEOUT_MS = 8e3;
var oneLine = /* @__PURE__ */ __name((s, max) => s.replace(/\s+/g, " ").trim().slice(0, max), "oneLine");
var block = /* @__PURE__ */ __name((s, max) => {
  const t = s.replace(/\r/g, "").trim();
  return t.length > max ? t.slice(0, max).trimEnd() + "\u2026" : t;
}, "block");
function buildAlert(a3) {
  const who = oneLine(a3.name, 100) || "A visitor";
  const subject = oneLine(a3.subject, 120) || "A new project";
  const title = a3.kind === "inquiry" ? "New Lacquera inquiry" : "New message on Lacquera";
  const lines = [
    title,
    `From: ${who}${a3.email ? " <" + oneLine(a3.email, 160) + ">" : ""}`,
    `Subject: ${subject}`,
    "",
    block(a3.message, 700)
  ];
  if (a3.context && a3.context.trim()) lines.push("", "Details:", block(a3.context, 900));
  lines.push("", "Reply in the studio inbox: " + STUDIO_URL);
  return { title: `[Lacquera] ${a3.kind === "inquiry" ? "New inquiry" : "New message"}: ${subject} (${who})`.slice(0, 200), text: lines.join("\n").slice(0, 3800) };
}
__name(buildAlert, "buildAlert");
async function post(channel, url, init) {
  try {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) console.error("Notification failed", channel, response.status);
    return response.ok;
  } catch {
    console.error("Notification failed", channel, "network");
    return false;
  }
}
__name(post, "post");
async function notifyOwner(env, alert) {
  const { title, text: text2 } = buildAlert(alert);
  const jobs = [];
  const result = { telegram: null, email: null };
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    jobs.push(post("telegram", `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: text2, disable_web_page_preview: true })
    }).then((ok) => result.telegram = ok));
  }
  if (env.RESEND_API_KEY && env.ADMIN_EMAIL) {
    const replyTo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(alert.email) ? { reply_to: alert.email } : {};
    if (await smtpEnabled(env)) {
      jobs.push(smtpMail(env, { to: env.ADMIN_EMAIL, subject: title, text: text2, reply: replyTo.reply_to }).then(() => result.email = true, () => result.email = false));
    } else jobs.push(post("email", "https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.RESEND_API_KEY}` },
      body: JSON.stringify({ from: env.NOTIFY_EMAIL_FROM || DEFAULT_FROM, to: [env.ADMIN_EMAIL], subject: title, text: text2, ...replyTo })
    }).then((ok) => result.email = ok));
  }
  await Promise.all(jobs);
  return result;
}
__name(notifyOwner, "notifyOwner");

// server/win-shim.ts
globalThis.window = globalThis;

// server/private-pricing/config-catalog.js
window.LacqueraCatalog = { "brand": "Lacquera", "email": "lacqueras@gmail.com", "whatsapp": "8615729216219", "papers": [{ "id": "m530", "family": "cotton", "name": "m530", "weight": 530, "thickness": "0.85", "label": "", "edge": true, "finishes": ["foil", "deboss", "emboss", "doming", "diecut", "laser", "edge", "duplex"], "tones": [{ "id": "beige", "name": "01", "hex": "#e4d9c4" }, { "id": "cream-white", "name": "02", "hex": "#f6f3ea" }, { "id": "earth-gray", "name": "03", "hex": "#8c867a" }, { "id": "navy", "name": "04", "hex": "#22304a" }, { "id": "teal", "name": "05", "hex": "#2f5f5c" }, { "id": "black", "name": "06", "hex": "#222321" }], "surfaces": ["Natural"] }, { "id": "w300", "family": "cotton", "name": "w300", "weight": 300, "thickness": "0.60", "label": "", "edge": false, "finishes": ["foil", "deboss", "emboss", "doming", "diecut", "laser", "duplex", "nfc"], "tones": [{ "id": "white", "name": "01", "hex": "#f5f3ec" }, { "id": "light-tan", "name": "02", "hex": "#cdb596" }, { "id": "espresso", "name": "03", "hex": "#4a3427" }, { "id": "black", "name": "04", "hex": "#222321" }], "surfaces": ["Natural"] }, { "id": "m360", "family": "cotton", "name": "m360", "weight": 360, "thickness": "0.60", "label": "", "edge": true, "finishes": ["foil", "deboss", "emboss", "doming", "diecut", "laser", "edge", "duplex", "nfc"], "tones": [{ "id": "beige", "name": "01", "hex": "#e4d9c4" }, { "id": "cream-white", "name": "02", "hex": "#f6f3ea" }, { "id": "earth-gray", "name": "03", "hex": "#8c867a" }, { "id": "navy", "name": "04", "hex": "#22304a" }, { "id": "teal", "name": "05", "hex": "#2f5f5c" }, { "id": "black", "name": "06", "hex": "#222321" }], "surfaces": ["Natural"] }, { "id": "w450", "family": "cotton", "name": "w450", "weight": 450, "thickness": "TBC", "label": "", "edge": false, "finishes": ["foil", "deboss", "emboss", "doming", "diecut", "laser", "duplex"], "tones": [{ "id": "white", "name": "01", "hex": "#f5f3ec" }, { "id": "light-tan", "name": "02", "hex": "#cdb596" }, { "id": "espresso", "name": "03", "hex": "#4a3427" }, { "id": "black", "name": "04", "hex": "#222321" }], "surfaces": ["Natural"] }, { "id": "s700", "family": "cotton", "name": "s700", "weight": 700, "thickness": "1.00", "label": "", "edge": true, "finishes": ["foil", "deboss", "emboss", "doming", "diecut", "laser", "edge", "duplex"], "tones": [{ "id": "white", "name": "01", "hex": "#f5f3ec" }, { "id": "bright-red", "name": "02", "hex": "#a8282b" }, { "id": "navy", "name": "03", "hex": "#22304a" }, { "id": "charcoal", "name": "04", "hex": "#45474a" }, { "id": "denim", "name": "05", "hex": "#3d5876" }, { "id": "black", "name": "06", "hex": "#222321" }], "surfaces": ["Natural"] }, { "id": "a300", "family": "uncoated", "name": "Uncoated 13pt", "weight": null, "thickness": "0.32", "label": "An honest surface", "edge": false, "finishes": ["foil"], "tones": [{ "id": "white", "name": "White / shade to confirm", "hex": "#f5f3ec" }], "surfaces": ["Smooth White", "Eggshell", "Linen", "Pearl White", "Yarou", "Bamboo Fiber"], "paperProfiles": [{ "name": "Smooth White", "weight": 300, "texture": "Smooth" }, { "name": "Eggshell", "weight": 300, "texture": "Eggshell" }, { "name": "Linen", "weight": 300, "texture": "Linen weave" }, { "name": "Pearl White", "weight": 300, "texture": "Pearlescent" }, { "name": "Yarou", "weight": 300, "texture": "To be confirmed" }, { "name": "Bamboo Fiber", "weight": 300, "texture": "Fine fiber lines" }] }, { "id": "a350", "family": "uncoated", "name": "Uncoated 16pt", "weight": null, "thickness": "0.40", "label": "An honest surface", "edge": false, "finishes": ["foil"], "tones": [{ "id": "white", "name": "White / shade to confirm", "hex": "#f5f3ec" }], "surfaces": ["Ice White Smooth", "Linen", "Eggshell", "Pinhole", "Weimei White", "True Color", "Kraft", "Absorbent"], "paperProfiles": [{ "name": "Ice White Smooth", "weight": 350, "texture": "Smooth" }, { "name": "Linen", "weight": 350, "texture": "Linen weave" }, { "name": "Eggshell", "weight": 350, "texture": "Eggshell" }, { "name": "Pinhole", "weight": 350, "texture": "To be confirmed" }, { "name": "Weimei White", "weight": 350, "texture": "To be confirmed" }, { "name": "True Color", "weight": 340, "texture": "To be confirmed" }, { "name": "Kraft", "weight": 350, "texture": "Kraft" }, { "name": "Absorbent", "weight": 350, "texture": "Soft, absorbent" }] }, { "id": "a700", "family": "uncoated", "name": "Uncoated 32pt", "weight": null, "thickness": "0.80", "label": "An honest surface", "edge": true, "finishes": ["foil", "edge"], "tones": [{ "id": "white", "name": "White / shade to confirm", "hex": "#f5f3ec" }], "surfaces": ["Ice White Smooth", "Linen", "Pinhole", "Weimei White"], "paperProfiles": [{ "name": "Ice White Smooth", "weight": 700, "texture": "Smooth" }, { "name": "Linen", "weight": 700, "texture": "Linen weave" }, { "name": "Pinhole", "weight": 700, "texture": "To be confirmed" }, { "name": "Weimei White", "weight": 700, "texture": "To be confirmed" }] }, { "id": "c300", "family": "laminated", "name": "Laminated 13pt", "weight": 300, "thickness": "0.32", "label": "Choose the way it feels", "edge": false, "finishes": ["foil", "flatuv"], "tones": [{ "id": "white", "name": "White / shade to confirm", "hex": "#f5f3ec" }], "surfaces": ["gloss", "matte"] }, { "id": "c320", "family": "laminated", "name": "Laminated 15pt", "weight": 320, "thickness": "0.38", "label": "Choose the way it feels", "edge": false, "finishes": ["foil", "coldfoil", "raiseduv"], "tones": [{ "id": "white", "name": "White / shade to confirm", "hex": "#f5f3ec" }], "surfaces": ["gloss", "matte", "sparkle", "soft-touch"] }, { "id": "c640", "family": "laminated", "name": "Laminated 32pt", "weight": 640, "thickness": "0.80", "label": "Choose the way it feels", "edge": false, "finishes": ["foil", "coldfoil", "raiseduv", "edge"], "tones": [{ "id": "white", "name": "White / shade to confirm", "hex": "#f5f3ec" }], "surfaces": ["gloss", "matte", "sparkle", "soft-touch"] }, { "id": "pvc038", "family": "pvc", "name": "PVC 15 mil", "weight": null, "thickness": "0.38", "label": "Made for repeat encounters", "edge": false, "finishes": ["lasernumber", "numbering"], "tones": [{ "id": "white", "name": "White / shade to confirm", "hex": "#f5f3ec" }], "surfaces": ["frosted", "matte", "gloss"] }, { "id": "pvc076", "family": "pvc", "name": "PVC 30 mil", "weight": null, "thickness": "0.76", "label": "Made for repeat encounters", "edge": false, "finishes": ["foil", "lasernumber", "numbering", "nfc"], "tones": [{ "id": "white", "name": "White / shade to confirm", "hex": "#f5f3ec" }], "surfaces": ["frosted", "matte", "gloss"] }, { "id": "pvc084", "family": "pvc", "name": "PVC 33 mil", "weight": null, "thickness": "0.84", "label": "Made for repeat encounters", "edge": false, "finishes": ["foil", "lasernumber", "numbering", "nfc"], "tones": [{ "id": "white", "name": "White / shade to confirm", "hex": "#f5f3ec" }], "surfaces": ["frosted", "matte", "gloss"] }, { "id": "m03", "family": "metal", "name": "Metal 0.3 mm", "weight": null, "thickness": "0.30", "label": "A different kind of weight", "edge": false, "finishes": ["engraving", "etching", "metalprint", "screen", "inkcoat", "lasernumber", "numbering", "diecut", "nfc"], "tones": [{ "id": "silver", "name": "Metal / colour to confirm", "hex": "#bcbfc3" }], "surfaces": ["sandblasted", "matte", "mirror", "brushed"] }, { "id": "m05", "family": "metal", "name": "Metal 0.5 mm", "weight": null, "thickness": "0.50", "label": "A different kind of weight", "edge": false, "finishes": ["engraving", "etching", "metalprint", "screen", "inkcoat", "lasernumber", "numbering", "diecut", "nfc"], "tones": [{ "id": "silver", "name": "Metal / colour to confirm", "hex": "#bcbfc3" }], "surfaces": ["sandblasted", "matte", "mirror", "brushed"] }, { "id": "m08", "family": "metal", "name": "Metal 0.8 mm", "weight": null, "thickness": "0.80", "label": "A different kind of weight", "edge": false, "finishes": ["engraving", "etching", "metalprint", "screen", "inkcoat", "lasernumber", "numbering", "diecut", "nfc"], "tones": [{ "id": "silver", "name": "Metal / colour to confirm", "hex": "#bcbfc3" }], "surfaces": ["sandblasted", "matte", "mirror", "brushed"] }, { "id": "m10", "family": "metal", "name": "Metal 1.0 mm", "weight": null, "thickness": "1.00", "label": "A different kind of weight", "edge": false, "finishes": ["engraving", "etching", "metalprint", "screen", "inkcoat", "lasernumber", "numbering", "diecut", "nfc"], "tones": [{ "id": "silver", "name": "Metal / colour to confirm", "hex": "#bcbfc3" }], "surfaces": ["sandblasted", "matte", "mirror", "brushed"] }], "tones": [{ "id": "ivory", "name": "Warm ivory", "hex": "#e8e1d1" }, { "id": "white", "name": "Soft white", "hex": "#f3f0e9" }, { "id": "navy", "name": "Deep navy", "hex": "#202c45" }, { "id": "black", "name": "Charcoal", "hex": "#333537" }], "products": [{ "id": "letterpress", "name": "Cotton Letterpress", "line": "Words with depth.", "description": "A crisp letterpress impression brings type and linework into the surface of cotton paper. Build your card around a name, a mark, or a carefully chosen colour.", "image": "shop/img/bc-cotton.webp", "category": "quiet", "finish": [], "ink": "1", "tone": "ivory", "look": "Ink pressed into cotton", "feel": "Soft paper, precise detail", "best": "Type, linework & brand identities" }, { "id": "blind-deboss", "name": "Blind Deboss", "line": "Let the paper speak.", "description": "An uninked impression turns a simple mark into a play of light and shadow. A quiet direction for identities that leave room for the material.", "image": "impression.jpg", "category": "quiet", "finish": ["deboss"], "ink": "0", "tone": "white", "look": "A mark revealed by light", "feel": "Recessed into the surface", "best": "Monograms & minimal identities" }, { "id": "foil", "name": "Foil on Cotton", "line": "A change in the light.", "description": "Metallic foil meets an uncoated, tactile surface. Choose a gold, silver or rose-gold direction, then pair it with restrained typography and generous space.", "image": "gold-cotton.jpg", "category": "light", "finish": ["foil"], "ink": "0", "tone": "ivory", "look": "A light-catching accent", "feel": "Smooth foil on soft paper", "best": "Names, logos & small details" }, { "id": "painted-edge", "name": "Colour at the Edge", "line": "A second impression.", "description": "A band of colour runs around the cut edge of the card. Keep the face quiet and let a stack reveal another side of your identity.", "image": "blue-edge.jpg", "category": "depth", "finish": ["edge"], "ink": "1", "tone": "white", "look": "Colour in the profile", "feel": "A substantial paper edge", "best": "Thick stock & spare layouts" }, { "id": "duplex", "name": "Layered Cotton", "line": "Depth, by design.", "description": "Bring two paper surfaces together for a more substantial card. Explore contrasting sides or a coloured core as part of a considered material combination.", "image": "paper.jpg", "category": "depth", "finish": ["duplex"], "ink": "1", "tone": "ivory", "look": "Contrasting sides or layers", "feel": "Weight and structure", "best": "Material-led identities" }], "finishes": [{ "id": "foil", "name": "Hot foil", "short": "A metallic accent", "description": "Heat and pressure transfer foil to selected areas. A small highlight can give a restrained design a very different character.", "note": "Keep foil artwork on its own vector layer.", "image": "gold-cotton.jpg" }, { "id": "deboss", "name": "Blind deboss", "short": "An uninked impression", "description": "The design is pressed into the paper without ink. Depth becomes visible as the light moves across the surface.", "note": "On lighter stocks, discuss show-through before choosing both sides.", "image": "impression.jpg" }, { "id": "emboss", "name": "Emboss", "short": "A raised detail", "description": "A shaped die raises the design above the surface. The reverse normally carries a corresponding recessed shape.", "note": "Consider the reverse of the card when positioning a raised mark.", "image": "paper.jpg" }, { "id": "edge", "name": "Painted edges", "short": "Colour in the profile", "description": "Colour is applied to the cut edges. It is most visible on a thicker stock or when the cards are stacked together.", "note": "Choose a compatible stock; Wilde is excluded from this option.", "image": "blue-edge.jpg" }, { "id": "duplex", "name": "Duplexing", "short": "Two surfaces, joined", "description": "Two sheets are bonded to combine surfaces, colour or depth. The final paper pairing is considered with your artwork.", "note": "Tell us your preferred colours for the front and reverse.", "image": "paper.jpg" }, { "id": "diecut", "name": "Custom shape", "short": "A different silhouette", "description": "A shaped cut changes the outline of the card. Share your idea so we can consider its detail, strength and practicality.", "note": "A cutting path should be supplied as a separate vector outline.", "image": "blush.jpg" }, { "id": "coldfoil", "name": "Cold foil", "short": "Metallic detail, in colour", "description": "A cold-foil layer can combine a metallic base with printed colour.", "note": "Available on selected laminated stocks.", "image": "../library/iridescent-wordmark.jpg", "referenceOnly": true }, { "id": "raiseduv", "name": "Raised spot UV", "short": "Gloss with dimension", "description": "A clear raised coating adds shine and a tactile accent.", "note": "Keep the varnish artwork separate from the colour artwork.", "image": "../library/gold-field.jpg", "referenceOnly": true }, { "id": "flatuv", "name": "Flat spot UV", "short": "A selective gloss", "description": "A flat gloss layer adds a contrast to a laminated surface.", "note": "Selected areas need their own mask or vector layer.", "image": "../library/editorial-type.jpg", "referenceOnly": true }, { "id": "doming", "name": "Domed detail", "short": "A clear dimensional accent", "description": "A clear resin accent creates a rounded, raised surface over a selected detail.", "note": "Describe the size and location for a suitability review.", "image": "../library/grace-rounded-pair.jpg", "referenceOnly": true }, { "id": "laser", "name": "Laser cutting", "short": "A fine cut outline", "description": "A laser follows a supplied outline to cut detailed shapes in the card.", "note": "Light and thick paper may show a tinted edge.", "image": "../library/playful-silhouette.jpg", "referenceOnly": true }, { "id": "nfc", "name": "NFC chip", "short": "A digital connection", "description": "Explore a card with an embedded chip for a tap-to-open digital destination.", "note": "Chip format, placement and link setup are confirmed in your quotation.", "image": "../library/blue-white-pair.jpg", "referenceOnly": true }, { "id": "engraving", "name": "Laser engraving", "short": "A precise surface mark", "description": "A laser creates a permanent mark on a compatible metal surface.", "note": "Keep engraved details in vector form where possible.", "image": "../library/charcoal-contrast.jpg", "referenceOnly": true }, { "id": "etching", "name": "Etching", "short": "A recessed metal detail", "description": "A controlled etching process removes selected areas of the metal surface.", "note": "Share the artwork and desired depth for review.", "image": "../library/geometric-relief.jpg", "referenceOnly": true }, { "id": "metalprint", "name": "Print on metal", "short": "Colour on a rigid surface", "description": "A printed colour layer brings an identity to a metal card.", "note": "Colours and coating are assessed on the chosen finish.", "image": "../library/orange-charcoal.jpg", "referenceOnly": true }, { "id": "screen", "name": "Screen colour", "short": "A deliberate colour layer", "description": "A screen-printed layer adds a controlled colour area to metal.", "note": "Supply spot-colour references and separate layers.", "image": "../library/red-circle-stack.jpg", "referenceOnly": true }, { "id": "inkcoat", "name": "Ink coating", "short": "An overall colour direction", "description": "A coating changes the overall surface colour of a metal card.", "note": "The colour and coating specification are confirmed before production.", "image": "../library/teal-type.jpg", "referenceOnly": true }, { "id": "lasernumber", "name": "Laser numbering", "short": "Each card, identified", "description": "Add a serial number or individual identifier through laser marking.", "note": "Provide the numbering range or a structured data file.", "image": "../library/architectural-relief.jpg", "referenceOnly": true }, { "id": "numbering", "name": "Printed numbering", "short": "Variable identifiers", "description": "Add different printed numbers to cards in the same series.", "note": "Share the numbering format, quantity and sequence.", "image": "../library/blue-print-stack.jpg", "referenceOnly": true }], "families": [{ "id": "cotton", "name": "Cotton Cardstock", "line": "Softness. With substance.", "description": "A tactile, absorbent surface for an impression you can feel. Explore five cotton weights and pair each with its own colour and finish options.", "photo": "quiet-relief", "features": ["Soft tactile surface", "Spot-colour letterpress", "300\u2013700 gsm"], "surfaces": ["Natural"], "mode": "spot" }, { "id": "uncoated", "name": "Uncoated fine paper", "line": "An honest surface.", "description": "A natural paper direction for expressive typography, printed colour and a surface that welcomes a handwritten note.", "photo": "citron-fibre", "features": ["Natural paper feel", "Full-colour printing", "Three thickness options"], "surfaces": ["Natural"], "mode": "full" }, { "id": "laminated", "name": "Coated & laminated", "line": "Choose the way it feels.", "description": "A printed card with a protective surface. Explore a quiet matte, a reflective gloss or a soft-touch direction.", "photo": "editorial-type", "image": "/shop/img/bc-laminated.webp", "features": ["Full-colour printing", "Matte, gloss & soft touch", "Selective foil and UV"], "surfaces": ["Matte", "Gloss"], "mode": "full" }, { "id": "pvc", "name": "PVC cards", "line": "Made for repeat encounters.", "description": "A durable plastic format for a card that is handled again and again. Compare three thicknesses and a matte, gloss or frosted surface.", "photo": null, "image": "/shop/img/bc-pvc.webp", "features": ["85.5 \xD7 54 mm format", "Rounded corners", "Selected NFC options"], "surfaces": ["frosted", "matte", "gloss"], "mode": "full" }, { "id": "metal", "name": "Metal cards", "line": "A different kind of weight.", "description": "Explore a rigid metal card, a brushed or reflective surface, and a mark engraved, etched or printed into the design.", "photo": null, "image": "/shop/img/bc-metal.webp", "features": ["0.3\u20131.0 mm thickness", "Brushed, matte & mirror", "Engraving & etching"], "surfaces": ["sandblasted", "matte", "mirror", "brushed"], "mode": "metal" }], "socials": { "instagram": "https://www.instagram.com/lacquera_01/", "facebook": "https://www.facebook.com/share/19Z6e3REoR/?mibextid=wwXIfr", "x": "https://x.com/Satin_wg", "telegram": "https://t.me/Satinoo1" } };

// server/private-pricing/config-retail-prices.js
window.LacqueraPrices = { "currency": "USD", "taxIncluded": false, "shippingIncluded": false, "variants": { "c300": { "family": "laminated", "confirmed": true, "minimum": 200, "quantities": [200, 500, 1e3, 2e3, 5e3], "tables": { "standard": { "200": 13, "500": 20, "1000": 30, "2000": 58, "3000": 84, "4000": 108, "5000": 130, "10000": 250 }, "square": { "200": 20, "500": 35, "1000": 60, "2000": 110, "3000": 150, "4000": 160, "5000": 175, "10000": 300 } }, "printingIncluded": true, "roundedIncluded": false }, "c320": { "family": "laminated", "confirmed": true, "minimum": 50, "quantities": [50, 100, 200, 500, 1e3, 2e3, 5e3], "tables": { "standard": { "50": 14, "100": 18, "200": 24, "500": 45, "1000": 80, "2000": 140, "3000": 195, "4000": 240, "5000": 275, "10000": 500 }, "square": { "50": 24, "100": 26, "200": 32, "500": 65, "1000": 120, "2000": 220, "3000": 300, "4000": 360, "5000": 400, "10000": 700 } }, "printingIncluded": true, "roundedIncluded": false }, "c640": { "family": "laminated", "confirmed": true, "minimum": 50, "quantities": [50, 100, 200, 500, 1e3, 2e3, 5e3], "tables": { "standard": { "50": 30, "100": 34, "200": 40, "500": 85, "1000": 160, "2000": 300, "3000": 420, "4000": 520, "5000": 600, "10000": 1100 }, "square": { "50": 40, "100": 44, "200": 50, "500": 110, "1000": 210, "2000": 400, "3000": 570, "4000": 720, "5000": 850, "10000": 1600 } }, "printingIncluded": true, "roundedIncluded": false }, "a300": { "family": "uncoated", "confirmed": true, "minimum": 200, "quantities": [200, 500, 1e3, 2e3, 5e3], "tables": { "standard": { "200": 18, "500": 25, "1000": 45, "2000": 88, "3000": 129, "4000": 168, "5000": 205, "10000": 400 }, "square": { "200": 28, "500": 50, "1000": 80, "2000": 150, "3000": 210, "4000": 260, "5000": 300, "10000": 550 } }, "printingIncluded": true, "roundedIncluded": false }, "a350": { "family": "uncoated", "confirmed": true, "minimum": 50, "quantities": [50, 100, 200, 500, 1e3, 2e3, 5e3], "tables": { "standard": { "50": 20, "100": 30, "200": 40, "500": 75, "1000": 120, "2000": 220, "3000": 300, "4000": 360, "5000": 400, "10000": 700 }, "square": { "50": 25, "100": 35, "200": 50, "500": 100, "1000": 160, "2000": 300, "3000": 420, "4000": 520, "5000": 600, "10000": 1100 } }, "printingIncluded": true, "roundedIncluded": false }, "a700": { "family": "uncoated", "confirmed": true, "minimum": 50, "quantities": [50, 100, 200, 500, 1e3, 2e3, 5e3], "tables": { "standard": { "50": 35, "100": 55, "200": 90, "500": 200, "1000": 300, "2000": 460, "3000": 630, "4000": 800, "5000": 950, "10000": 1800 }, "square": { "50": 40, "100": 65, "200": 110, "500": 250, "1000": 400, "2000": 660, "3000": 930, "4000": 1200, "5000": 1450, "10000": 2800 } }, "printingIncluded": true, "roundedIncluded": false }, "w300": { "family": "cotton", "confirmed": false, "minimum": 50, "quantities": [50, 100, 200, 500, 1e3, 2e3, 5e3], "tables": {}, "printingIncluded": false, "roundedIncluded": false }, "m360": { "family": "cotton", "confirmed": false, "minimum": 50, "quantities": [50, 100, 200, 500, 1e3, 2e3, 5e3], "tables": {}, "printingIncluded": false, "roundedIncluded": false }, "w450": { "family": "cotton", "confirmed": false, "minimum": 50, "quantities": [50, 100, 200, 500, 1e3, 2e3, 5e3], "tables": {}, "printingIncluded": false, "roundedIncluded": false }, "m530": { "family": "cotton", "confirmed": false, "minimum": 50, "quantities": [50, 100, 200, 500, 1e3, 2e3, 5e3], "tables": {}, "printingIncluded": false, "roundedIncluded": false }, "s700": { "family": "cotton", "confirmed": false, "minimum": 50, "quantities": [50, 100, 200, 500, 1e3, 2e3, 5e3], "tables": {}, "printingIncluded": false, "roundedIncluded": false }, "pvc038": { "family": "pvc", "confirmed": true, "minimum": 50, "quantities": [50, 100, 200, 500, 1e3, 2e3, 5e3], "tables": { "creditCard85_5x54": { "50": 30, "100": 32, "200": 36, "500": 80, "1000": 150, "2000": 280, "3000": 420, "4000": 520, "5000": 650, "10000": 1200 } }, "printingIncluded": true, "roundedIncluded": true }, "pvc076": { "family": "pvc", "confirmed": true, "minimum": 50, "quantities": [50, 100, 200, 500, 1e3, 2e3, 5e3], "tables": { "creditCard85_5x54": { "50": 80, "100": 86, "200": 96, "500": 180, "1000": 320, "2000": 600, "3000": 900, "4000": 1120, "5000": 1400, "10000": 2500 } }, "printingIncluded": true, "roundedIncluded": true }, "pvc084": { "family": "pvc", "confirmed": false, "minimum": 10, "quantities": [10, 20, 50, 100, 200, 500], "tables": {}, "printingIncluded": true, "roundedIncluded": true }, "m03": { "family": "metal", "confirmed": false, "minimum": 50, "quantities": [50, 100, 200, 500, 1e3], "tables": {}, "printingIncluded": false, "roundedIncluded": false }, "m05": { "family": "metal", "confirmed": false, "minimum": 50, "quantities": [50, 100, 200, 500, 1e3], "tables": {}, "printingIncluded": false, "roundedIncluded": false }, "m08": { "family": "metal", "confirmed": false, "minimum": 50, "quantities": [50, 100, 200, 500, 1e3], "tables": {}, "printingIncluded": false, "roundedIncluded": false }, "m10": { "family": "metal", "confirmed": false, "minimum": 50, "quantities": [50, 100, 200, 500, 1e3], "tables": {}, "printingIncluded": false, "roundedIncluded": false } }, "finishes": [{ "key": "laminated.hotFoil.c300", "id": "foil", "stocks": ["c300"], "multiplier": "perColorPerSide", "tiers": { "200": 0.1, "500": 0.09, "1000": 0.08, "2000": 0.08, "3000": 0.07, "4000": 0.07, "5000": 0.06, "10000": 0.06 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "laminated.hotFoil.c320_c640", "id": "foil", "stocks": ["c320", "c640"], "multiplier": "perColorPerSide", "tiers": { "50": 0.4, "100": 0.2, "200": 0.1, "500": 0.09, "1000": 0.08, "2000": 0.08, "3000": 0.07, "4000": 0.07, "5000": 0.06, "10000": 0.06 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "laminated.coldFoil", "id": "coldfoil", "stocks": ["c320", "c640"], "multiplier": "perColorPerSide", "tiers": { "50": 0.4, "100": 0.2, "200": 0.1, "500": 0.09, "1000": 0.08, "2000": 0.08, "3000": 0.07, "4000": 0.07, "5000": 0.06, "10000": 0.06 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "laminated.raisedUV", "id": "raiseduv", "stocks": ["c320", "c640"], "multiplier": "perSide", "tiers": { "50": 0.4, "100": 0.2, "200": 0.1, "500": 0.09, "1000": 0.08, "2000": 0.08, "3000": 0.07, "4000": 0.07, "5000": 0.06, "10000": 0.06 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "laminated.flatUV.standard", "id": "flatuv", "stocks": ["c300"], "multiplier": "perSide", "tiers": { "200": 0.075, "500": 0.07, "1000": 0.07, "2000": 0.051, "3000": 0.042, "4000": 0.038, "5000": 0.034, "10000": 0.025 }, "singleSideOnly": true, "standardMatteOnly": true, "thinCottonSingleSide": false }, { "key": "laminated.rounded.c300", "id": "rounded", "stocks": ["c300"], "multiplier": "perCard", "tiers": { "200": 0.035, "500": 0.03, "1000": 0.028, "2000": 0.026, "3000": 0.022, "4000": 0.021, "5000": 0.02, "10000": 0.018 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "laminated.rounded.c320_c640", "id": "rounded", "stocks": ["c320", "c640"], "multiplier": "perCard", "tiers": { "50": 0.14, "100": 0.07, "200": 0.035, "500": 0.03, "1000": 0.028, "2000": 0.026, "3000": 0.022, "4000": 0.021, "5000": 0.02, "10000": 0.018 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "laminated.edgePaint", "id": "edge", "stocks": ["c640"], "multiplier": "perCard", "tiers": { "50": 1, "100": 0.5, "200": 0.25, "500": 0.2, "1000": 0.18, "2000": 0.175, "3000": 0.17, "4000": 0.165, "5000": 0.16, "10000": 0.16 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "uncoated.hotFoil.a300", "id": "foil", "stocks": ["a300"], "multiplier": "perColorPerSide", "tiers": { "200": 0.1, "500": 0.09, "1000": 0.08, "2000": 0.08, "3000": 0.07, "4000": 0.07, "5000": 0.06, "10000": 0.06 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "uncoated.hotFoil.a350_a700", "id": "foil", "stocks": ["a350", "a700"], "multiplier": "perColorPerSide", "tiers": { "50": 0.4, "100": 0.2, "200": 0.1, "500": 0.09, "1000": 0.08, "2000": 0.08, "3000": 0.07, "4000": 0.07, "5000": 0.06, "10000": 0.06 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "uncoated.rounded.a300", "id": "rounded", "stocks": ["a300"], "multiplier": "perCard", "tiers": { "200": 0.035, "500": 0.03, "1000": 0.028, "2000": 0.026, "3000": 0.022, "4000": 0.021, "5000": 0.02, "10000": 0.018 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "uncoated.rounded.a350_a700", "id": "rounded", "stocks": ["a350", "a700"], "multiplier": "perCard", "tiers": { "50": 0.14, "100": 0.07, "200": 0.035, "500": 0.03, "1000": 0.028, "2000": 0.026, "3000": 0.022, "4000": 0.021, "5000": 0.02, "10000": 0.018 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "uncoated.edgePaint", "id": "edge", "stocks": ["a700"], "multiplier": "perCard", "tiers": { "50": 1, "100": 0.5, "200": 0.25, "500": 0.2, "1000": 0.18, "2000": 0.175, "3000": 0.17, "4000": 0.165, "5000": 0.16, "10000": 0.16 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "cotton.hotFoil", "id": "foil", "stocks": ["w300", "m360", "w450", "m530", "s700"], "multiplier": "perColorPerSide", "tiers": { "50": 0.3958, "100": 0.2083, "200": 0.125, "1000": 0.0875 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "cotton.deboss", "id": "deboss", "stocks": ["w300", "m360", "w450", "m530", "s700"], "multiplier": "perSide", "tiers": { "50": 0.3958, "100": 0.2083, "200": 0.125, "1000": 0.0875 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": true }, { "key": "cotton.doming", "id": "doming", "stocks": ["w300", "m360", "w450", "m530", "s700"], "multiplier": "perSide", "tiers": { "50": 0.475, "100": 0.25, "200": 0.15, "500": 0.125, "1000": 0.105, "2000": 0.1025, "3000": 0.1, "4000": 0.0975, "5000": 0.095 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "cotton.dieCut", "id": "diecut", "stocks": ["w300", "m360", "w450", "m530", "s700"], "multiplier": "perCard", "tiers": { "50": 1, "100": 0.5, "200": 0.25, "500": 0.2, "1000": 0.18, "2000": 0.175, "3000": 0.17, "4000": 0.165, "5000": 0.16 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "cotton.laserCut", "id": "laser", "stocks": ["w300", "m360", "w450", "m530", "s700"], "multiplier": "perCard", "tiers": { "50": 1, "100": 0.5, "200": 0.25, "500": 0.2, "1000": 0.18, "2000": 0.175, "3000": 0.17, "4000": 0.165, "5000": 0.16 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "cotton.edgePaint", "id": "edge", "stocks": ["m360", "m530", "s700"], "multiplier": "perCard", "tiers": { "50": 1, "100": 0.5, "200": 0.25, "500": 0.2, "1000": 0.18, "2000": 0.175, "3000": 0.17, "4000": 0.165, "5000": 0.16 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "cotton.duplex", "id": "duplex", "stocks": ["w300", "m360", "w450", "m530", "s700"], "multiplier": "perCard", "tiers": { "50": 1, "100": 0.5, "200": 0.25, "500": 0.2, "1000": 0.18, "2000": 0.175, "3000": 0.17, "4000": 0.165, "5000": 0.16 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "cotton.rounded", "id": "rounded", "stocks": ["w300", "m360", "w450", "m530", "s700"], "multiplier": "perCard", "tiers": { "50": 0.14, "100": 0.07, "200": 0.035, "500": 0.03, "1000": 0.028, "2000": 0.026, "3000": 0.022, "4000": 0.021, "5000": 0.02 }, "singleSideOnly": false, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "pvc.laserNumber", "id": "lasernumber", "stocks": ["pvc038", "pvc076"], "multiplier": "perSide", "tiers": { "50": 0.24, "100": 0.12, "200": 0.07, "500": 0.06, "1000": 0.05, "2000": 0.05, "3000": 0.045, "4000": 0.045, "5000": 0.04, "10000": 0.04 }, "singleSideOnly": true, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "pvc.printedNumber", "id": "numbering", "stocks": ["pvc038", "pvc076"], "multiplier": "perSide", "tiers": { "50": 0.24, "100": 0.12, "200": 0.07, "500": 0.06, "1000": 0.05, "2000": 0.05, "3000": 0.045, "4000": 0.045, "5000": 0.04, "10000": 0.04 }, "singleSideOnly": true, "standardMatteOnly": false, "thinCottonSingleSide": false }, { "key": "pvc.hotFoil", "id": "foil", "stocks": ["pvc076"], "multiplier": "perSide", "tiers": { "50": 0.4, "100": 0.2, "200": 0.1, "500": 0.09, "1000": 0.08, "2000": 0.08, "3000": 0.07, "4000": 0.07, "5000": 0.06, "10000": 0.06 }, "singleSideOnly": true, "standardMatteOnly": false, "thinCottonSingleSide": false }] };

// server/private-pricing/config-pricing.js
(() => {
  "use strict";
  const data = window.LacqueraPrices, cat = window.LacqueraCatalog;
  const money2 = /* @__PURE__ */ __name((n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n), "money");
  const round = /* @__PURE__ */ __name((n) => Math.round((n + Number.EPSILON) * 100) / 100, "round");
  function calculate(s) {
    const v2 = data?.variants[s.paper], qty = Number(s.quantity), designs = Number(s.designs || 1), lines = [], pending = [];
    const cotton = v2?.family === "cotton", cottonPrices = globalThis.LacqueraCottonPricing;
    const add = /* @__PURE__ */ __name((label, amount) => lines.push({ label, amount: cotton ? amount * designs : round(amount * designs) }), "add"), wait = /* @__PURE__ */ __name((t) => {
      if (!pending.includes(t)) pending.push(t);
    }, "wait");
    if (s.request === "samples") return { lines: [], pending: ["The standard sample kit is free. Shipping is confirmed for your destination; exact sample contents depend on availability."], subtotal: 0, complete: false };
    if (!v2 || !Number.isInteger(qty) || qty < 1 || !Number.isInteger(designs) || designs < 1) return { lines: [], pending: ["Choose a valid quantity and number of designs."], subtotal: 0, complete: false };
    const format = v2.family === "pvc" ? "creditCard85_5x54" : s.size;
    const base = cotton ? cottonPrices?.base(s.paper, qty) : v2.tables[format]?.[qty];
    if (cotton && (!v2.quantities.includes(qty) || !["standard", "square"].includes(s.size) || base == null)) wait("This size or quantity needs a custom quotation.");
    else if (cotton) add(`${qty.toLocaleString("en-US")} cards \xD7 ${designs} design${designs === 1 ? "" : "s"} \xB7 cotton stock`, base * qty * cottonPrices.markup);
    else if (!v2.confirmed) wait(v2.family === "metal" ? "Metal surface, printing and production specification: price pending confirmation." : "NFC stock and chip specification: price pending confirmation.");
    else if (base === void 0) wait("This size or quantity needs a custom quotation.");
    else add(`${qty.toLocaleString("en-US")} cards \xD7 ${designs} design${designs === 1 ? "" : "s"} \xB7 stock & full-colour print`, base);
    if (qty < v2.minimum) wait(`This stock starts at ${v2.minimum} cards per design. Ask the studio about smaller runs.`);
    if (s.size === "custom") wait("Custom dimensions and any size-dependent finishing: price pending confirmation.");
    if (s.request === "design") wait("Studio design assistance: price and scope pending confirmation.");
    if (cotton) {
      const front = Number(s.front), back = Number(s.back), spot = cottonPrices?.finish("spot", qty);
      if (![0, 1, 2, 3].includes(front) || ![0, 1, 2, 3].includes(back)) wait("Spot-colour selection needs confirmation.");
      else if (spot == null) wait("Spot-colour printing: price pending confirmation.");
      else for (const [side, colours] of [["Front", front], ["Back", back]]) {
        add(`${side} printing · ${colours ? `${colours} spot colour${colours === 1 ? "" : "s"}` : "no ink"}`, spot * qty * colours * cottonPrices.markup);
      }
    }
    const f2 = [...s.finishes || []];
    if (s.corners === "rounded" && !v2.roundedIncluded) f2.push("rounded");
    const sides = s.finishSide === "both" ? 2 : 1;
    for (const id of f2) {
      const label = id === "rounded" ? "Rounded corners" : cat?.finishes.find((x) => x.id === id)?.name || id;
      const table2 = data.finishes.find((t) => t.id === id && t.stocks.includes(s.paper));
      const unit = cotton ? cottonPrices?.finish(id, qty) : table2?.tiers[qty];
      const special = (cotton ? !cat.papers.find((p2) => p2.id === s.paper)?.finishes.includes(id) && id !== "rounded" : !table2) || unit == null || s.size === "custom" || table2?.singleSideOnly && sides === 2 || table2?.standardMatteOnly && (s.size !== "standard" || s.surface.toLowerCase() !== "matte") || (table2?.thinCottonSingleSide || cotton && ["deboss", "emboss"].includes(id)) && ["w300", "m360"].includes(s.paper) && sides === 2 || ["foil", "coldfoil"].includes(id) && /custom|other/i.test(s.foil) || id === "edge" && s.edge === "Custom colour";
      if (special) {
        wait(label + ": price / suitability pending confirmation.");
        continue;
      }
      const perCard = cotton ? !["foil", "deboss", "doming"].includes(id) : table2.multiplier === "perCard";
      const multiplier = perCard ? 1 : sides;
      add(label + (["foil", "coldfoil"].includes(id) ? " \xB7 1 colour" : "") + (!perCard ? ` \xB7 ${sides} side${sides === 1 ? "" : "s"}` : ""), unit * qty * multiplier * (cotton ? cottonPrices.markup : 1));
    }
    if (s.artwork === "Designed online (free)") {
    } else if (s.artwork && s.artwork !== "Print-ready artwork") wait("Artwork direction and any additional design scope are confirmed by the studio.");
    const subtotal = round(lines.reduce((n, l2) => n + l2.amount, 0));
    return { lines, pending, subtotal, complete: pending.length === 0, quantity: qty * designs };
  }
  __name(calculate, "calculate");
  function snapshot(form) {
    const get = /* @__PURE__ */ __name((n) => form.elements.namedItem(n)?.value || "", "get");
    return Object.fromEntries(["paper", "size", "width", "height", "tone", "surface", "corners", "front", "back", "foil", "edge", "finishSide", "request", "designs", "artwork"].map((n) => [n, get(n)]).concat([["quantity", get("quantity") === "custom" ? get("customQuantity") : get("quantity")], ["finishes", [...form.querySelectorAll("[name=finishes]:checked")].map((x) => x.value)]]));
  }
  __name(snapshot, "snapshot");
  function summary(result) {
    return [...result.lines.map((l2) => [l2.label, money2(l2.amount)]), [result.complete ? "Configured price (USD)" : "Known items subtotal (USD)", result.lines.length ? money2(result.subtotal) : "Pending confirmation"], ...result.pending.map((p2) => ["Pending", p2]), ["Exclusions", "Tax and shipping are excluded. Artwork and production suitability are reviewed before confirmation."]];
  }
  __name(summary, "summary");
  function render(form) {
    const box = document.querySelector("#live-price");
    if (!box) return;
    const r = calculate(snapshot(form));
    const select = box.querySelector("#price-quantity"), source = form.elements.namedItem("quantity");
    if (select && source) {
      select.replaceChildren(...[...source.options].map((o) => o.cloneNode(true)));
      select.value = source.value;
      select.disabled = form.elements.namedItem("request").value === "samples";
    }
    box.classList.toggle("price-pending", !r.complete);
    box.querySelector("[data-price-label]").textContent = r.complete ? "YOUR CONFIGURED PRICE" : "PRICE TO CONFIRM";
    box.querySelector("[data-price-total]").textContent = r.lines.length ? money2(r.subtotal) : "Let\u2019s confirm";
    box.querySelector("[data-price-caption]").textContent = r.complete ? "USD \xB7 " + r.quantity.toLocaleString("en-US") + " cards total" : r.lines.length ? "Known items only \xB7 this is not the full quotation" : "Your selected details will be reviewed by the studio.";
    const list = box.querySelector("[data-price-lines]");
    list.replaceChildren();
    summary(r).slice(0, -1).forEach(([label, value]) => {
      const row = document.createElement("div"), a3 = document.createElement("span"), b2 = document.createElement("span");
      a3.textContent = label;
      b2.textContent = value;
      row.append(a3, b2);
      list.append(row);
    });
  }
  __name(render, "render");
  window.LacqueraPricing = { calculate, snapshot, summary, render, money: money2 };
})();

// server/config-price.ts
var CONFIG_ID = "card-config";
var KEYS = ["paper", "size", "width", "height", "tone", "surface", "corners", "front", "back", "foil", "edge", "finishSide", "request", "designs", "artwork", "quantity", "finishes"];
function priceConfig(sel, customQuote = false) {
  if (sel?.designQuantities !== void 0) {
    try {
      const rows = designQuantities(sel, "quantity");
      const { designQuantities: ignored, ...single } = sel;
      const parts = rows.map((quantity) => priceConfig({ ...single, quantity, designs: 1 }, customQuote));
      const invalid3 = parts.find((part) => !part.ok);
      if (invalid3) return invalid3;
      const total = Math.round(parts.reduce((sum, part) => sum + part.total, 0) * 100) / 100;
      return {
        ok: true,
        errors: [],
        total,
        qty: Number(sel.quantity),
        quoted: [],
        name: "Custom business cards",
        lines: parts.flatMap((part, index) => [{ label: designSummary([rows[index]], "en", "cards").replace("Design 1:", `Design ${index + 1}:`), amount: 0 }, ...part.lines])
      };
    } catch (error) {
      return { ok: false, errors: [error instanceof Error ? error.message : "Invalid design quantities."], total: 0, qty: 0, quoted: [], lines: [], name: "Custom business cards" };
    }
  }
  const w2 = globalThis;
  const s = {};
  for (const k of KEYS) if (sel && sel[k] !== void 0) s[k] = sel[k];
  s.finishes = Array.isArray(s.finishes) ? s.finishes.map(String) : [];
  for (const k of KEYS) if (k !== "finishes" && typeof s[k] !== "string" && typeof s[k] !== "number") s[k] = "";
  const stockAliases = { wilde300: "w300", wilde450: "w450", montericca360: "m360", montericca530: "m530", sumi700: "s700" };
  s.paper = stockAliases[String(s.paper)] || s.paper;
  if (s.foil === "Rose gold") s.foil = "09";
  if (s.foil === "Matte gold") s.foil = "06";
  if (s.edge === "Navy blue") s.edge = "09 blue";
  if (s.request === "samples") return { ok: false, errors: ["Sample kits are free; no payment is needed."], lines: [], total: 0, quoted: [], name: "Custom business cards" };
  const paper = w2.LacqueraCatalog.papers.find((p2) => p2.id === s.paper);
  if (paper && !s.tone) return { ok: false, errors: ["This older cart item needs a paper colour. Remove it and configure it again."], lines: [], total: 0, quoted: [], name: "Custom business cards" };
  const family = paper && w2.LacqueraCatalog.families.find((f2) => f2.id === paper.family);
  const finish = s.finishes;
  const integer2 = /* @__PURE__ */ __name((v2, min, max) => Number.isSafeInteger(Number(v2)) && Number(v2) >= min && Number(v2) <= max, "integer");
  const print = family?.mode === "spot" ? ["0", "1", "2", "3"] : family?.mode === "metal" ? ["0", "full", "screen"] : ["0", "full"];
  const invalid2 = !paper || !paper.surfaces.includes(s.surface) || !paper.tones.some((t) => t.id === s.tone) || !["standard", "square", "custom"].includes(String(s.size)) || !["square", "rounded"].includes(String(s.corners)) || ["pvc", "metal"].includes(paper?.family) && s.corners !== "rounded" || paper?.family === "pvc" && (s.size !== "standard" || s.front !== "full" || s.back !== "full") || !print.includes(String(s.front)) || !print.includes(String(s.back)) || !["front", "back", "both"].includes(String(s.finishSide)) || !["Warm gold", "Silver", "09", "06", "Other / to discuss"].includes(String(s.foil)) || !["09 blue", "Black", "Red", "Gold tone", "Custom colour"].includes(String(s.edge)) || !["cards", "design"].includes(String(s.request)) || !["Print-ready artwork", "Designed online (free)", "I am exploring materials first"].includes(String(s.artwork)) || !integer2(s.quantity, 1, 1e6) || !integer2(s.designs, 1, 1e3) || finish.length > 12 || new Set(finish).size !== finish.length || finish.some((id) => !paper?.finishes.includes(id));
  const dimensionsInvalid = customQuote && s.size === "custom" && ![s.width, s.height].every((n) => Number.isFinite(Number(n)) && Number(n) >= 18 && Number(n) <= 300);
  if (invalid2 || dimensionsInvalid) return { ok: false, errors: ["Please check your card configuration."], lines: [], total: 0, quoted: [], name: "Custom business cards" };
  const r = w2.LacqueraPricing.calculate(s);
  const lines = [...r.lines, ...r.pending.map((p2) => ({ label: p2, amount: null }))];
  if (customQuote) {
    const tone = paper.tones.find((t) => t.id === s.tone);
    const configuration2 = [
      { label: `${s.quantity} cards \xD7 ${s.designs} designs = ${Number(s.quantity) * Number(s.designs)} cards \xB7 ${paper.name} \xB7 ${tone.name} \xB7 ${s.surface} \xB7 ${s.size === "custom" ? s.width + " \xD7 " + s.height + " mm" : s.size} \xB7 ${s.corners} corners`, amount: null },
      { label: `Printing: front ${s.front}, back ${s.back} \xB7 finishes: ${finish.join(", ") || "none"} \xB7 placement: ${s.finishSide} \xB7 foil: ${s.foil} \xB7 edge: ${s.edge}`, amount: null },
      { label: `Request: ${s.request} \xB7 artwork: ${s.artwork} \xB7 all selected configuration included in the custom total; production details reviewed with proof`, amount: null }
    ];
    return { ok: true, errors: [], lines: configuration2, total: r.subtotal, qty: Number(s.quantity) * Number(s.designs), quoted: [], name: "Custom business cards" };
  }
  if (!r.complete || !r.lines.length || !(r.subtotal > 0)) return { ok: false, errors: ["This selection needs a quotation first."], lines, total: 0, quoted: r.pending, name: "Custom business cards" };
  return { ok: true, errors: [], lines, total: r.subtotal, quoted: r.pending, name: "Custom business cards" };
}
__name(priceConfig, "priceConfig");

// server/puzzle-images.json
var puzzle_images_default = [{ key: "58219d7bf62f380406", x: 210, y: 28 }, { key: "5437fafe0c4aa55609", x: 186, y: 21 }, { key: "5a49b11ce6731ff823", x: 267, y: 30 }, { key: "00f14ae2a03ca8fe0c", x: 175, y: 43 }, { key: "2ddcda37590be1a1b6", x: 124, y: 95 }, { key: "d2013758f85d54dff0", x: 310, y: 71 }, { key: "f72b66752d90e112a4", x: 158, y: 61 }, { key: "8a1c2c99055e064e11", x: 198, y: 64 }, { key: "7fedb1dc11f7ee6474", x: 120, y: 25 }, { key: "f7c494c052457fd4b2", x: 235, y: 75 }, { key: "01c5e0b699513bf52a", x: 120, y: 80 }, { key: "45d18088181fc1a7ab", x: 154, y: 66 }, { key: "bef87949abad6efffb", x: 279, y: 26 }, { key: "d3ce43bc995d41ef4f", x: 368, y: 43 }, { key: "2281113227f4f69912", x: 345, y: 25 }, { key: "aa1bdd6fbedce429d7", x: 225, y: 85 }, { key: "7e8db48692ddc4e9a5", x: 263, y: 20 }, { key: "59d223378e0d73023a", x: 353, y: 97 }, { key: "df61c704b2c2962657", x: 387, y: 80 }, { key: "29f49678205db8c19d", x: 139, y: 47 }, { key: "b384c8c0e66f8bea64", x: 378, y: 41 }, { key: "e3bddf5fcc1c3fb4bc", x: 316, y: 31 }, { key: "20d92ea6da91f9367e", x: 161, y: 96 }, { key: "970b7c02c558a9a958", x: 181, y: 94 }, { key: "a92d4accf68a1b3809", x: 181, y: 41 }, { key: "ec6e0714c4e6cdddbd", x: 143, y: 30 }, { key: "b889d2334e331d8a0b", x: 327, y: 65 }, { key: "3a47ba7d4924915445", x: 223, y: 99 }, { key: "6ccc2e4942926f8241", x: 311, y: 37 }, { key: "1b4bd17c17b16b18e5", x: 281, y: 80 }, { key: "2167e7986dd81db0fb", x: 242, y: 74 }, { key: "7012fe868271b54533", x: 364, y: 99 }];

// node_modules/@noble/hashes/utils.js
function isBytes(a3) {
  return a3 instanceof Uint8Array || ArrayBuffer.isView(a3) && a3.constructor.name === "Uint8Array";
}
__name(isBytes, "isBytes");
function anumber(n, title = "") {
  if (!Number.isSafeInteger(n) || n < 0) {
    const prefix3 = title && `"${title}" `;
    throw new Error(`${prefix3}expected integer >= 0, got ${n}`);
  }
}
__name(anumber, "anumber");
function abytes(value, length, title = "") {
  const bytes = isBytes(value);
  const len = value?.length;
  const needsLen = length !== void 0;
  if (!bytes || needsLen && len !== length) {
    const prefix3 = title && `"${title}" `;
    const ofLen = needsLen ? ` of length ${length}` : "";
    const got = bytes ? `length=${len}` : `type=${typeof value}`;
    throw new Error(prefix3 + "expected Uint8Array" + ofLen + ", got " + got);
  }
  return value;
}
__name(abytes, "abytes");
function ahash(h) {
  if (typeof h !== "function" || typeof h.create !== "function")
    throw new Error("Hash must wrapped by utils.createHasher");
  anumber(h.outputLen);
  anumber(h.blockLen);
}
__name(ahash, "ahash");
function aexists(instance, checkFinished = true) {
  if (instance.destroyed)
    throw new Error("Hash instance has been destroyed");
  if (checkFinished && instance.finished)
    throw new Error("Hash#digest() has already been called");
}
__name(aexists, "aexists");
function aoutput(out, instance) {
  abytes(out, void 0, "digestInto() output");
  const min = instance.outputLen;
  if (out.length < min) {
    throw new Error('"digestInto() output" expected to be of length >=' + min);
  }
}
__name(aoutput, "aoutput");
function clean(...arrays) {
  for (let i = 0; i < arrays.length; i++) {
    arrays[i].fill(0);
  }
}
__name(clean, "clean");
function createView(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
__name(createView, "createView");
function rotr(word, shift) {
  return word << 32 - shift | word >>> shift;
}
__name(rotr, "rotr");
function rotl(word, shift) {
  return word << shift | word >>> 32 - shift >>> 0;
}
__name(rotl, "rotl");
var hasHexBuiltin = /* @__PURE__ */ (() => (
  // @ts-ignore
  typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function"
))();
var hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
function bytesToHex(bytes) {
  abytes(bytes);
  if (hasHexBuiltin)
    return bytes.toHex();
  let hex6 = "";
  for (let i = 0; i < bytes.length; i++) {
    hex6 += hexes[bytes[i]];
  }
  return hex6;
}
__name(bytesToHex, "bytesToHex");
var nextTick = /* @__PURE__ */ __name(async () => {
}, "nextTick");
async function asyncLoop(iters, tick, cb) {
  let ts = Date.now();
  for (let i = 0; i < iters; i++) {
    cb(i);
    const diff = Date.now() - ts;
    if (diff >= 0 && diff < tick)
      continue;
    await nextTick();
    ts += diff;
  }
}
__name(asyncLoop, "asyncLoop");
function utf8ToBytes(str3) {
  if (typeof str3 !== "string")
    throw new Error("string expected");
  return new Uint8Array(new TextEncoder().encode(str3));
}
__name(utf8ToBytes, "utf8ToBytes");
function kdfInputToBytes(data, errorTitle = "") {
  if (typeof data === "string")
    return utf8ToBytes(data);
  return abytes(data, void 0, errorTitle);
}
__name(kdfInputToBytes, "kdfInputToBytes");
function checkOpts(defaults2, opts) {
  if (opts !== void 0 && {}.toString.call(opts) !== "[object Object]")
    throw new Error("options must be object or undefined");
  const merged = Object.assign(defaults2, opts);
  return merged;
}
__name(checkOpts, "checkOpts");
function createHasher(hashCons, info = {}) {
  const hashC = /* @__PURE__ */ __name((msg, opts) => hashCons(opts).update(msg).digest(), "hashC");
  const tmp = hashCons(void 0);
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.create = (opts) => hashCons(opts);
  Object.assign(hashC, info);
  return Object.freeze(hashC);
}
__name(createHasher, "createHasher");
var oidNist = /* @__PURE__ */ __name((suffix) => ({
  oid: Uint8Array.from([6, 9, 96, 134, 72, 1, 101, 3, 4, 2, suffix])
}), "oidNist");

// node_modules/@noble/hashes/hmac.js
var _HMAC = class {
  static {
    __name(this, "_HMAC");
  }
  oHash;
  iHash;
  blockLen;
  outputLen;
  finished = false;
  destroyed = false;
  constructor(hash2, key) {
    ahash(hash2);
    abytes(key, void 0, "key");
    this.iHash = hash2.create();
    if (typeof this.iHash.update !== "function")
      throw new Error("Expected instance of class which extends utils.Hash");
    this.blockLen = this.iHash.blockLen;
    this.outputLen = this.iHash.outputLen;
    const blockLen = this.blockLen;
    const pad = new Uint8Array(blockLen);
    pad.set(key.length > blockLen ? hash2.create().update(key).digest() : key);
    for (let i = 0; i < pad.length; i++)
      pad[i] ^= 54;
    this.iHash.update(pad);
    this.oHash = hash2.create();
    for (let i = 0; i < pad.length; i++)
      pad[i] ^= 54 ^ 92;
    this.oHash.update(pad);
    clean(pad);
  }
  update(buf) {
    aexists(this);
    this.iHash.update(buf);
    return this;
  }
  digestInto(out) {
    aexists(this);
    abytes(out, this.outputLen, "output");
    this.finished = true;
    this.iHash.digestInto(out);
    this.oHash.update(out);
    this.oHash.digestInto(out);
    this.destroy();
  }
  digest() {
    const out = new Uint8Array(this.oHash.outputLen);
    this.digestInto(out);
    return out;
  }
  _cloneInto(to) {
    to ||= Object.create(Object.getPrototypeOf(this), {});
    const { oHash, iHash, finished, destroyed, blockLen, outputLen } = this;
    to = to;
    to.finished = finished;
    to.destroyed = destroyed;
    to.blockLen = blockLen;
    to.outputLen = outputLen;
    to.oHash = oHash._cloneInto(to.oHash);
    to.iHash = iHash._cloneInto(to.iHash);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
  destroy() {
    this.destroyed = true;
    this.oHash.destroy();
    this.iHash.destroy();
  }
};
var hmac = /* @__PURE__ */ __name((hash2, key, message2) => new _HMAC(hash2, key).update(message2).digest(), "hmac");
hmac.create = (hash2, key) => new _HMAC(hash2, key);

// node_modules/@noble/hashes/pbkdf2.js
function pbkdf2Init(hash2, _password, _salt, _opts) {
  ahash(hash2);
  const opts = checkOpts({ dkLen: 32, asyncTick: 10 }, _opts);
  const { c: c2, dkLen, asyncTick } = opts;
  anumber(c2, "c");
  anumber(dkLen, "dkLen");
  anumber(asyncTick, "asyncTick");
  if (c2 < 1)
    throw new Error("iterations (c) must be >= 1");
  const password = kdfInputToBytes(_password, "password");
  const salt = kdfInputToBytes(_salt, "salt");
  const DK = new Uint8Array(dkLen);
  const PRF = hmac.create(hash2, password);
  const PRFSalt = PRF._cloneInto().update(salt);
  return { c: c2, dkLen, asyncTick, DK, PRF, PRFSalt };
}
__name(pbkdf2Init, "pbkdf2Init");
function pbkdf2Output(PRF, PRFSalt, DK, prfW, u2) {
  PRF.destroy();
  PRFSalt.destroy();
  if (prfW)
    prfW.destroy();
  clean(u2);
  return DK;
}
__name(pbkdf2Output, "pbkdf2Output");
async function pbkdf2Async(hash2, password, salt, opts) {
  const { c: c2, dkLen, asyncTick, DK, PRF, PRFSalt } = pbkdf2Init(hash2, password, salt, opts);
  let prfW;
  const arr = new Uint8Array(4);
  const view = createView(arr);
  const u2 = new Uint8Array(PRF.outputLen);
  for (let ti = 1, pos = 0; pos < dkLen; ti++, pos += PRF.outputLen) {
    const Ti = DK.subarray(pos, pos + PRF.outputLen);
    view.setInt32(0, ti, false);
    (prfW = PRFSalt._cloneInto(prfW)).update(arr).digestInto(u2);
    Ti.set(u2.subarray(0, Ti.length));
    await asyncLoop(c2 - 1, asyncTick, () => {
      PRF._cloneInto(prfW).update(u2).digestInto(u2);
      for (let i = 0; i < Ti.length; i++)
        Ti[i] ^= u2[i];
    });
  }
  return pbkdf2Output(PRF, PRFSalt, DK, prfW, u2);
}
__name(pbkdf2Async, "pbkdf2Async");

// node_modules/@noble/hashes/_md.js
function Chi(a3, b2, c2) {
  return a3 & b2 ^ ~a3 & c2;
}
__name(Chi, "Chi");
function Maj(a3, b2, c2) {
  return a3 & b2 ^ a3 & c2 ^ b2 & c2;
}
__name(Maj, "Maj");
var HashMD = class {
  static {
    __name(this, "HashMD");
  }
  blockLen;
  outputLen;
  padOffset;
  isLE;
  // For partial updates less than block size
  buffer;
  view;
  finished = false;
  length = 0;
  pos = 0;
  destroyed = false;
  constructor(blockLen, outputLen, padOffset, isLE) {
    this.blockLen = blockLen;
    this.outputLen = outputLen;
    this.padOffset = padOffset;
    this.isLE = isLE;
    this.buffer = new Uint8Array(blockLen);
    this.view = createView(this.buffer);
  }
  update(data) {
    aexists(this);
    abytes(data);
    const { view, buffer, blockLen } = this;
    const len = data.length;
    for (let pos = 0; pos < len; ) {
      const take = Math.min(blockLen - this.pos, len - pos);
      if (take === blockLen) {
        const dataView = createView(data);
        for (; blockLen <= len - pos; pos += blockLen)
          this.process(dataView, pos);
        continue;
      }
      buffer.set(data.subarray(pos, pos + take), this.pos);
      this.pos += take;
      pos += take;
      if (this.pos === blockLen) {
        this.process(view, 0);
        this.pos = 0;
      }
    }
    this.length += data.length;
    this.roundClean();
    return this;
  }
  digestInto(out) {
    aexists(this);
    aoutput(out, this);
    this.finished = true;
    const { buffer, view, blockLen, isLE } = this;
    let { pos } = this;
    buffer[pos++] = 128;
    clean(this.buffer.subarray(pos));
    if (this.padOffset > blockLen - pos) {
      this.process(view, 0);
      pos = 0;
    }
    for (let i = pos; i < blockLen; i++)
      buffer[i] = 0;
    view.setBigUint64(blockLen - 8, BigInt(this.length * 8), isLE);
    this.process(view, 0);
    const oview = createView(out);
    const len = this.outputLen;
    if (len % 4)
      throw new Error("_sha2: outputLen must be aligned to 32bit");
    const outLen = len / 4;
    const state = this.get();
    if (outLen > state.length)
      throw new Error("_sha2: outputLen bigger than state");
    for (let i = 0; i < outLen; i++)
      oview.setUint32(4 * i, state[i], isLE);
  }
  digest() {
    const { buffer, outputLen } = this;
    this.digestInto(buffer);
    const res = buffer.slice(0, outputLen);
    this.destroy();
    return res;
  }
  _cloneInto(to) {
    to ||= new this.constructor();
    to.set(...this.get());
    const { blockLen, buffer, length, finished, destroyed, pos } = this;
    to.destroyed = destroyed;
    to.finished = finished;
    to.length = length;
    to.pos = pos;
    if (length % blockLen)
      to.buffer.set(buffer);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
};
var SHA256_IV = /* @__PURE__ */ Uint32Array.from([
  1779033703,
  3144134277,
  1013904242,
  2773480762,
  1359893119,
  2600822924,
  528734635,
  1541459225
]);

// node_modules/@noble/hashes/sha2.js
var SHA256_K = /* @__PURE__ */ Uint32Array.from([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
var SHA256_W = /* @__PURE__ */ new Uint32Array(64);
var SHA2_32B = class extends HashMD {
  static {
    __name(this, "SHA2_32B");
  }
  constructor(outputLen) {
    super(64, outputLen, 8, false);
  }
  get() {
    const { A: A2, B, C, D, E: E2, F, G, H } = this;
    return [A2, B, C, D, E2, F, G, H];
  }
  // prettier-ignore
  set(A2, B, C, D, E2, F, G, H) {
    this.A = A2 | 0;
    this.B = B | 0;
    this.C = C | 0;
    this.D = D | 0;
    this.E = E2 | 0;
    this.F = F | 0;
    this.G = G | 0;
    this.H = H | 0;
  }
  process(view, offset) {
    for (let i = 0; i < 16; i++, offset += 4)
      SHA256_W[i] = view.getUint32(offset, false);
    for (let i = 16; i < 64; i++) {
      const W15 = SHA256_W[i - 15];
      const W2 = SHA256_W[i - 2];
      const s0 = rotr(W15, 7) ^ rotr(W15, 18) ^ W15 >>> 3;
      const s1 = rotr(W2, 17) ^ rotr(W2, 19) ^ W2 >>> 10;
      SHA256_W[i] = s1 + SHA256_W[i - 7] + s0 + SHA256_W[i - 16] | 0;
    }
    let { A: A2, B, C, D, E: E2, F, G, H } = this;
    for (let i = 0; i < 64; i++) {
      const sigma1 = rotr(E2, 6) ^ rotr(E2, 11) ^ rotr(E2, 25);
      const T1 = H + sigma1 + Chi(E2, F, G) + SHA256_K[i] + SHA256_W[i] | 0;
      const sigma0 = rotr(A2, 2) ^ rotr(A2, 13) ^ rotr(A2, 22);
      const T2 = sigma0 + Maj(A2, B, C) | 0;
      H = G;
      G = F;
      F = E2;
      E2 = D + T1 | 0;
      D = C;
      C = B;
      B = A2;
      A2 = T1 + T2 | 0;
    }
    A2 = A2 + this.A | 0;
    B = B + this.B | 0;
    C = C + this.C | 0;
    D = D + this.D | 0;
    E2 = E2 + this.E | 0;
    F = F + this.F | 0;
    G = G + this.G | 0;
    H = H + this.H | 0;
    this.set(A2, B, C, D, E2, F, G, H);
  }
  roundClean() {
    clean(SHA256_W);
  }
  destroy() {
    this.set(0, 0, 0, 0, 0, 0, 0, 0);
    clean(this.buffer);
  }
};
var _SHA256 = class extends SHA2_32B {
  static {
    __name(this, "_SHA256");
  }
  // We cannot use array here since array allows indexing by variable
  // which means optimizer/compiler cannot use registers.
  A = SHA256_IV[0] | 0;
  B = SHA256_IV[1] | 0;
  C = SHA256_IV[2] | 0;
  D = SHA256_IV[3] | 0;
  E = SHA256_IV[4] | 0;
  F = SHA256_IV[5] | 0;
  G = SHA256_IV[6] | 0;
  H = SHA256_IV[7] | 0;
  constructor() {
    super(32);
  }
};
var sha256 = /* @__PURE__ */ createHasher(
  () => new _SHA256(),
  /* @__PURE__ */ oidNist(1)
);

// server/customer-credentials.ts
var encoder = new TextEncoder();
var hex = /* @__PURE__ */ __name((bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(""), "hex");
var decodeHex = /* @__PURE__ */ __name((value) => Uint8Array.from(value.match(/../g) || [], (byte) => parseInt(byte, 16)), "decodeHex");
var CUSTOMER_PASSWORD_ITERATIONS = 1e5;
var CUSTOMER_PASSWORD_ALGORITHM = "pbkdf2-sha256";
function validCustomerPassword(password) {
  return [...password].length >= 8 && encoder.encode(password).length <= 256;
}
__name(validCustomerPassword, "validCustomerPassword");
function customerRandomToken() {
  return hex(crypto.getRandomValues(new Uint8Array(32)));
}
__name(customerRandomToken, "customerRandomToken");
async function customerTokenHash(token) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(token))));
}
__name(customerTokenHash, "customerTokenHash");
async function customerPasswordHash(password, salt, iterations) {
  if (!/^[a-f0-9]{64}$/.test(salt) || !Number.isSafeInteger(iterations) || iterations < 1e5 || iterations > 2e6) {
    throw new Error("Invalid customer password parameters");
  }
  if (iterations <= 1e5) {
    const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: decodeHex(salt), iterations }, key, 256)));
  }
  return hex(await pbkdf2Async(sha256, encoder.encode(password), decodeHex(salt), { c: iterations, dkLen: 32 }));
}
__name(customerPasswordHash, "customerPasswordHash");
async function verifyCustomerPassword(password, salt, iterations, expected) {
  if (!/^[a-f0-9]{64}$/.test(expected)) throw new Error("Invalid customer password hash");
  const actual = await customerPasswordHash(password, salt, iterations);
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}
__name(verifyCustomerPassword, "verifyCustomerPassword");

// node_modules/jose/dist/webapi/lib/buffer_utils.js
var encoder2 = new TextEncoder();
var decoder = new TextDecoder();
var strictDecoder = new TextDecoder("utf-8", { fatal: true });
var UINT32_RANGE = 2 ** 32;
function concat(...buffers) {
  const size = buffers.reduce((acc, { length }) => acc + length, 0), buf = new Uint8Array(size);
  let i = 0;
  for (const buffer of buffers)
    buf.set(buffer, i), i += buffer.length;
  return buf;
}
__name(concat, "concat");
var NON_ASCII = /[^\x00-\x7f]/;
function encode(string2) {
  if (typeof string2 == "string" && string2.length >= 128) {
    if (NON_ASCII.test(string2))
      throw new TypeError("non-ASCII string encountered in encode()");
    return encoder2.encode(string2);
  }
  const bytes = new Uint8Array(string2.length);
  for (let i = 0; i < string2.length; i++) {
    const code = string2.charCodeAt(i);
    if (code > 127)
      throw new TypeError("non-ASCII string encountered in encode()");
    bytes[i] = code;
  }
  return bytes;
}
__name(encode, "encode");
function decodeBase642(encoded, url = false) {
  if (Uint8Array.fromBase64)
    return Uint8Array.fromBase64(encoded, { alphabet: url ? "base64url" : "base64" });
  if (url) {
    if (encoded.includes("+") || encoded.includes("/"))
      throw new TypeError("Invalid base64url");
    encoded = encoded.replace(/-/g, "+").replace(/_/g, "/");
  }
  const binary = atob(encoded), bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++)
    bytes[i] = binary.charCodeAt(i);
  return bytes;
}
__name(decodeBase642, "decodeBase64");

// node_modules/jose/dist/webapi/util/errors.js
var JOSEError = class extends Error {
  static {
    __name(this, "JOSEError");
  }
  static code = "ERR_JOSE_GENERIC";
  code = "ERR_JOSE_GENERIC";
  constructor(message2, options2) {
    super(message2, options2), this.name = this.constructor.name, Error.captureStackTrace?.(this, this.constructor);
  }
};
var JWTClaimValidationFailed = class extends JOSEError {
  static {
    __name(this, "JWTClaimValidationFailed");
  }
  static code = "ERR_JWT_CLAIM_VALIDATION_FAILED";
  code = "ERR_JWT_CLAIM_VALIDATION_FAILED";
  claim;
  reason;
  payload;
  constructor(message2, payload, claim = "unspecified", reason = "unspecified") {
    super(message2, { cause: { claim, reason, payload } }), this.claim = claim, this.reason = reason, this.payload = payload;
  }
};
var JWTExpired = class extends JOSEError {
  static {
    __name(this, "JWTExpired");
  }
  static code = "ERR_JWT_EXPIRED";
  code = "ERR_JWT_EXPIRED";
  claim;
  reason;
  payload;
  constructor(message2, payload, claim = "unspecified", reason = "unspecified") {
    super(message2, { cause: { claim, reason, payload } }), this.claim = claim, this.reason = reason, this.payload = payload;
  }
};
var JOSEAlgNotAllowed = class extends JOSEError {
  static {
    __name(this, "JOSEAlgNotAllowed");
  }
  static code = "ERR_JOSE_ALG_NOT_ALLOWED";
  code = "ERR_JOSE_ALG_NOT_ALLOWED";
};
var JOSENotSupported = class extends JOSEError {
  static {
    __name(this, "JOSENotSupported");
  }
  static code = "ERR_JOSE_NOT_SUPPORTED";
  code = "ERR_JOSE_NOT_SUPPORTED";
};
var JWSInvalid = class extends JOSEError {
  static {
    __name(this, "JWSInvalid");
  }
  static code = "ERR_JWS_INVALID";
  code = "ERR_JWS_INVALID";
};
var JWTInvalid = class extends JOSEError {
  static {
    __name(this, "JWTInvalid");
  }
  static code = "ERR_JWT_INVALID";
  code = "ERR_JWT_INVALID";
};
var JWKSInvalid = class extends JOSEError {
  static {
    __name(this, "JWKSInvalid");
  }
  static code = "ERR_JWKS_INVALID";
  code = "ERR_JWKS_INVALID";
};
var JWKSNoMatchingKey = class extends JOSEError {
  static {
    __name(this, "JWKSNoMatchingKey");
  }
  static code = "ERR_JWKS_NO_MATCHING_KEY";
  code = "ERR_JWKS_NO_MATCHING_KEY";
  constructor(message2 = "no applicable key found in the JSON Web Key Set", options2) {
    super(message2, options2);
  }
};
var JWKSMultipleMatchingKeys = class extends JOSEError {
  static {
    __name(this, "JWKSMultipleMatchingKeys");
  }
  [Symbol.asyncIterator] = async function* () {
  };
  static code = "ERR_JWKS_MULTIPLE_MATCHING_KEYS";
  code = "ERR_JWKS_MULTIPLE_MATCHING_KEYS";
  constructor(message2 = "multiple matching keys found in the JSON Web Key Set", options2) {
    super(message2, options2);
  }
};
var JWKSTimeout = class extends JOSEError {
  static {
    __name(this, "JWKSTimeout");
  }
  static code = "ERR_JWKS_TIMEOUT";
  code = "ERR_JWKS_TIMEOUT";
  constructor(message2 = "request timed out", options2) {
    super(message2, options2);
  }
};
var JWSSignatureVerificationFailed = class extends JOSEError {
  static {
    __name(this, "JWSSignatureVerificationFailed");
  }
  static code = "ERR_JWS_SIGNATURE_VERIFICATION_FAILED";
  code = "ERR_JWS_SIGNATURE_VERIFICATION_FAILED";
  constructor(message2 = "signature verification failed", options2) {
    super(message2, options2);
  }
};

// node_modules/jose/dist/webapi/util/base64url.js
var invalid = "The input to be decoded is not correctly encoded.";
function decode(input2) {
  try {
    return decodeBase642(typeof input2 == "string" ? input2 : decoder.decode(input2), true);
  } catch (cause) {
    throw new TypeError(invalid, { cause });
  }
}
__name(decode, "decode");

// node_modules/jose/dist/webapi/lib/validate.js
function isObject(input2) {
  if (typeof input2 != "object" || input2 === null || Object.prototype.toString.call(input2) !== "[object Object]")
    return false;
  const prototype = Object.getPrototypeOf(input2);
  return prototype === null || Object.getPrototypeOf(prototype) === null;
}
__name(isObject, "isObject");
function isJwkSet(input2) {
  return isObject(input2) && Array.isArray(input2.keys) && Array.from(input2.keys).every(isObject);
}
__name(isJwkSet, "isJwkSet");
function isDisjoint(...headers2) {
  const parameters = /* @__PURE__ */ new Set();
  for (const header2 of headers2)
    if (header2)
      for (const parameter of Object.keys(header2)) {
        if (parameters.has(parameter))
          return false;
        parameters.add(parameter);
      }
  return true;
}
__name(isDisjoint, "isDisjoint");
function decodeBase64url(value, label, ErrorClass) {
  try {
    return decode(value);
  } catch (cause) {
    throw new ErrorClass(`Failed to base64url decode the ${label}`, { cause });
  }
}
__name(decodeBase64url, "decodeBase64url");
function encodeAsciiMember(value, label, ErrorClass) {
  try {
    return encode(value);
  } catch (cause) {
    throw new ErrorClass(`The ${label} is not a valid base64url string`, { cause });
  }
}
__name(encodeAsciiMember, "encodeAsciiMember");
function parseJoseHeader(encodedProtectedHeader, ErrorClass, message2) {
  let parsed;
  try {
    parsed = JSON.parse(strictDecoder.decode(decode(encodedProtectedHeader)));
  } catch (cause) {
    throw new ErrorClass(message2, { cause });
  }
  if (!isObject(parsed))
    throw new ErrorClass(message2);
  return parsed;
}
__name(parseJoseHeader, "parseJoseHeader");
var JWS_RECOGNIZED = { __proto__: null, b64: true };
function validateAlgorithms(option, algorithms) {
  if (algorithms !== void 0 && (!Array.isArray(algorithms) || algorithms.some((s) => typeof s != "string")))
    throw new TypeError(`"${option}" option must be an array of strings`);
  return algorithms === void 0 ? void 0 : new Set(algorithms);
}
__name(validateAlgorithms, "validateAlgorithms");
function validateCrit(Err, recognizedDefault, recognizedOption, protectedHeader, joseHeader) {
  if (joseHeader.crit !== void 0 && protectedHeader?.crit === void 0)
    throw new Err('"crit" (Critical) Header Parameter MUST be integrity protected');
  if (!protectedHeader || protectedHeader.crit === void 0)
    return [];
  if (!Array.isArray(protectedHeader.crit) || protectedHeader.crit.length === 0 || protectedHeader.crit.some((input2) => typeof input2 != "string" || input2.length === 0))
    throw new Err('"crit" (Critical) Header Parameter MUST be an array of non-empty strings when present');
  const recognized = recognizedOption === void 0 ? recognizedDefault : { __proto__: null, ...recognizedOption, ...recognizedDefault };
  for (const parameter of protectedHeader.crit) {
    if (!(parameter in recognized))
      throw new JOSENotSupported(`Extension Header Parameter "${parameter}" is not recognized`);
    if (!Object.hasOwn(joseHeader, parameter) || joseHeader[parameter] === void 0)
      throw new Err(`Extension Header Parameter "${parameter}" is missing`);
    if (recognized[parameter] && (!Object.hasOwn(protectedHeader, parameter) || protectedHeader[parameter] === void 0))
      throw new Err(`Extension Header Parameter "${parameter}" MUST be integrity protected`);
  }
  return protectedHeader.crit;
}
__name(validateCrit, "validateCrit");
function validateB64(protectedHeader, extensions) {
  if (extensions.includes("b64")) {
    const b64 = protectedHeader.b64;
    if (typeof b64 != "boolean")
      throw new JWSInvalid('The "b64" (base64url-encode payload) Header Parameter must be a boolean');
    return b64;
  }
  return true;
}
__name(validateB64, "validateB64");

// node_modules/jose/dist/webapi/lib/key.js
var tag = /* @__PURE__ */ __name((key) => key[Symbol.toStringTag], "tag");
var jwkMatchesOp = /* @__PURE__ */ __name((entry, key, usage) => {
  const { alg } = entry;
  if (key.use !== void 0) {
    const expected = usage === "sign" || usage === "verify" ? "sig" : "enc";
    if (key.use !== expected)
      throw new TypeError(`Invalid key for this operation, its "use" must be "${expected}" when present`);
  }
  if (key.kty === "AKP" && key.alg === void 0)
    throw new TypeError('missing "alg" (Algorithm) Parameter value');
  if (key.alg !== void 0 && key.alg !== alg)
    throw new TypeError(`Invalid key for this operation, its "alg" must be "${alg}" when present`);
  if (Array.isArray(key.key_ops)) {
    const expectedKeyOp = usage === "encrypt" || usage === "decrypt" ? entry.ops?.[usage === "encrypt" ? 0 : 1] : usage;
    if (expectedKeyOp && !key.key_ops.includes(expectedKeyOp))
      throw new TypeError(`Invalid key for this operation, its "key_ops" must include "${expectedKeyOp}" when present`);
  }
}, "jwkMatchesOp");
async function prepareKey(entry, key, usage) {
  const { alg, secret } = entry, requiresPrivateKey = usage === "decrypt" || usage === "sign";
  if (secret && key instanceof Uint8Array)
    return key;
  let normalized, keyObject;
  if (isObject(key)) {
    if (normalized = normalizeJwk(key), typeof normalized.kty != "string")
      throw invalidKeyType(alg, key, secret);
    if (!(secret ? normalized.kty === "oct" && typeof normalized.k == "string" : normalized.kty !== "oct" && (requiresPrivateKey ? normalized.kty === "AKP" && typeof normalized.priv == "string" || typeof normalized.d == "string" : normalized.d === void 0 && normalized.priv === void 0)))
      throw new TypeError(secret ? 'JSON Web Key for symmetric algorithms must have JWK "kty" (Key Type) equal to "oct" and the JWK "k" (Key Value) present' : `JSON Web Key for this operation must be a ${requiresPrivateKey ? "private" : "public"} JWK`);
    if (jwkMatchesOp(entry, normalized, usage), normalized.kty === "oct")
      return decode(normalized.k);
    if (!Object.isFrozen(key)) {
      const { key_ops } = key;
      Array.isArray(key_ops) && Object.freeze(key_ops), Object.freeze(key);
    }
  } else {
    if (!isKeyLike(key))
      throw invalidKeyType(alg, key, secret);
    const expectedType = secret ? "secret" : requiresPrivateKey ? "private" : "public";
    if (key.type !== expectedType && (secret || ["secret", "public", "private"].includes(key.type)))
      throw new TypeError(`${tag(key)} instances must be of type "${expectedType}" for the ${alg} algorithm`);
    if (isCryptoKey(key))
      return key;
    if (keyObject = key, keyObject.type === "secret")
      return keyObject.export();
  }
  cache ||= /* @__PURE__ */ new WeakMap();
  const cacheKey = key;
  let cached = cache.get(cacheKey);
  if (cached?.[alg])
    return cached[alg];
  if (cached || cache.set(cacheKey, cached = {}), keyObject && typeof keyObject.toCryptoKey == "function") {
    const isPublic = keyObject.type === "public", crv = nist[keyObject.asymmetricKeyDetails?.namedCurve], params = entry.resolve?.({ crv, asymmetricKeyType: keyObject.asymmetricKeyType }) ?? entry.subtle;
    return cached[alg] = keyObject.toCryptoKey(params, isPublic, entry.usages[isPublic ? 0 : 1]);
  }
  return normalized ??= keyObject.export({ format: "jwk" }), normalized.alg = alg, cached[alg] = await jwkToKey(entry, normalized);
}
__name(prepareKey, "prepareKey");
var cache;
var nist = {
  __proto__: null,
  prime256v1: "P-256",
  secp384r1: "P-384",
  secp521r1: "P-521"
};
var isCryptoKey = /* @__PURE__ */ __name((key) => {
  if (key?.[Symbol.toStringTag] === "CryptoKey")
    return true;
  try {
    return key instanceof CryptoKey;
  } catch {
    return false;
  }
}, "isCryptoKey");
var isKeyObject = /* @__PURE__ */ __name((key) => key?.[Symbol.toStringTag] === "KeyObject", "isKeyObject");
var isKeyLike = /* @__PURE__ */ __name((key) => isCryptoKey(key) || isKeyObject(key), "isKeyLike");
function message(msg, actual, ...types2) {
  if (types2.length > 2) {
    const last = types2.pop();
    msg += `one of type ${types2.join(", ")}, or ${last}.`;
  } else types2.length === 2 ? msg += `one of type ${types2[0]} or ${types2[1]}.` : msg += `of type ${types2[0]}.`;
  return actual == null ? msg += ` Received ${actual}` : typeof actual == "function" && actual.name ? msg += ` Received function ${actual.name}` : typeof actual == "object" && actual != null && actual.constructor?.name && (msg += ` Received an instance of ${actual.constructor.name}`), msg;
}
__name(message, "message");
function invalidKeyType(alg, actual, secret) {
  const types2 = ["CryptoKey", "KeyObject", "JSON Web Key"];
  return secret && types2.push("Uint8Array"), new TypeError(message(`Key for the ${alg} algorithm must be `, actual, ...types2));
}
__name(invalidKeyType, "invalidKeyType");
var unusable = /* @__PURE__ */ __name((name, prop = "algorithm.name") => new TypeError(`CryptoKey does not support this operation, its ${prop} must be ${name}`), "unusable");
function checkUsage(key, usage) {
  if (usage && !key.usages.includes(usage))
    throw new TypeError(`CryptoKey does not support this operation, its usages must include ${usage}.`);
}
__name(checkUsage, "checkUsage");
function checkModulusLength(alg, key) {
  const { modulusLength } = key.algorithm;
  if (typeof modulusLength != "number" || modulusLength < 2048)
    throw new TypeError(`${alg} requires key modulusLength to be 2048 bits or larger`);
}
__name(checkModulusLength, "checkModulusLength");
function checkCryptoKey(key, expected, usage) {
  const algorithm = key.algorithm;
  if (algorithm.name !== expected.name)
    throw unusable(expected.name);
  if (expected.hash && algorithm.hash?.name !== expected.hash)
    throw unusable(expected.hash, "algorithm.hash");
  if (expected.namedCurve && algorithm.namedCurve !== expected.namedCurve)
    throw unusable(expected.namedCurve, "algorithm.namedCurve");
  if (expected.length !== void 0 && algorithm.length !== expected.length)
    throw unusable(expected.length, "algorithm.length");
  checkUsage(key, usage);
}
__name(checkCryptoKey, "checkCryptoKey");
function snapshotJwk(jwk) {
  return { __proto__: null, ...jwk };
}
__name(snapshotJwk, "snapshotJwk");
function normalizeJwk(jwk) {
  const normalized = snapshotJwk(jwk);
  if (normalized.ext !== void 0 && typeof normalized.ext != "boolean")
    throw new TypeError('"ext" (Extractable) Parameter must be a boolean');
  if (normalized.key_ops !== void 0) {
    const value = normalized.key_ops, keyOps = Array.isArray(value) ? [...value] : void 0;
    if (!keyOps || keyOps.some((operation) => typeof operation != "string") || new Set(keyOps).size !== keyOps.length)
      throw new TypeError('"key_ops" (Key Operations) Parameter must be an array of unique strings');
    normalized.key_ops = keyOps;
  }
  return normalized;
}
__name(normalizeJwk, "normalizeJwk");
async function jwkToKey(entry, jwk, extractable) {
  if (!entry.kty.includes(jwk.kty))
    throw new JOSENotSupported('Invalid or unsupported JWK "alg" (Algorithm) Parameter value');
  const algorithm = entry.resolve?.({ kty: jwk.kty, crv: jwk.crv }) ?? entry.subtle, isPrivate = !!(jwk.d || jwk.priv), keyData = { ...jwk, ext: extractable ?? jwk.ext };
  return keyData.kty !== "AKP" && delete keyData.alg, delete keyData.use, crypto.subtle.importKey("jwk", keyData, algorithm, keyData.ext ?? !isPrivate, jwk.key_ops ?? entry.usages[isPrivate ? 1 : 0]);
}
__name(jwkToKey, "jwkToKey");
async function rawKey(key, expected, usage, extractable = false) {
  return key instanceof Uint8Array && (key = await crypto.subtle.importKey("raw", key, expected, extractable, [usage])), checkCryptoKey(key, expected, usage), key;
}
__name(rawKey, "rawKey");

// node_modules/jose/dist/webapi/lib/key_descriptor.js
function table(entries) {
  const out = { __proto__: null };
  for (const alg in entries)
    out[alg] = { ...entries[alg], alg };
  return out;
}
__name(table, "table");

// node_modules/jose/dist/webapi/lib/jws_algorithms.js
var sig = [["verify"], ["sign"]];
function hmac2(bits) {
  const subtle = { name: "HMAC", hash: `SHA-${bits}` };
  return { kty: ["oct"], secret: true, subtle, signing: subtle, usages: sig };
}
__name(hmac2, "hmac");
function rsa(bits, saltLength) {
  const subtle = { name: saltLength ? "RSA-PSS" : "RSASSA-PKCS1-v1_5", hash: `SHA-${bits}` };
  return {
    kty: ["RSA"],
    subtle,
    signing: saltLength ? { ...subtle, saltLength } : subtle,
    usages: sig,
    minRsaBits: 2048
  };
}
__name(rsa, "rsa");
function ecdsa(crv, bits) {
  return {
    kty: ["EC"],
    crv,
    subtle: { name: "ECDSA", namedCurve: crv },
    signing: { name: "ECDSA", hash: `SHA-${bits}` },
    usages: sig
  };
}
__name(ecdsa, "ecdsa");
function eddsa() {
  const subtle = { name: "Ed25519" };
  return {
    kty: ["OKP"],
    crv: "Ed25519",
    subtle,
    signing: subtle,
    usages: sig
  };
}
__name(eddsa, "eddsa");
function mldsa(parameterSet) {
  const subtle = { name: `ML-DSA-${parameterSet}` };
  return {
    kty: ["AKP"],
    subtle,
    signing: subtle,
    usages: sig
  };
}
__name(mldsa, "mldsa");
var JWS = table({
  HS256: hmac2(256),
  HS384: hmac2(384),
  HS512: hmac2(512),
  RS256: rsa(256),
  RS384: rsa(384),
  RS512: rsa(512),
  PS256: rsa(256, 32),
  PS384: rsa(384, 48),
  PS512: rsa(512, 64),
  ES256: ecdsa("P-256", 256),
  ES384: ecdsa("P-384", 384),
  ES512: ecdsa("P-521", 512),
  EdDSA: eddsa(),
  Ed25519: eddsa(),
  "ML-DSA-44": mldsa(44),
  "ML-DSA-65": mldsa(65),
  "ML-DSA-87": mldsa(87)
});
function jwsAlgorithm(alg) {
  const entry = typeof alg == "string" ? JWS[alg] : void 0;
  if (!entry)
    throw new JOSENotSupported(`alg ${alg} is not supported either by JOSE or your javascript runtime`);
  return entry;
}
__name(jwsAlgorithm, "jwsAlgorithm");

// node_modules/jose/dist/webapi/lib/jws_verify.js
function prepareVerify(options2) {
  return [options2 && validateAlgorithms("algorithms", options2.algorithms), options2?.crit];
}
__name(prepareVerify, "prepareVerify");
function parseProtectedHeader(encodedProtectedHeader) {
  return encodedProtectedHeader === void 0 ? {} : parseJoseHeader(encodedProtectedHeader, JWSInvalid, "JWS Protected Header is invalid");
}
__name(parseProtectedHeader, "parseProtectedHeader");
function encodeCompactUnencodedPayload(payload) {
  try {
    return encode(payload);
  } catch (cause) {
    throw new JWSInvalid("JWS Compact Serialization payload must use only ASCII characters", {
      cause
    });
  }
}
__name(encodeCompactUnencodedPayload, "encodeCompactUnencodedPayload");
async function verifySignature(jws, shared, key, encodeUnencodedPayload, parsedProtected) {
  const { protected: encodedProtectedHeader, header: header2, payload: inputPayload } = jws, protectedHeader = parsedProtected ?? parseProtectedHeader(encodedProtectedHeader);
  if (!isDisjoint(protectedHeader, header2))
    throw new JWSInvalid("JWS Protected and JWS Unprotected Header Parameter names must be disjoint");
  const joseHeader = { ...protectedHeader, ...header2 }, b64 = validateB64(protectedHeader, validateCrit(JWSInvalid, JWS_RECOGNIZED, shared[1], protectedHeader, joseHeader)), { alg } = joseHeader;
  if (typeof alg != "string" || !alg)
    throw new JWSInvalid('JWS "alg" (Algorithm) Header Parameter missing or invalid');
  if (shared[0] && !shared[0].has(alg))
    throw new JOSEAlgNotAllowed('"alg" (Algorithm) Header Parameter value not allowed');
  if (b64) {
    if (typeof inputPayload != "string")
      throw new JWSInvalid("JWS Payload must be a string");
  } else if (typeof inputPayload != "string" && !(inputPayload instanceof Uint8Array))
    throw new JWSInvalid("JWS Payload must be a string or an Uint8Array instance");
  const signingPayload = b64 || typeof inputPayload != "string" ? inputPayload : encodeUnencodedPayload(inputPayload);
  let resolvedKey = false;
  typeof key == "function" && (key = await key(protectedHeader, jws), resolvedKey = true);
  const entry = jwsAlgorithm(alg), signingInput = concat(encodedProtectedHeader !== void 0 ? encode(encodedProtectedHeader) : new Uint8Array(), encode("."), typeof signingPayload == "string" ? shared[2] ??= encodeAsciiMember(signingPayload, "payload", JWSInvalid) : signingPayload), signature = decodeBase64url(jws.signature, "signature", JWSInvalid), verificationKey = await prepareKey(entry, key, "verify"), cryptoKey = await rawKey(verificationKey, entry.subtle, "verify");
  entry.minRsaBits && checkModulusLength(entry.alg, cryptoKey);
  let verified = false;
  try {
    verified = await crypto.subtle.verify(entry.signing, cryptoKey, signature, signingInput);
  } catch (cause) {
    throw new JWSSignatureVerificationFailed(void 0, { cause });
  }
  if (!verified)
    throw new JWSSignatureVerificationFailed();
  const result = { payload: typeof signingPayload == "string" ? decodeBase64url(signingPayload, "payload", JWSInvalid) : signingPayload };
  return encodedProtectedHeader !== void 0 && (result.protectedHeader = protectedHeader), header2 !== void 0 && (result.unprotectedHeader = header2), resolvedKey ? [{ ...result, key: verificationKey }, b64] : [result, b64];
}
__name(verifySignature, "verifySignature");
async function verifyCompact(jws, shared, key) {
  if (jws instanceof Uint8Array && (jws = decoder.decode(jws)), typeof jws != "string")
    throw new JWSInvalid("Compact JWS must be a string or Uint8Array");
  const { 0: protectedHeader, 1: payload, 2: signature, length } = jws.split(".");
  if (length !== 3)
    throw new JWSInvalid("Invalid Compact JWS");
  return verifySignature({ payload, protected: protectedHeader, signature }, shared, key, encodeCompactUnencodedPayload);
}
__name(verifyCompact, "verifyCompact");

// node_modules/jose/dist/webapi/lib/jwt_claims_set.js
var epoch = /* @__PURE__ */ __name((date) => Math.floor(date.getTime() / 1e3), "epoch");
var multipliers = {
  s: 1,
  m: 60,
  h: 3600,
  d: 86400,
  w: 604800,
  y: 31557600
};
var REGEX = /^(\+|\-)? ?(\d+|\d+\.\d+) ?(seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)(?: (ago|from now))?$/i;
var checkFailed = "check_failed";
function invalidDuration() {
  throw new TypeError("Invalid time period format");
}
__name(invalidDuration, "invalidDuration");
function secs(str3) {
  typeof str3 != "string" && invalidDuration();
  const matched = REGEX.exec(str3);
  (!matched || matched[4] && matched[1]) && invalidDuration();
  const value = parseFloat(matched[2]), durationSeconds = Math.round(value * multipliers[matched[3][0].toLowerCase()]);
  return Number.isFinite(durationSeconds) || invalidDuration(), matched[1] === "-" || matched[4]?.toLowerCase() === "ago" ? -durationSeconds : durationSeconds;
}
__name(secs, "secs");
function validateInput(label, input2) {
  if (!Number.isFinite(input2))
    throw new TypeError(`Invalid ${label} input`);
  return input2;
}
__name(validateInput, "validateInput");
var normalizeTyp = /* @__PURE__ */ __name((value) => {
  const normalized = value.toLowerCase();
  return value.includes("/") ? normalized : `application/${normalized}`;
}, "normalizeTyp");
var checkAudiencePresence = /* @__PURE__ */ __name((audPayload, audOption) => typeof audPayload == "string" ? audOption.includes(audPayload) : Array.isArray(audPayload) ? audOption.some((aud) => audPayload.includes(aud)) : false, "checkAudiencePresence");
function validateNumericDate(claimsSet, claim, required = false) {
  const value = claimsSet[claim];
  if (!(value === void 0 && !required)) {
    if (typeof value != "number")
      throw new JWTClaimValidationFailed(`"${claim}" claim must be a number`, claimsSet, claim, "invalid");
    return value;
  }
}
__name(validateNumericDate, "validateNumericDate");
function unexpectedClaim(claimsSet, claim) {
  throw new JWTClaimValidationFailed(`unexpected "${claim}" claim value`, claimsSet, claim, checkFailed);
}
__name(unexpectedClaim, "unexpectedClaim");
function validateClaimsSet(protectedHeader, claimsSetBytes, options2 = {}) {
  let claimsSet;
  try {
    claimsSet = JSON.parse(strictDecoder.decode(claimsSetBytes));
  } catch (cause) {
    throw new JWTInvalid("JWT Claims Set must be a top-level JSON object", { cause });
  }
  if (!isObject(claimsSet))
    throw new JWTInvalid("JWT Claims Set must be a top-level JSON object");
  const { typ } = options2;
  if (typ !== void 0 && (typeof protectedHeader.typ != "string" || normalizeTyp(protectedHeader.typ) !== normalizeTyp(typ)))
    throw new JWTClaimValidationFailed('unexpected "typ" JWT header value', claimsSet, "typ", checkFailed);
  const { requiredClaims = [], issuer, subject, audience, maxTokenAge } = options2, presenceCheck = [...requiredClaims];
  maxTokenAge !== void 0 && presenceCheck.push("iat"), audience !== void 0 && presenceCheck.push("aud"), subject !== void 0 && presenceCheck.push("sub"), issuer !== void 0 && presenceCheck.push("iss");
  for (const claim of new Set(presenceCheck.reverse()))
    if (!Object.hasOwn(claimsSet, claim))
      throw new JWTClaimValidationFailed(`missing required "${claim}" claim`, claimsSet, claim, "missing");
  issuer !== void 0 && !(Array.isArray(issuer) ? issuer : [issuer]).includes(claimsSet.iss) && unexpectedClaim(claimsSet, "iss"), subject !== void 0 && claimsSet.sub !== subject && unexpectedClaim(claimsSet, "sub"), audience !== void 0 && !checkAudiencePresence(claimsSet.aud, typeof audience == "string" ? [audience] : audience) && unexpectedClaim(claimsSet, "aud");
  const { clockTolerance } = options2;
  let tolerance = 0;
  if (typeof clockTolerance == "string")
    tolerance = secs(clockTolerance);
  else if (clockTolerance !== void 0) {
    if (typeof clockTolerance != "number")
      throw new TypeError("Invalid clockTolerance option type");
    tolerance = clockTolerance;
  }
  if (validateInput("clockTolerance option", tolerance), tolerance < 0)
    throw new TypeError("Invalid clockTolerance option input");
  const { currentDate } = options2, now = validateInput("currentDate option", epoch(currentDate === void 0 ? /* @__PURE__ */ new Date() : currentDate)), iat = validateNumericDate(claimsSet, "iat", maxTokenAge !== void 0), nbf = validateNumericDate(claimsSet, "nbf");
  if (nbf !== void 0 && nbf > now + tolerance)
    throw new JWTClaimValidationFailed('"nbf" claim timestamp check failed', claimsSet, "nbf", checkFailed);
  const exp = validateNumericDate(claimsSet, "exp");
  if (exp !== void 0 && exp <= now - tolerance)
    throw new JWTExpired('"exp" claim timestamp check failed', claimsSet, "exp", checkFailed);
  if (maxTokenAge !== void 0) {
    const age = now - iat, max = validateInput("maxTokenAge option", typeof maxTokenAge == "number" ? maxTokenAge : secs(maxTokenAge));
    if (max < 0)
      throw new TypeError("Invalid maxTokenAge option input");
    if (age - tolerance > max)
      throw new JWTExpired('"iat" claim timestamp check failed (too far in the past)', claimsSet, "iat", checkFailed);
    if (age < -tolerance)
      throw new JWTClaimValidationFailed('"iat" claim timestamp check failed (it should be in the past)', claimsSet, "iat", checkFailed);
  }
  return claimsSet;
}
__name(validateClaimsSet, "validateClaimsSet");

// node_modules/jose/dist/webapi/jwt/verify.js
async function jwtVerify(jwt, key, options2) {
  const [verified, b64] = await verifyCompact(jwt, prepareVerify(options2), key);
  if (!b64)
    throw new JWTInvalid("JWTs MUST NOT use unencoded payload");
  const payload = validateClaimsSet(verified.protectedHeader, verified.payload, options2);
  return { ...verified, payload };
}
__name(jwtVerify, "jwtVerify");

// node_modules/jose/dist/webapi/jwks/local.js
function isUsableJWK(jwk, entry, alg, kid) {
  const { kty, key_ops: keyOps, ext, kid: jwkKid, alg: jwkAlg, use, crv } = jwk;
  return (ext === void 0 || typeof ext == "boolean") && (keyOps === void 0 || Array.isArray(keyOps) && keyOps.every((operation, index) => typeof operation == "string" && keyOps.indexOf(operation) === index) && keyOps.includes("verify")) && entry.kty.includes(kty) && (kid === void 0 || typeof kid == "string" && kid === jwkKid) && (jwkAlg === void 0 ? kty !== "AKP" : alg === jwkAlg) && (use === void 0 || use === "sig") && (!entry.crv || crv === entry.crv);
}
__name(isUsableJWK, "isUsableJWK");
async function importWithAlgCache(cache2, jwk, entry) {
  const cached = cache2.get(jwk) || cache2.set(jwk, {}).get(jwk), { alg } = entry;
  if (cached[alg] === void 0) {
    const pending = jwkToKey(entry, jwk, true).then((key) => {
      if (key.type !== "public")
        throw new JWKSInvalid("JSON Web Key Set members must be public keys");
      return cached[alg] = key, key;
    }).catch((error) => {
      throw cached[alg] === pending && delete cached[alg], error;
    });
    cached[alg] = pending;
  }
  return cached[alg];
}
__name(importWithAlgCache, "importWithAlgCache");
function createLocalJWKSet(jwks) {
  let snapshot;
  try {
    snapshot = structuredClone(jwks);
  } catch (cause) {
    throw new JWKSInvalid("JSON Web Key Set malformed", { cause });
  }
  if (!isJwkSet(snapshot))
    throw new JWKSInvalid("JSON Web Key Set malformed");
  const metadata = snapshot.keys.map((jwk) => {
    const normalized = snapshotJwk(jwk);
    return Array.isArray(normalized.key_ops) && (normalized.key_ops = [...normalized.key_ops]), normalized;
  }), cached = /* @__PURE__ */ new WeakMap();
  return Object.defineProperty(async (protectedHeader, token) => {
    const { alg, kid } = { ...protectedHeader, ...token?.header }, entry = typeof alg == "string" ? JWS[alg] : void 0;
    if (!entry || entry.secret)
      throw new JOSENotSupported('Unsupported "alg" value for a JSON Web Key Set');
    const candidates = snapshot.keys.filter((_, index) => isUsableJWK(metadata[index], entry, alg, kid)), { 0: jwk, length } = candidates;
    if (!length)
      throw new JWKSNoMatchingKey();
    if (length !== 1) {
      const error = new JWKSMultipleMatchingKeys();
      throw error[Symbol.asyncIterator] = async function* () {
        for (const jwk2 of candidates)
          try {
            yield await importWithAlgCache(cached, jwk2, entry);
          } catch {
          }
      }, error;
    }
    return importWithAlgCache(cached, jwk, entry);
  }, "jwks", {
    value: /* @__PURE__ */ __name(() => structuredClone(snapshot), "value")
  });
}
__name(createLocalJWKSet, "createLocalJWKSet");

// node_modules/jose/dist/webapi/jwks/remote.js
function isCloudflareWorkers() {
  return typeof WebSocketPair < "u" || typeof navigator < "u" && true || typeof EdgeRuntime < "u" && EdgeRuntime === "vercel";
}
__name(isCloudflareWorkers, "isCloudflareWorkers");
var USER_AGENT;
(typeof navigator > "u" || !"Cloudflare-Workers"?.startsWith?.("Mozilla/5.0 ")) && (USER_AGENT = "jose/v6.2.18");
var customFetch = /* @__PURE__ */ Symbol();
async function fetchJwks(url, headers2, signal, fetchImpl = fetch) {
  const response = await fetchImpl(url, {
    method: "GET",
    signal,
    redirect: "manual",
    headers: headers2
  }).catch((err) => {
    throw err.name === "TimeoutError" ? new JWKSTimeout(void 0, { cause: err }) : err;
  });
  if (response.status !== 200)
    throw new JOSEError("Expected 200 OK from the JSON Web Key Set HTTP response");
  try {
    return await response.json();
  } catch (cause) {
    throw signal.aborted ? new JWKSTimeout(void 0, { cause }) : new JOSEError("Failed to parse the JSON Web Key Set HTTP response as JSON", { cause });
  }
}
__name(fetchJwks, "fetchJwks");
var jwksCache = /* @__PURE__ */ Symbol();
function isFreshFor(timestamp, duration) {
  return Number.isFinite(timestamp) && Date.now() < timestamp + duration;
}
__name(isFreshFor, "isFreshFor");
function validateDuration(value, fallback, option) {
  if (Number.isNaN(value))
    throw new TypeError(`"${option}" option must not be NaN`);
  if (typeof value == "number" && value < 0)
    throw new TypeError(`"${option}" option must not be negative`);
  return typeof value == "number" ? value : fallback;
}
__name(validateDuration, "validateDuration");
function createRemoteJWKSet(url, options2) {
  if (!(url instanceof URL))
    throw new TypeError("url must be an instance of URL");
  const href = new URL(url.href).href, opts = options2 ?? {}, timeoutOption = opts.timeoutDuration;
  if (typeof timeoutOption == "number" && (!Number.isInteger(timeoutOption) || timeoutOption < 0))
    throw new TypeError('"timeoutDuration" option must be a non-negative integer');
  const timeoutDuration = typeof timeoutOption == "number" ? timeoutOption : 5e3, cooldownDuration = validateDuration(opts.cooldownDuration, 3e4, "cooldownDuration"), cacheMaxAge = validateDuration(opts.cacheMaxAge, 6e5, "cacheMaxAge"), headers2 = new Headers(opts.headers);
  USER_AGENT && !headers2.has("User-Agent") && headers2.set("User-Agent", USER_AGENT), headers2.has("accept") || headers2.set("accept", "application/json, application/jwk-set+json");
  const fetchImpl = opts[customFetch], cache2 = opts[jwksCache];
  let jwksTimestamp, pendingFetch, reloadSequence = 0, appliedSequence = 0, local;
  if (cache2 && typeof cache2 == "object") {
    const { uat, jwks } = cache2;
    isFreshFor(uat, cacheMaxAge) && isJwkSet(jwks) && (jwksTimestamp = uat, local = createLocalJWKSet(jwks));
  }
  const reload = /* @__PURE__ */ __name(async () => {
    if (pendingFetch && isCloudflareWorkers() && (pendingFetch = void 0), !pendingFetch) {
      const sequence = ++reloadSequence, current = pendingFetch = fetchJwks(href, headers2, AbortSignal.timeout(timeoutDuration), fetchImpl).then((json5) => {
        const next = createLocalJWKSet(json5);
        if (sequence <= appliedSequence)
          return;
        local = next;
        const updatedAt = Date.now();
        cache2 && (cache2.uat = updatedAt, cache2.jwks = json5), jwksTimestamp = updatedAt, appliedSequence = sequence;
      }).finally(() => {
        pendingFetch === current && (pendingFetch = void 0);
      });
    }
    await pendingFetch;
  }, "reload");
  return Object.defineProperties(async (protectedHeader, token) => {
    (!local || !isFreshFor(jwksTimestamp, cacheMaxAge)) && await reload();
    try {
      return await local(protectedHeader, token);
    } catch (err) {
      if (err instanceof JWKSNoMatchingKey && !isFreshFor(jwksTimestamp, cooldownDuration))
        return await reload(), local(protectedHeader, token);
      throw err;
    }
  }, {
    coolingDown: {
      get: /* @__PURE__ */ __name(() => isFreshFor(jwksTimestamp, cooldownDuration), "get"),
      enumerable: true
    },
    fresh: {
      get: /* @__PURE__ */ __name(() => isFreshFor(jwksTimestamp, cacheMaxAge), "get"),
      enumerable: true
    },
    reload: {
      value: reload,
      enumerable: true
    },
    reloading: {
      get: /* @__PURE__ */ __name(() => !!pendingFetch, "get"),
      enumerable: true
    },
    jwks: {
      value: /* @__PURE__ */ __name(() => local?.jwks(), "value"),
      enumerable: true
    }
  });
}
__name(createRemoteJWKSet, "createRemoteJWKSet");

// server/customer-google.ts
var CALLBACK = "https://lacqueras.com/api/customer/google/callback";
var GOOGLE_KEYS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
var ATTEMPT_COOKIE = "lacquera_google_attempt";
var ATTEMPT_SECONDS = 600;
var headers = { "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer" };
var json = /* @__PURE__ */ __name((value, status = 200) => Response.json(value, { status, headers }), "json");
function readCookie(request, name) {
  return (request.headers.get("Cookie") || "").split(";").map((part) => part.trim()).find((part) => part.startsWith(name + "="))?.slice(name.length + 1) || "";
}
__name(readCookie, "readCookie");
function attemptCookie(value, age) {
  return `${ATTEMPT_COOKIE}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/api/customer/google/callback; Max-Age=${age}`;
}
__name(attemptCookie, "attemptCookie");
function destination2(language, view, error) {
  const search = new URLSearchParams();
  if (language === "fr") search.set("lang", "fr");
  if (error) search.set("google", error);
  return `https://lacqueras.com/account/${view === "login" ? "login/" : ""}${search.size ? "?" + search : ""}${view === "details" ? "#details" : ""}`;
}
__name(destination2, "destination");
function redirect(location, cookie3) {
  return new Response(null, { status: 303, headers: { ...headers, Location: location, "Set-Cookie": cookie3 } });
}
__name(redirect, "redirect");
function configured(env) {
  return env.GOOGLE_OAUTH_ENABLED === "true" && !!env.GOOGLE_OAUTH_CLIENT_ID && !!env.GOOGLE_OAUTH_CLIENT_SECRET;
}
__name(configured, "configured");
function challenge(verifier) {
  return crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)).then((hash2) => btoa(String.fromCharCode(...new Uint8Array(hash2))).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, ""));
}
__name(challenge, "challenge");
async function handleCustomerGoogle(request, env, action, deps = { fetch, keys: GOOGLE_KEYS }) {
  const url = new URL(request.url);
  if (url.origin !== "https://lacqueras.com") return json({ error: "Google sign-in is unavailable on this domain." }, 404);
  if (action === "status" && request.method === "GET") return json({ enabled: configured(env) });
  if (!configured(env)) return json({ error: "Google sign-in is not available." }, 503);
  const db = env.DB;
  if (action === "start" && request.method === "POST") {
    if (request.headers.get("Origin") !== url.origin || !request.headers.get("Content-Type")?.toLowerCase().startsWith("application/json")) return json({ error: "Please use the Lacquera website." }, 403);
    const input2 = await customerBody(request);
    if (input2.flow !== "login" && input2.flow !== "link" || input2.language !== "en" && input2.language !== "fr") return json({ error: "Invalid request." }, 400);
    const identity2 = await customerIdentity(request, db);
    if (input2.flow === "link" !== !!identity2) return json({ error: "Please sign in before linking an account." }, 401);
    const session = readCookie(request, "lacquera_customer");
    const sessionHash = identity2 && /^[a-f0-9]{64}$/.test(session) ? await customerTokenHash(session) : null;
    await customerLimit(db, `customer:google:ip:${await customerTokenHash(request.headers.get("cf-connecting-ip") || "local")}`, 30);
    const state2 = customerRandomToken(), verifier = customerRandomToken(), nonce = customerRandomToken(), now = Date.now();
    await db.batch([
      db.prepare("DELETE FROM customer_google_return_paths WHERE expires_at<=?").bind(now),
      db.prepare("INSERT INTO customer_google_return_paths(state_hash,return_to,expires_at) VALUES(?,?,?)").bind(await customerTokenHash(state2),safeReturnTo(input2.returnTo),now+ATTEMPT_SECONDS*1000),
      db.prepare("DELETE FROM customer_google_attempts WHERE expires_at<=?").bind(now),
      db.prepare("INSERT INTO customer_google_attempts(state_hash,nonce,verifier,session_hash,language,expires_at) VALUES(?,?,?,?,?,?)").bind(await customerTokenHash(state2), nonce, verifier, sessionHash, input2.language, now + ATTEMPT_SECONDS * 1e3)
    ]);
    const authorization = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authorization.search = new URLSearchParams({ client_id: env.GOOGLE_OAUTH_CLIENT_ID, redirect_uri: CALLBACK, response_type: "code", scope: "openid email profile", state: state2, nonce, code_challenge: await challenge(verifier), code_challenge_method: "S256" }).toString();
    return Response.json({ url: authorization.href }, { headers: { ...headers, "Set-Cookie": attemptCookie(state2, ATTEMPT_SECONDS) } });
  }
  if (action !== "callback" || request.method !== "GET") return json({ error: "Not found." }, 404);
  const expiredCookie = attemptCookie("", 0), state = url.searchParams.get("state") || "";
  if (!/^[a-f0-9]{64}$/.test(state) || state !== readCookie(request, ATTEMPT_COOKIE) || url.searchParams.getAll("state").length !== 1) {
    return redirect(destination2("en", "login", "failed"), expiredCookie);
  }
  const attempt = await db.prepare("DELETE FROM customer_google_attempts WHERE state_hash=? AND expires_at>? RETURNING nonce,verifier,session_hash,language").bind(await customerTokenHash(state), Date.now()).first();
  if (!attempt) return redirect(destination2("en", "login", "failed"), expiredCookie);
  const target=await db.prepare('DELETE FROM customer_google_return_paths WHERE state_hash=? RETURNING return_to').bind(await customerTokenHash(state)).first();
  attempt.return_to=safeReturnTo(target?.return_to);
  const view = attempt.session_hash ? "details" : "login";
  const fail = /* @__PURE__ */ __name((reason = "failed") => redirect(destination2(attempt.language, view, reason), expiredCookie), "fail");
  const code = url.searchParams.get("code");
  if(url.searchParams.get('error')==='access_denied')return redirect(attempt.session_hash?destination2(attempt.language,'details'):attempt.return_to==='/account/'?'/account/login/'+(attempt.language==='fr'?'?lang=fr':''):attempt.return_to,expiredCookie);
  if (!code || code.length > 4096 || url.searchParams.getAll("code").length !== 1 || url.searchParams.has("error")) return fail();
  try {
    const tokenResponse = await deps.fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      signal: AbortSignal.timeout(1e4),
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: env.GOOGLE_OAUTH_CLIENT_ID, client_secret: env.GOOGLE_OAUTH_CLIENT_SECRET, redirect_uri: CALLBACK, grant_type: "authorization_code", code_verifier: attempt.verifier })
    });
    if (!tokenResponse.ok) return fail();
    const tokens = await tokenResponse.json();
    if (typeof tokens.id_token !== "string" || tokens.id_token.length > 16384) return fail();
    const { payload } = await jwtVerify(tokens.id_token, deps.keys, {
      algorithms: ["RS256"],
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: env.GOOGLE_OAUTH_CLIENT_ID,
      requiredClaims: ["iss", "sub", "aud", "exp", "iat", "nonce"],
      maxTokenAge: "10m"
    });
    if (payload.nonce !== attempt.nonce || payload.email_verified !== true || typeof payload.email !== "string" || typeof payload.sub !== "string" || !/^[\x21-\x7e]{1,255}$/.test(payload.sub) || Array.isArray(payload.aud) && payload.aud.length > 1 && payload.azp !== env.GOOGLE_OAUTH_CLIENT_ID || payload.azp !== void 0 && payload.azp !== env.GOOGLE_OAUTH_CLIENT_ID) return fail();
    const email2 = payload.email.trim().toLowerCase();
    if (email2.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email2)) return fail();
    const linked = await db.prepare("SELECT customer_id FROM customer_google_identities WHERE google_sub=?").bind(payload.sub).first();
    let customerId = linked?.customer_id;
    if (attempt.session_hash) {
      const owner = await db.prepare("SELECT a.id FROM customer_sessions s JOIN customer_accounts a ON a.id=s.customer_id WHERE s.token_hash=? AND s.expires_at>? AND a.email_verified_at IS NOT NULL").bind(attempt.session_hash, Date.now()).first();
      if (!owner || customerId && owner.id !== customerId) return fail("conflict");
      if (!customerId) {
        await db.prepare("INSERT INTO customer_google_identities(google_sub,customer_id,created_at) VALUES(?,?,?)").bind(payload.sub, owner.id, Date.now()).run();
      }
      return redirect(destination2(attempt.language, "details", "linked"), expiredCookie);
    }
    const resolved=await resolveGoogleAccount(db,payload,{returnTo:attempt.return_to});
    const account=resolved.account;
    if(resolved.created)await welcomeNewAccount(request,env,account,{notify:queueAccountMail},attempt.return_to);
    const session=await startSession(request,db,account,{returnTo:attempt.return_to});
    const responseHeaders = new Headers(session.headers);
    responseHeaders.set("Location", attempt.return_to);
    responseHeaders.append("Set-Cookie", expiredCookie);
    return new Response(null, { status: 303, headers: responseHeaders });
  } catch {
    console.error("Google customer sign-in failed");
    return fail();
  }
}
__name(handleCustomerGoogle, "handleCustomerGoogle");

// node_modules/@noble/hashes/legacy.js
var SHA1_IV = /* @__PURE__ */ Uint32Array.from([
  1732584193,
  4023233417,
  2562383102,
  271733878,
  3285377520
]);
var p32 = /* @__PURE__ */ Math.pow(2, 32);
var K = /* @__PURE__ */ Array.from({ length: 64 }, (_, i) => Math.floor(p32 * Math.abs(Math.sin(i + 1))));
var MD5_IV = /* @__PURE__ */ SHA1_IV.slice(0, 4);
var MD5_W = /* @__PURE__ */ new Uint32Array(16);
var _MD5 = class extends HashMD {
  static {
    __name(this, "_MD5");
  }
  A = MD5_IV[0] | 0;
  B = MD5_IV[1] | 0;
  C = MD5_IV[2] | 0;
  D = MD5_IV[3] | 0;
  constructor() {
    super(64, 16, 8, true);
  }
  get() {
    const { A: A2, B, C, D } = this;
    return [A2, B, C, D];
  }
  set(A2, B, C, D) {
    this.A = A2 | 0;
    this.B = B | 0;
    this.C = C | 0;
    this.D = D | 0;
  }
  process(view, offset) {
    for (let i = 0; i < 16; i++, offset += 4)
      MD5_W[i] = view.getUint32(offset, true);
    let { A: A2, B, C, D } = this;
    for (let i = 0; i < 64; i++) {
      let F, g, s;
      if (i < 16) {
        F = Chi(B, C, D);
        g = i;
        s = [7, 12, 17, 22];
      } else if (i < 32) {
        F = Chi(D, B, C);
        g = (5 * i + 1) % 16;
        s = [5, 9, 14, 20];
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
        s = [4, 11, 16, 23];
      } else {
        F = C ^ (B | ~D);
        g = 7 * i % 16;
        s = [6, 10, 15, 21];
      }
      F = F + A2 + K[i] + MD5_W[g];
      A2 = D;
      D = C;
      C = B;
      B = B + rotl(F, s[i % 4]);
    }
    A2 = A2 + this.A | 0;
    B = B + this.B | 0;
    C = C + this.C | 0;
    D = D + this.D | 0;
    this.set(A2, B, C, D);
  }
  roundClean() {
    clean(MD5_W);
  }
  destroy() {
    this.set(0, 0, 0, 0);
    clean(this.buffer);
  }
};
var md5 = /* @__PURE__ */ createHasher(() => new _MD5());

// server/four-px.ts
var pack = /* @__PURE__ */ __name((a3) => btoa(String.fromCharCode(...a3)), "pack");
var unpack = /* @__PURE__ */ __name((s) => Uint8Array.from(atob(s), (c2) => c2.charCodeAt(0)), "unpack");
async function fourPxBinding(env) {
  const row = await env.DB.prepare("SELECT value FROM studio_settings WHERE key='4px_credentials'").first();
  return row ? JSON.parse(row.value) : null;
}
__name(fourPxBinding, "fourPxBinding");
async function saveFourPx(env, appKey, secret) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await settingsKey(env), new TextEncoder().encode(secret));
  return env.DB.prepare("INSERT OR REPLACE INTO studio_settings(key,value) VALUES('4px_credentials',?)").bind(JSON.stringify({ appKey, iv: pack(iv), cipher: pack(new Uint8Array(cipher)) }));
}
__name(saveFourPx, "saveFourPx");
var NoFourPxTracking = class extends Error {
  static {
    __name(this, "NoFourPxTracking");
  }
};
async function fourPxRequest(env, method, body3) {
  const binding2 = await fourPxBinding(env);
  if (!binding2) return null;
  const raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unpack(binding2.iv) }, await settingsKey(env), unpack(binding2.cipher));
  const params = new URLSearchParams({ app_key: binding2.appKey, format: "json", method, timestamp: String(Date.now()), v: "1.0.0" });
  const signed = Array.from(params, ([k, v2]) => k + v2).join("") + body3 + new TextDecoder().decode(raw);
  params.set("sign", bytesToHex(md5(new TextEncoder().encode(signed))));
  params.set("language", "en");
  const res = await fetch("https://open.4px.com/router/api/service?" + params, { method: "POST", headers: { "Content-Type": "application/json" }, body: body3, signal: AbortSignal.timeout(7e3) });
  if (!res.ok) {
    console.error("4PX HTTP error", res.status);
    throw Error("Carrier unavailable");
  }
  return res;
}
__name(fourPxRequest, "fourPxRequest");
async function fourPxEvents(env, tracking) {
  const res = await fourPxRequest(env, "tr.order.tracking.get", JSON.stringify({ deliveryOrderNo: tracking }));
  if (!res) return null;
  const data = await res.json();
  if (String(data.result) === "AT014002") throw new NoFourPxTracking();
  if (String(data.result) !== "1") throw Error("Carrier rejected lookup");
  return (data.data?.trackingList || []).map((e) => [e.occurDatetime, e.timeZone, e.occurLocation, e.trackingContent].filter(Boolean).join(" \xB7 "));
}
__name(fourPxEvents, "fourPxEvents");
async function estimateFreight(env, parcel) {
  const res = await fourPxRequest(env, "ds.xms.estimated_cost.get", JSON.stringify(parcel));
  if (!res) return null;
  const data = await res.json();
  if (typeof data.data === "string") data.data = JSON.parse(data.data);
  if (String(data.result) !== "1" || !Array.isArray(data.data)) {
    const code = String(data.result);
    console.error("4PX freight response rejected", /^[A-Za-z0-9_-]{1,32}$/.test(code) ? code : "invalid response");
    throw Error("4PX did not return a freight quote.");
  }
  return data.data.filter((r) => r.lump_sum_fee != null && Number.isFinite(Number(r.lump_sum_fee)) && Number(r.lump_sum_fee) >= 0).map((r) => ({ channel: r.logistics_product_code, cny: Number(r.lump_sum_fee), days: r.estimated_time }));
}
__name(estimateFreight, "estimateFreight");

// server/customer-account.ts
var COOKIE = "lacquera_customer";
var SESSION_MS = 14 * 864e5;
var TOKEN_MS = 30 * 6e4;
var encoder3 = new TextEncoder();
var reply = /* @__PURE__ */ __name((data, status = 200, headers2 = {}) => Response.json(data, { status, headers: { "Cache-Control": "no-store, private", "Vary": "Cookie", ...headers2 } }), "reply");
var CustomerError = class extends Error {
  constructor(status, message2) {
    super(message2);
    this.status = status;
  }
  static {
    __name(this, "CustomerError");
  }
};
function cookie(request, token, seconds) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${seconds}${secure}`;
}
__name(cookie, "cookie");
async function customerBody(request) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) throw new CustomerError(415, "Please send JSON.");
  const reader = request.body?.getReader();
  if (!reader) throw new CustomerError(400, "Please check your details.");
  const chunks = [];
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > 4096) {
      await reader.cancel();
      throw new CustomerError(413, "Request too large.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    const value = JSON.parse(new TextDecoder().decode(bytes));
    if (!value || Array.isArray(value) || typeof value !== "object") throw new Error();
    return value;
  } catch {
    throw new CustomerError(400, "Please check your details.");
  }
}
__name(customerBody, "customerBody");
function emailValue(value) {
  if (typeof value !== "string") throw new CustomerError(400, "Please enter a valid email address.");
  const email2 = value.trim().toLowerCase();
  if (email2.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email2)) throw new CustomerError(400, "Please enter a valid email address.");
  return email2;
}
__name(emailValue, "emailValue");
function passwordValue(value) {
  if (typeof value !== "string" || !validCustomerPassword(value)) throw new CustomerError(400, "Use a password of at least 8 characters and no more than 256 UTF-8 bytes.");
  return value;
}
__name(passwordValue, "passwordValue");
async function customerLimit(db, key, maximum) {
  const now = Date.now();
  const row = await db.prepare("INSERT INTO chat_rate_limits(key,count,reset_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at<=? THEN 1 ELSE count+1 END,reset_at=CASE WHEN reset_at<=? THEN excluded.reset_at ELSE reset_at END RETURNING count").bind(key, now + 9e5, now, now).first();
  if (!row || row.count > maximum) throw new CustomerError(429, "Too many attempts. Please wait 15 minutes.");
}
__name(customerLimit, "customerLimit");
async function sendMail(env, mail) {
  if (await smtpEnabled(env)) return smtpMail(env, mail);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(1e4),
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.RESEND_API_KEY}` },
    body: JSON.stringify({ from: env.CUSTOMER_EMAIL_FROM, to: [mail.to], subject: mail.subject, text: mail.text })
  });
  if (!response.ok) throw new Error(`Customer email delivery failed: ${response.status}`);
}
__name(sendMail, "sendMail");
async function customerIdentity(request, db) {
  const token = (request.headers.get("cookie") || "").split(";").map((s) => s.trim()).find((s) => s.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return db.prepare("SELECT a.id,a.email FROM customer_sessions s JOIN customer_accounts a ON a.id=s.customer_id WHERE s.token_hash=? AND s.expires_at>? AND a.email_verified_at IS NOT NULL").bind(await customerTokenHash(token), Date.now()).first();
}
__name(customerIdentity, "customerIdentity");
async function createCustomerSession(request, db, account) {
  const token = customerRandomToken(), now = Date.now();
  const results = await db.batch([
    db.prepare("DELETE FROM customer_sessions WHERE expires_at<=?").bind(now),
    db.prepare("INSERT INTO customer_sessions(token_hash,customer_id,created_at,expires_at) SELECT ?,id,?,? FROM customer_accounts WHERE id=? AND password_hash=? AND password_salt=? AND email_verified_at IS NOT NULL").bind(await customerTokenHash(token), now, now + SESSION_MS, account.id, account.password_hash, account.password_salt)
  ]);
  if (results[1].meta.changes !== 1) throw new CustomerError(401, "The email or password is incorrect, or the email has not been verified.");
  return reply({ ok: true }, 200, { "Set-Cookie": cookie(request, token, SESSION_MS / 1e3) });
}
__name(createCustomerSession, "createCustomerSession");
function linkOrigin(request) {
  const u2 = new URL(request.url);
  return ["localhost", "127.0.0.1"].includes(u2.hostname) ? u2.origin : "https://lacqueras.com";
}
__name(linkOrigin, "linkOrigin");
async function handleCustomer(request, env, deliver = sendMail) {
  try {
    const url = new URL(request.url), action = url.pathname.slice("/api/customer/".length).replace(/\/$/, ""), db = env.DB;
    if (env.CUSTOMER_ACCOUNTS_ENABLED !== "true" || !env.CUSTOMER_EMAIL_FROM || !env.RESEND_API_KEY) return reply({ error: "Customer accounts are not available yet." }, 503);
    if (action === "orders" || /^orders\/LQ-\d{6}-[A-F0-9]{6}\/artwork$/.test(action)) {
      const customer=await customerIdentity(request,db);
      if(!customer)return reply({error:'Please sign in.'},401);
      await initializePanel(db);
      return customerOrders(request,env,customer,action,{readBody:customerBody,resolveArtwork:checkoutArtwork,describe:operationDescribe});
    }
    if (action.startsWith("google/")) return await handleCustomerGoogle(request, env, action.slice("google/".length));
    if(action==='benefits'&&request.method==='GET'){const benefit=await promotionPreview(db,await accountSession(request,db),0);return reply({eligible:benefit.eligible,reason:benefit.reason,percent:15});}
    if(action==='cart'){
      const actor=await accountSession(request,db);
      if(request.method==='POST'&&request.headers.get('Origin')!==url.origin)return reply({error:'Please use the Lacquera website.'},403);
      let input;if(request.method==='POST'){const text=await request.text();if(text.length>120000)return reply({error:'Please keep your cart to 20 items or fewer.'},413);try{input=JSON.parse(text);}catch{return reply({error:'Please check your cart.'},400);}}
      return cartAction(request,env,actor,input,{validate:async item=>{const priced=await priceCheckoutItems([item],db);return {...item,name:priced[0].name,image:cartImage(item,{products:PRODUCTS,gallery:storefrontBase.gallery})};}});
    }
    if(action==='session'&&request.method==='GET')return authAction(request,env,action);
    if (action === "session" && request.method === "GET") {
      const user = await customerIdentity(request, db);
      return reply({ signedIn: !!user, email: user?.email || "" });
    }
    if (action === "summary" && request.method === "GET") {
      const user = await customerIdentity(request, db);
      if (!user) throw new CustomerError(401, "Please sign in.");
      const [profile, orders, requests, photos, counts] = await db.batch([
        db.prepare("SELECT email,name,company,country FROM customer_accounts WHERE id=?").bind(user.id),
        db.prepare("SELECT o.order_no,o.total,o.status,o.created_at FROM shop_orders o JOIN customer_order_links l ON l.order_no=o.order_no WHERE l.customer_id=? ORDER BY o.created_at DESC LIMIT 100").bind(user.id),
        db.prepare("SELECT t.id,t.subject,t.status,t.updated_at FROM chat_threads t JOIN customer_request_links l ON l.thread_id=t.id WHERE l.customer_id=? ORDER BY t.updated_at DESC LIMIT 100").bind(user.id),
        db.prepare("SELECT photo_id FROM customer_saved_photos WHERE customer_id=? ORDER BY created_at,photo_id LIMIT 50").bind(user.id),
        db.prepare("SELECT (SELECT COUNT(*) FROM customer_order_links WHERE customer_id=?) AS orders,(SELECT COUNT(*) FROM customer_request_links WHERE customer_id=?) AS requests").bind(user.id, user.id)
      ]);
      return reply({ profile: profile.results[0], orders: orders.results, requests: requests.results, photos: photos.results.map((row) => row.photo_id), counts: counts.results[0] });
    }
    if (/^request\/[a-f0-9-]{36}$/.test(action) && request.method === "GET") {
      const user = await customerIdentity(request, db);
      if (!user) throw new CustomerError(401, "Please sign in.");
      const id = action.slice("request/".length);
      const thread2 = await db.prepare("SELECT t.subject,t.context,t.status,t.updated_at FROM chat_threads t JOIN customer_request_links l ON l.thread_id=t.id WHERE t.id=? AND l.customer_id=?").bind(id, user.id).first();
      if (!thread2) throw new CustomerError(404, "Request not found.");
      const messages = await db.prepare("SELECT sender,body,created_at FROM chat_messages WHERE thread_id=? ORDER BY id LIMIT 500").bind(id).all();
      return reply({ thread: thread2, messages: messages.results });
    }
    if (/^order\/LQ-[0-9]{6}-[A-F0-9]{6}$/.test(action) && request.method === "GET") {
      const user = await customerIdentity(request, db);
      if (!user) throw new CustomerError(401, "Please sign in.");
      const order = await db.prepare("SELECT o.order_no,o.status,o.created_at,o.subtotal,o.shipping,o.total,t.context,w.carrier,w.tracking,(SELECT value FROM studio_settings WHERE key='4px_tracking') AS tracking_setting FROM shop_orders o LEFT JOIN studio_order_workflows w ON w.order_no=o.order_no JOIN customer_order_links l ON l.order_no=o.order_no JOIN chat_threads t ON t.id=o.thread_id WHERE o.order_no=? AND l.customer_id=?").bind(action.slice("order/".length), user.id).first();
      if (!order) throw new CustomerError(404, "Order not found.");
      if (order.tracking_setting !== "false" && String(order.carrier).trim().toLowerCase() === "4px" && order.tracking && !String(order.tracking).startsWith("DEMO-")) {
        try {
          order.events = await fourPxEvents(env, String(order.tracking));
        } catch (error) {
          if (error instanceof NoFourPxTracking) order.events = [];
          else order.trackingUnavailable = true;
        }
      }
      return reply({ order });
    }
    if (request.method !== "POST") throw new CustomerError(405, "Method not allowed.");
    if (request.headers.get("origin") !== url.origin) throw new CustomerError(403, "Please use the Lacquera website.");
    const trackingOrder = action.match(/^order\/(LQ-[0-9]{6}-[A-F0-9]{6})\/tracking$/);
    if (trackingOrder) {
      const user = await customerIdentity(request, db);
      if (!user) throw new CustomerError(401, "Please sign in.");
      const data2 = await customerBody(request), tracking = String(data2.tracking || "").trim();
      if (!/^[a-z0-9][a-z0-9-]{2,49}$/i.test(tracking) || /^(DEMO-|LQ-)/i.test(tracking)) throw new CustomerError(400, "Enter a valid carrier tracking number.");
      const saved = await db.prepare("INSERT INTO studio_order_workflows(order_no,stage,carrier,tracking,updated_at) SELECT o.order_no,'proofing','4PX',?,? FROM shop_orders o JOIN customer_order_links l ON l.order_no=o.order_no WHERE o.order_no=? AND l.customer_id=? AND o.status!='cancelled' ON CONFLICT(order_no) DO UPDATE SET carrier=excluded.carrier,tracking=excluded.tracking,updated_at=excluded.updated_at WHERE studio_order_workflows.tracking=''").bind(tracking, Date.now(), trackingOrder[1], user.id).run();
      if (!saved.meta.changes) throw new CustomerError(409, "Tracking cannot be added. Refresh the order details.");
      return reply({ ok: true });
    }
    if (action === "slider") {
      const data2 = await customerBody(request), flow = String(data2.flow);
      if (!["login", "register", "forgot", "magic"].includes(flow)) throw new CustomerError(400, "Invalid form.");
      const ip2 = await customerTokenHash(request.headers.get("cf-connecting-ip") || "local");
      await customerLimit(db, "customer:slider:" + ip2, 36);
      await db.prepare("CREATE TABLE IF NOT EXISTS customer_puzzles(id TEXT PRIMARY KEY,ip TEXT,flow TEXT,x INTEGER,expires INTEGER)").run();
      const puzzle = puzzle_images_default[crypto.getRandomValues(new Uint32Array(1))[0] % puzzle_images_default.length];
      const id = crypto.randomUUID(), now = Date.now();
      await db.batch([db.prepare("DELETE FROM customer_puzzles WHERE expires<=?").bind(now), db.prepare("INSERT INTO customer_puzzles VALUES(?,?,?,?,?)").bind(id, ip2, flow, puzzle.x, now + 3e5)]);
      return reply({ id, image: puzzle.key, y: puzzle.y });
    }
    if (action === "puzzle-check") {
      const data2 = await customerBody(request), flow = String(data2.flow), ip2 = await customerTokenHash(request.headers.get("cf-connecting-ip") || "local");
      await customerLimit(db, "customer:puzzle-check:" + ip2, 48);
      const row = await db.prepare("DELETE FROM customer_puzzles WHERE id=? AND flow=? AND ip=? AND expires>? RETURNING x").bind(String(data2.id), flow, ip2, Date.now()).first();
      if (!row || typeof data2.x !== "number" || !Number.isInteger(data2.x) || Math.abs(row.x - data2.x) > 6) throw new CustomerError(403, "Please align the puzzle piece and try again.");
      const token = crypto.randomUUID(), now = Date.now();
      await db.prepare("CREATE TABLE IF NOT EXISTS customer_slider(id TEXT PRIMARY KEY,ip TEXT,flow TEXT,expires INTEGER)").run();
      await db.batch([db.prepare("DELETE FROM customer_slider WHERE expires<=?").bind(now), db.prepare("INSERT INTO customer_slider VALUES(?,?,?,?)").bind(token, ip2, flow, now + 3e5)]);
      return reply({ token });
    }
    if (action === "logout") {
      const token = (request.headers.get("cookie") || "").split(";").map((s) => s.trim()).find((s) => s.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
      if (token && /^[a-f0-9]{64}$/.test(token)) await db.prepare("DELETE FROM customer_sessions WHERE token_hash=?").bind(await customerTokenHash(token)).run();
      return reply({ ok: true }, 200, { "Set-Cookie": cookie(request, "", 0) });
    }
    if (["profile", "photo-add", "photo-remove", "claim-browser"].includes(action)) {
      const user = await customerIdentity(request, db);
      if (!user) throw new CustomerError(401, "Please sign in.");
      await customerLimit(db, `customer:changes:${user.id}`, 120);
      const data2 = await customerBody(request);
      if (action === "profile") {
        const values = ["name", "company", "country"].map((key, index) => {
          const value = typeof data2[key] === "string" ? data2[key].trim() : "";
          if (value.length > [80, 100, 80][index]) throw new CustomerError(400, "Please check your details.");
          return value;
        });
        await db.prepare("UPDATE customer_accounts SET name=?,company=?,country=?,updated_at=? WHERE id=?").bind(...values, Date.now(), user.id).run();
        return reply({ ok: true });
      }
      if (action === "photo-add") {
        if (!Array.isArray(data2.ids) || data2.ids.length > 50 || data2.ids.some((id) => typeof id !== "string" || !/^[a-z0-9-]{1,80}$/.test(id)) || new Set(data2.ids).size !== data2.ids.length) throw new CustomerError(400, "Please check your selection.");
        const now2 = Date.now();
        if (data2.ids.length) {
          try {
            await db.batch(data2.ids.map((id) => db.prepare("INSERT OR IGNORE INTO customer_saved_photos(customer_id,photo_id,created_at) VALUES(?,?,?)").bind(user.id, id, now2)));
          } catch (error) {
            if (error instanceof Error && error.message.includes("customer photo limit exceeded")) throw new CustomerError(409, "Your account can hold up to 50 references.");
            throw error;
          }
        }
        return reply({ ok: true });
      }
      if (action === "photo-remove") {
        if (typeof data2.id !== "string" || !/^[a-z0-9-]{1,80}$/.test(data2.id)) throw new CustomerError(400, "Please check your selection.");
        await db.prepare("DELETE FROM customer_saved_photos WHERE customer_id=? AND photo_id=?").bind(user.id, data2.id).run();
        return reply({ ok: true });
      }
      const token = (request.headers.get("cookie") || "").split(";").map((s) => s.trim()).find((s) => s.startsWith("lacquera_visitor="))?.slice(17);
      if (!token || !/^[a-f0-9]{64}$/.test(token)) return reply({ requests: 0, orders: 0 });
      const visitor3 = await db.prepare("SELECT id FROM chat_visitors WHERE token_hash=?").bind(await customerTokenHash(token)).first();
      if (!visitor3) return reply({ requests: 0, orders: 0 });
      const now = Date.now();
      const results = await db.batch([
        db.prepare("INSERT OR IGNORE INTO customer_request_links(thread_id,customer_id,linked_at) SELECT id,?,? FROM chat_threads WHERE visitor_id=?").bind(user.id, now, visitor3.id),
        db.prepare("INSERT OR IGNORE INTO customer_order_links(order_no,customer_id,linked_at) SELECT o.order_no,?,? FROM shop_orders o JOIN customer_request_links r ON r.thread_id=o.thread_id WHERE r.customer_id=?").bind(user.id, now, user.id)
      ]);
      return reply({ requests: results[0].meta.changes, orders: results[1].meta.changes });
    }
    if (!["register", "forgot", "login", "verify", "reset", "magic", "confirm", "magic-consume", "resend-confirm"].includes(action)) throw new CustomerError(404, "Not found.");
    const ip = await customerTokenHash(request.headers.get("cf-connecting-ip") || "local");
    await customerLimit(db, `customer:${action}:ip:${ip}`, action === "login" ? 12 : 8);
    const data = await customerBody(request);
    if (["login", "register", "forgot", "magic"].includes(action)) {
      const id = String(data.sliderId || "");
      if (!/^[a-f0-9-]{36}$/.test(id)) throw new CustomerError(403, "Please complete the puzzle verification.");
      const consumed = await db.prepare("DELETE FROM customer_slider WHERE id=? AND flow=? AND ip=? AND expires>?").bind(id, action, ip, Date.now()).run();
      if (!consumed.meta.changes) throw new CustomerError(403, "Verification expired. Please slide again.");
    }
    const modern=await authAction(request,env,action,data,{legacyVerify:verifyCustomerPassword,notify:queueAccountMail,retry:retryAccountMail});
    if(modern){if(modern.ok&&action==='login'){try{const user=await modern.clone().json();await reconcileWelcome(request,env,user.id,{notify:queueAccountMail,retry:retryAccountMail});}catch{}}return modern;}
    if (action === "register" || action === "forgot") {
      const email2 = emailValue(data.email);
      await customerLimit(db, `customer:mail:${await customerTokenHash(email2)}`, 4);
      let account = await db.prepare("SELECT id,email,password_hash,password_salt,password_iterations,password_algorithm,email_verified_at FROM customer_accounts WHERE email=?").bind(email2).first();
      const now = Date.now();
      if (action === "register" && !account) {
        await db.prepare("INSERT OR IGNORE INTO customer_accounts(id,email,password_hash,password_salt,password_iterations,created_at,updated_at) VALUES(?,?,?,?,?,?,?)").bind(crypto.randomUUID(), email2, customerRandomToken(), customerRandomToken(), CUSTOMER_PASSWORD_ITERATIONS, now, now).run();
        account = await db.prepare("SELECT id,email,password_hash,password_salt,password_iterations,password_algorithm,email_verified_at FROM customer_accounts WHERE email=?").bind(email2).first();
      }
      const eligible = action === "register" ? account && !account.email_verified_at : account && account.email_verified_at;
      const french = data.language === "fr";
      let text2 = french ? "Si vous avez demand\xE9 de l\u2019aide pour un compte Lacquera, rendez-vous sur https://lacqueras.com/account/login/?lang=fr. Sinon, ignorez ce message." : "If you requested help with a Lacquera account, please visit https://lacqueras.com/account/login/. If not, you can ignore this message.";
      if (eligible && account) {
        const token = customerRandomToken(), purpose = action === "register" ? "verify" : "reset";
        await db.prepare("INSERT INTO customer_email_tokens(token_hash,customer_id,purpose,created_at,expires_at) VALUES(?,?,?,?,?)").bind(await customerTokenHash(token), account.id, purpose, now, now + TOKEN_MS).run();
        const link = `${linkOrigin(request)}/account/login/${french ? "?lang=fr" : ""}#${purpose}=${token}`;
        text2 = french ? `Suivez ce lien pour ${purpose === "verify" ? "v\xE9rifier votre adresse et choisir votre mot de passe" : "r\xE9initialiser votre mot de passe"} :

${link}

Ce lien expire dans 30 minutes. Si vous n\u2019\xEAtes pas \xE0 l\u2019origine de cette demande, ignorez cet e-mail.` : `Follow this link to ${purpose === "verify" ? "verify your email and set your password" : "reset your password"}:

${link}

The link expires in 30 minutes. If you did not request this, ignore this email.`;
      }
      await deliver(env, { to: email2, subject: french ? "Votre compte Lacquera" : "Your Lacquera account", text: text2 });
      return reply({ ok: true, message: "If eligible, an email with the next step has been sent." });
    }
    if (action === "login") {
      const email2 = emailValue(data.email), password = typeof data.password === "string" && encoder3.encode(data.password).length <= 256 ? data.password : "";
      await customerLimit(db, `customer:login:email:${await customerTokenHash(email2)}`, 12);
      const account = await db.prepare("SELECT id,email,password_hash,password_salt,password_iterations,password_algorithm,email_verified_at FROM customer_accounts WHERE email=?").bind(email2).first();
      if (account && account.password_algorithm !== CUSTOMER_PASSWORD_ALGORITHM) throw new Error("Unsupported customer password algorithm");
      const valid = await verifyCustomerPassword(password, account?.password_salt || "0".repeat(64), account?.password_iterations || CUSTOMER_PASSWORD_ITERATIONS, account?.password_hash || "0".repeat(64));
      if (!account || !account.email_verified_at || !valid) throw new CustomerError(401, "The email or password is incorrect, or the email has not been verified.");
      return await createCustomerSession(request, db, account);
    }
    if (action === "verify" || action === "reset") {
      const token = typeof data.token === "string" ? data.token : "", password = passwordValue(data.password);
      if (!/^[a-f0-9]{64}$/.test(token)) throw new CustomerError(400, "This link is invalid or expired.");
      const tokenHash2 = await customerTokenHash(token), now = Date.now(), salt = customerRandomToken();
      const hash2 = await customerPasswordHash(password, salt, CUSTOMER_PASSWORD_ITERATIONS);
      const eligible = "SELECT customer_id FROM customer_email_tokens WHERE token_hash=? AND purpose=? AND used_at IS NULL AND expires_at>?";
      const results = await db.batch([
        db.prepare(`UPDATE customer_accounts SET password_hash=?,password_salt=?,password_iterations=?,password_algorithm=?,email_verified_at=COALESCE(email_verified_at,?),updated_at=? WHERE id=(${eligible}) AND ${action === "verify" ? "email_verified_at IS NULL" : "email_verified_at IS NOT NULL"}`).bind(hash2, salt, CUSTOMER_PASSWORD_ITERATIONS, CUSTOMER_PASSWORD_ALGORITHM, now, now, tokenHash2, action, now),
        db.prepare("DELETE FROM customer_password_credentials WHERE customer_id=(SELECT id FROM customer_accounts WHERE password_hash=? AND password_salt=?)").bind(hash2,salt),
        db.prepare("DELETE FROM customer_sessions WHERE customer_id=(SELECT id FROM customer_accounts WHERE password_hash=? AND password_salt=?)").bind(hash2, salt),
        db.prepare("UPDATE customer_email_tokens SET used_at=? WHERE customer_id=(SELECT id FROM customer_accounts WHERE password_hash=? AND password_salt=?) AND used_at IS NULL").bind(now, hash2, salt),
        db.prepare("INSERT OR IGNORE INTO customer_welcome_intents(customer_id,return_to,created_at) SELECT id,?,? FROM customer_accounts WHERE password_hash=? AND password_salt=? AND ?='verify'").bind(safeReturnTo(data.returnTo),now,hash2,salt,action)
      ]);
      if (results[0].meta.changes !== 1) throw new CustomerError(400, "This link is invalid or expired.");
      const owner=await db.prepare('SELECT * FROM customer_accounts WHERE password_hash=? AND password_salt=?').bind(hash2,salt).first();
      if(!owner)throw new CustomerError(400,'This link is invalid or expired.');
      if(action==='verify')await welcomeNewAccount(request,env,owner,{notify:queueAccountMail},data.returnTo);
      return startSession(request,db,owner,{returnTo:data.returnTo});
    }
    throw new CustomerError(404, "Not found.");
  } catch (error) {
    if (error instanceof CustomerError) return reply({ error: error.message }, error.status);
    console.error("Customer account request failed");
    return reply({ error: "Customer accounts are temporarily unavailable. Please try again later." }, 503);
  }
}
__name(handleCustomer, "handleCustomer");

// server/pvc-quote.ts
var prefix = "pvc_quote:";
var hex2 = /* @__PURE__ */ __name((bytes) => Array.from(bytes, (b2) => b2.toString(16).padStart(2, "0")).join(""), "hex");
var keyFor = /* @__PURE__ */ __name(async (token) => prefix + hex2(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)))), "keyFor");
async function createPvcQuote(db, sel, amount) {
  if (!sel || typeof sel !== "object" || Array.isArray(sel) || JSON.stringify(sel).length > 5e3) throw Error("Invalid PVC configuration.");
  if (typeof amount !== "string" || !/^(?:0|[1-9]\d{0,6})(?:\.\d{1,2})?$/.test(amount)) throw Error("Enter a valid USD amount with at most two decimal places.");
  const cents = Math.round(Number(amount) * 100);
  if (!Number.isSafeInteger(cents) || cents <= 0) throw Error("Enter a positive USD amount.");
  const selection = sel;
  const result = quote(catalog_default, "bc-pvc", selection);
  const available = options(catalog_default, "bc-pvc", selection);
  if (!result.ok || selection.size !== "any" || !available.surfaces.includes(selection.surface)) throw Error("Choose a valid PVC configuration.");
  const token = hex2(crypto.getRandomValues(new Uint8Array(32)));
  const record = { sel: selection, cents, expires: Date.now() + 7 * 864e5 };
  await db.prepare("INSERT INTO studio_settings(key,value) VALUES(?,?)").bind(await keyFor(token), JSON.stringify(record)).run();
  return { token, ...record };
}
__name(createPvcQuote, "createPvcQuote");
async function getPvcQuote(db, token) {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return null;
  const row = await db.prepare("SELECT value FROM studio_settings WHERE key=?").bind(await keyFor(token)).first();
  if (!row) return null;
  let record;
  try {
    record = JSON.parse(row.value);
  } catch {
    throw Error("Invalid stored PVC quote.");
  }
  if (!record || !Number.isSafeInteger(record.cents) || record.cents <= 0 || !Number.isSafeInteger(record.expires) || !record.sel || typeof record.sel !== "object") throw Error("Invalid stored PVC quote.");
  if (record.expires <= Date.now()) return null;
  return record;
}
__name(getPvcQuote, "getPvcQuote");
function pricedPvcQuote(record) {
  const result = quote(catalog_default, "bc-pvc", record.sel);
  if (!result.ok) throw Error("PVC quote configuration is no longer available.");
  return {
    ...result,
    total: record.cents / 100,
    unit: record.cents / 100 / result.qty,
    quoted: [],
    lines: [...result.lines.map((line) => ({ label: line.label, amount: 0 })), { label: "Custom PVC product price", amount: record.cents / 100 }]
  };
}
__name(pricedPvcQuote, "pricedPvcQuote");

// server/private-pricing/product-quotes.mjs
applyStickerCatalog(PRODUCTS,catalog_default);
const stickerStorefront=createStickerStorefront({catalog:catalog_default,products:PRODUCTS,options,quote,base:storefrontBase});
var quoteProducts = {
  ...PRODUCTS,
  "card-config": { name: "Custom Business Cards / Cotton Configurator", engine: "config", path: "/configure/" }
};
function productQuoteSelection(catalog, id, sel) {
  const product = PRODUCTS[id];
  if (!product || product.engine === "sample") throw Error("Free sample kits use the existing sample request flow, not a paid quote.");
  if (!sel || typeof sel !== "object" || Array.isArray(sel) || JSON.stringify(sel).length > 5e3) throw Error("Choose a valid product configuration.");
  sel = canonicalSelection(id, sel);
  const o = options(catalog, id, sel);
  const includes = /* @__PURE__ */ __name((values, value) => values?.includes(value), "includes");
  const has = /* @__PURE__ */ __name((values, value) => values?.some((item) => item.id === value), "has");
  const rows = designQuantities(sel);
  let valid = rows ? rows.every((quantity) => includes(o.quantities, quantity)) : includes(o.quantities, sel.qty);
  if (product.engine === "bc") {
    valid &&= has(o.variants, sel.variant) && includes(o.surfaces, sel.surface) && includes(o.corners, sel.corners) && o.sizes.some((size) => size.id === sel.size && (!size.metal || size.metal === sel.metalSize));
  } else if (product.engine === "card") {
    valid &&= has(o.variants, sel.variant) && has(o.sizes, sel.size) && includes(o.corners, sel.corners) && includes(o.laminations, sel.lamination) && (o.papers.length ? has(o.papers, sel.paper) : sel.paper === null);
  } else if (product.engine === "flyer") {
    valid &&= has(o.papers, sel.paper) && has(o.folds, sel.fold) && has(o.laminations, sel.lamination) && (has(o.sizes, sel.size) || o.custom && sel.size === "custom");
  } else if (product.engine === "sticker") {
    valid &&= has(o.materials, sel.material) && includes(o.shapes, sel.shape) && includes(o.laminations, sel.lamination) && includes(o.delivery, sel.delivery) && (has(o.sizes, sel.size) || o.custom && sel.size === "custom");
  } else if (product.engine === "sleeve") {
    valid &&= includes(o.variants, sel.option);
  }
  if (["bc", "card"].includes(product.engine)) {
    if (!sel.finishes || typeof sel.finishes !== "object" || Array.isArray(sel.finishes)) valid = false;
    for (const [id2, finish] of Object.entries(sel.finishes || {})) {
      if (id2 === "flood" && product.line === "cotton") {
        valid &&= o.flood && [1, 2].includes(finish?.sides);
        continue;
      }
      const available = o.finishes.find((item) => item.id === id2);
      valid &&= !!available && available.state === "yes" && !!finish && typeof finish === "object" && finish.on === true && [void 0, 1, 2].includes(finish.sides) && (!available.oneSide || finish.sides !== 2);
      if (id2 === "hotFoil" && product.line !== "pvc") {
        valid &&= [1, 2, 3].includes(finish?.colours) && (!finish.colourNames || Array.isArray(finish.colourNames) && finish.colourNames.length <= finish.colours && finish.colourNames.every((colour) => o.foilColours.includes(colour)));
      }
    }
  }
  if (!valid) throw Error("Choose a valid product configuration and quantity.");
  const result = quote(catalog, id, sel, { customQuote: true });
  if (!result.ok) throw Error(result.errors[0] || "This configuration is not available.");
  const lines = result.lines.map((line) => ({ ...line, label: line.label.replace(" (larger than 0.144 m\xB2, priced by the studio)", "") }));
  if (product.engine === "sleeve") lines.splice(0, lines.length, { label: `${sel.qty} \xD7 ${product.name} \xB7 ${sel.option}`, amount: null });
  return { ...result, lines };
}
__name(productQuoteSelection, "productQuoteSelection");

// server/product-quote.ts
var ProductQuoteError = class extends Error {
  constructor(message2, status = 400) {
    super(message2);
    this.status = status;
  }
  static {
    __name(this, "ProductQuoteError");
  }
};
var hex3 = /* @__PURE__ */ __name((bytes) => Array.from(bytes, (b2) => b2.toString(16).padStart(2, "0")).join(""), "hex");
var tokenHash = /* @__PURE__ */ __name(async (token) => hex3(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)))), "tokenHash");
var prefix2 = "product_quote:";
var archivePrefix = /* @__PURE__ */ __name((threadId) => "product_quote_thread:" + threadId + ":", "archivePrefix");
function configuration(id, sel) {
  if (typeof id !== "string" || !Object.hasOwn(quoteProducts, id) || !sel || typeof sel !== "object" || Array.isArray(sel) || JSON.stringify(sel).length > 5e3) throw new ProductQuoteError("Choose a valid product configuration.");
  if (id === CONFIG_ID) {
    const result = priceConfig(sel, true);
    if (!result.ok) throw new ProductQuoteError(result.errors[0]);
    return result;
  }
  try {
    return productQuoteSelection(catalog_default, id, sel);
  } catch (error) {
    throw new ProductQuoteError(error instanceof Error ? error.message : "Invalid product configuration.");
  }
}
__name(configuration, "configuration");
async function createProductQuote(db, threadId, id, sel, amount, clientId) {
  configuration(id, sel);
  if (typeof amount !== "string" || !/^(?:0|[1-9]\d{0,6})(?:\.\d{1,2})?$/.test(amount)) throw new ProductQuoteError("Enter a valid USD amount with at most two decimal places.");
  const cents = Math.round(Number(amount) * 100);
  if (!Number.isSafeInteger(cents) || cents <= 0) throw new ProductQuoteError("Enter a positive USD amount.");
  const token = hex3(crypto.getRandomValues(new Uint8Array(32))), hash2 = await tokenHash(token), created = Date.now();
  const record = { id, threadId, sel, cents, created, expires: created + 7 * 864e5 };
  if (clientId !== void 0) {
    if (typeof clientId !== "string" || !/^[a-f0-9-]{36}$/.test(clientId)) throw new ProductQuoteError("Invalid payment link request.");
    const canonical = /* @__PURE__ */ __name((value) => Array.isArray(value) ? value.map(canonical) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).sort(([a3], [b2]) => a3.localeCompare(b2)).map(([key, v2]) => [key, canonical(v2)])) : value, "canonical");
    const fingerprint = await tokenHash(JSON.stringify(canonical({ id, sel, cents }))), requestKey = "product_quote_request:" + threadId + ":" + clientId;
    const saved = { ...record, token, fingerprint };
    await db.batch([
      db.prepare("INSERT OR IGNORE INTO studio_settings(key,value) VALUES(?,?)").bind(requestKey, JSON.stringify(saved)),
      db.prepare("INSERT INTO studio_settings(key,value) SELECT ?,? WHERE json_extract((SELECT value FROM studio_settings WHERE key=?),'$.token')=?").bind(prefix2 + hash2, JSON.stringify(record), requestKey, token),
      db.prepare("INSERT INTO studio_settings(key,value) SELECT ?,? WHERE json_extract((SELECT value FROM studio_settings WHERE key=?),'$.token')=?").bind(archivePrefix(threadId) + created + ":" + hash2, JSON.stringify({ ...record, token, name: quoteProducts[record.id].name, quote: pricedProductQuote(record) }), requestKey, token)
    ]);
    const stored = await db.prepare("SELECT value FROM studio_settings WHERE key=?").bind(requestKey).first();
    if (!stored) throw Error("Payment link request was not persisted.");
    const result = JSON.parse(stored.value);
    if (result.fingerprint !== fingerprint) throw new ProductQuoteError("This payment link request was already used for different specifications or amount.", 409);
    if (result.expires <= Date.now()) throw new ProductQuoteError("This payment link has expired. Create a new link.", 409);
    return result;
  }
  await db.batch([
    db.prepare("INSERT INTO studio_settings(key,value) VALUES(?,?)").bind(prefix2 + hash2, JSON.stringify(record)),
    db.prepare("INSERT INTO studio_settings(key,value) VALUES(?,?)").bind(archivePrefix(threadId) + created + ":" + hash2, JSON.stringify({ ...record, token, name: quoteProducts[record.id].name, quote: pricedProductQuote(record) }))
  ]);
  return { ...record, token };
}
__name(createProductQuote, "createProductQuote");
async function getProductQuote(db, token) {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return null;
  const row = await db.prepare("SELECT value FROM studio_settings WHERE key=?").bind(prefix2 + await tokenHash(token)).first();
  if (!row) return null;
  const record = JSON.parse(row.value);
  if (!record || !Number.isSafeInteger(record.cents) || record.cents <= 0 || !Number.isSafeInteger(record.expires) || !Number.isSafeInteger(record.created) || typeof record.threadId !== "string") throw Error("Invalid stored product quote.");
  if (record.expires <= Date.now()) return null;
  if (!await db.prepare("SELECT id FROM chat_threads WHERE id=?").bind(record.threadId).first()) return null;
  return record;
}
__name(getProductQuote, "getProductQuote");
function pricedProductQuote(record) {
  const result = configuration(record.id, record.sel);
  return {
    ...result,
    name: quoteProducts[record.id].name,
    ok: true,
    total: record.cents / 100,
    qty: result.qty,
    unit: record.cents / 100 / result.qty,
    quoted: [],
    lines: [...result.lines.map((line) => ({ label: line.label, amount: 0 })), { label: "Custom product total \xB7 free delivery", amount: record.cents / 100 }]
  };
}
__name(pricedProductQuote, "pricedProductQuote");
async function productQuoteHistory(db, threadId, after = "") {
  const start = archivePrefix(threadId);
  if (after && !/^\d{13}:[a-f0-9]{64}$/.test(after)) throw new ProductQuoteError("Invalid quotation history page.");
  const rows = await db.prepare("SELECT key,value FROM studio_settings WHERE key>? AND key<? ORDER BY key DESC LIMIT 51").bind(start, start + (after || "~")).all();
  return { quotes: rows.results.slice(0, 50).map((row) => {
    const record = JSON.parse(row.value);
    if (record.threadId !== threadId) throw Error("Quotation archive thread mismatch.");
    return record;
  }), next: rows.results.length > 50 ? rows.results[49].key.slice(start.length) : null };
}
__name(productQuoteHistory, "productQuoteHistory");

// public/shop/sample-destinations.mjs
var codes = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");
var destinations = new Set(codes);
var SAMPLE_GRAMS = 300;
function sampleDestinations(existing, language = "en") {
  const known = new Map(existing.map((entry) => [entry.code, entry.name]));
  const names = new Intl.DisplayNames([language || "en"], { type: "region" });
  return codes.map((code) => ({ code, name: known.get(code) || names.of(code) })).sort((a3, b2) => a3.name.localeCompare(b2.name, language || "en"));
}
__name(sampleDestinations, "sampleDestinations");

// server/shop.ts
var PRODUCTS2 = PRODUCTS;
var HttpError = class extends Error {
  constructor(status, message2) {
    super(message2);
    this.status = status;
  }
  static {
    __name(this, "HttpError");
  }
};
var json2 = /* @__PURE__ */ __name((data, status = 200, headers2 = {}) => Response.json(data, { status, headers: { "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex", ...headers2 } }), "json");
var hex4 = /* @__PURE__ */ __name((b2) => [...new Uint8Array(b2)].map((n) => n.toString(16).padStart(2, "0")).join(""), "hex");
var sha = /* @__PURE__ */ __name(async (s) => hex4(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))), "sha");
var str = /* @__PURE__ */ __name((v2, max, required = false, label = "field") => {
  const s = typeof v2 === "string" ? v2.trim() : "";
  if (required && !s) throw new HttpError(400, `Please fill in your ${label}.`);
  if (s.length > max) throw new HttpError(400, `Your ${label} is too long.`);
  return s;
}, "str");
var money = /* @__PURE__ */ __name((n) => "$" + n.toFixed(2), "money");
var paypalConfigured = /* @__PURE__ */ __name((env, origin) => {
  if (env.PAYPAL_ENABLED !== "true" || !env.PAYPAL_CLIENT_ID || !env.PAYPAL_CLIENT_SECRET || !["sandbox", "live"].includes(env.PAYPAL_ENV || "") || env.PAYPAL_RETURN_ORIGIN !== origin) return false;
  try {
    return new URL(origin).protocol === "https:";
  } catch {
    return false;
  }
}, "paypalConfigured");
async function readJson(request) {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new HttpError(415, "Please send JSON.");
  const text2 = await request.text();
  if (text2.length > 4e4) throw new HttpError(413, "This order is too large. Please split it or contact the studio.");
  try {
    const d = JSON.parse(text2);
    if (d && typeof d === "object" && !Array.isArray(d)) return d;
  } catch {
  }
  throw new HttpError(400, "Invalid request.");
}
__name(readJson, "readJson");
async function rate(db, key, max, windowMs) {
  const now = Date.now();
  const r = await db.prepare("INSERT INTO chat_rate_limits (key,count,reset_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at <= ? THEN 1 ELSE count+1 END, reset_at=CASE WHEN reset_at <= ? THEN excluded.reset_at ELSE reset_at END RETURNING count").bind(key, now + windowMs, now, now).first();
  if ((r?.count || 0) > max) throw new HttpError(429, "Please wait a moment before trying again.");
}
__name(rate, "rate");
async function visitorId(request, db, secure) {
  const token = (request.headers.get("cookie") || "").split(";").map((s) => s.trim()).find((s) => s.startsWith("lacquera_visitor="))?.slice(17);
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    const v2 = await db.prepare("SELECT id FROM chat_visitors WHERE token_hash=?").bind(await sha(token)).first();
    if (v2) return { id: v2.id, cookie: "" };
  }
  const fresh = hex4(crypto.getRandomValues(new Uint8Array(32)).buffer);
  const id = crypto.randomUUID();
  await db.prepare("INSERT INTO chat_visitors (id,token_hash,created_at) VALUES (?,?,?)").bind(id, await sha(fresh), Date.now()).run();
  return { id, cookie: `lacquera_visitor=${fresh}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000${secure ? "; Secure" : ""}` };
}
__name(visitorId, "visitorId");
function shippingFor(country, speed, subtotal, freeOver) {
  const s = settings_default.shipping;
  if (speed !== "express" && freeOver && subtotal >= freeOver) return 0;
  if (!s?.enabled) return null;
  const zone = s.zones.find((z) => z.countries.includes(country)) || s.zones.find((z) => z.countries.includes("*"));
  const r = zone?.rates?.[speed === "express" ? "express" : "standard"];
  if (r == null) return null;
  if (speed !== "express" && s.freeOver && subtotal >= s.freeOver) return 0;
  return Number(r);
}
__name(shippingFor, "shippingFor");
function hasCotton(items) {
  return items.some((item) => item?.id === CONFIG_ID && globalThis.LacqueraCatalog.papers.some((p2) => p2.id === item.sel?.paper && p2.family === "cotton"));
}
__name(hasCotton, "hasCotton");
function hasPvc(items) {
  return items.some((item) => item?.id === "bc-pvc");
}
__name(hasPvc, "hasPvc");
function hasSamples(items) {
  return items.some((item) => item?.id === "sample-kit");
}
__name(hasSamples, "hasSamples");
async function ensureSamplesEnabled(db, items) {
  if (!hasSamples(items)) return;
  const setting = await db.prepare("SELECT value FROM studio_settings WHERE key='samples_enabled'").first();
  if (setting?.value === "false") throw new HttpError(403, "Sample kits are currently unavailable. Please contact the studio.");
}
__name(ensureSamplesEnabled, "ensureSamplesEnabled");
function paperMass(item) {
  const s = item.sel || {}, c2 = catalog_default, p2 = PRODUCTS2[item.id];
  try {
    if (s.designQuantities !== void 0) designQuantities(s, item.id === CONFIG_ID ? "quantity" : "qty");
  } catch {
    return null;
  }
  if (item.id === "sample-kit") return Number.isSafeInteger(s.qty) && s.qty >= 1 && s.qty <= 20 ? SAMPLE_GRAMS * s.qty : null;
  let width = 0, height = 0, gsm = 0, count = Number(s.qty);
  const grams = /* @__PURE__ */ __name((variant) => Number(/([0-9.]+)\s*gsm/i.exec(variant?.thickness || "")?.[1]), "grams");
  if (item.id === CONFIG_ID) {
    const paper = globalThis.LacqueraCatalog.papers.find((v2) => v2.id === s.paper);
    if (!paper || ["metal", "pvc", "nfc"].includes(paper.family)) return null;
    if (!Number.isSafeInteger(Number(s.quantity)) || Number(s.quantity) <= 0 || !Number.isSafeInteger(Number(s.designs)) || Number(s.designs) <= 0) return null;
    gsm = Number(paper.paperProfiles?.find((profile) => profile.name === s.surface)?.weight ?? paper.weight);
    count = Number(s.quantity) * (s.designQuantities ? 1 : Number(s.designs));
    width = s.size === "square" ? 65.024 : s.size === "standard" ? 88.9 : Number(s.width);
    height = s.size === "square" ? 65.024 : s.size === "standard" ? 50.8 : Number(s.height);
    if (s.finishes?.includes("duplex")) return null;
  } else if (p2?.engine === "bc") {
    if (p2.line === "pvc") {
      const weight = pvcShippingWeight(s);
      return weight === null ? null : weight - 350;
    }
    if (p2.line === "metal") return null;
    gsm = grams(c2.businessCards[p2.line].variants.find((v2) => v2.id === s.variant));
    width = s.size === "sq" ? 65.024 : 88.9;
    height = s.size === "sq" ? 65.024 : 50.8;
  } else if (p2?.engine === "card" || p2?.engine === "flyer" || p2?.engine === "sticker") {
    const group = p2.engine === "card" ? c2.cards : p2.engine === "flyer" ? c2.flyers : c2.stickers;
    const size = s.size === "custom" ? s.custom : group.sizes.find((v2) => v2.id === s.size);
    width = Number(size?.w);
    height = Number(s.shape === "circle" ? size?.w : size?.h);
    if (p2.engine === "card") gsm = grams(group.variants.find((v2) => v2.id === s.variant));
    else if (p2.engine === "flyer") gsm = group.papers.find((v2) => v2.id === s.paper)?.gsm;
    else {
      if (!Number.isSafeInteger(count) || count <= 0 || !Number.isSafeInteger(Number(s.designs)) || Number(s.designs) <= 0) return null;
      gsm = 157;
      if (!s.designQuantities) count *= Number(s.designs);
    }
  }
  const mass = width * height * gsm * count / 1e6;
  return Number.isFinite(mass) && width > 0 && height > 0 && gsm > 0 && Number.isSafeInteger(count) && count > 0 ? mass : null;
}
__name(paperMass, "paperMass");
function siteFreightCny(grams, country, inclusiveUpperBounds = false) {
  if (!Number.isFinite(grams) || grams <= 0 || !settings_default.countries.some((c2) => c2.code === country && c2.code !== "OTHER")) return null;
  const weight = Math.max(50, Math.ceil(grams / 50) * 50);
  if (weight > 3e3) return null;
  const bands = [
    { below: 100, rate: 162, fee: 25 },
    { below: 200, rate: 161, fee: 25 },
    { below: 340, rate: 163, fee: 27 },
    { below: 450, rate: 163, fee: 28 },
    { below: 700, rate: 164, fee: 38 },
    { below: 1e3, rate: 163, fee: 38 },
    { below: 2e3, rate: 163, fee: 38 },
    { below: 3e3, rate: 163, fee: 38 }
  ];
  const band = bands.find((b2) => weight < b2.below || inclusiveUpperBounds && weight === b2.below || b2.below === 3e3 && weight === 3e3);
  const baseCny = Math.round((weight * band.rate / 1e3 + band.fee) * 100) / 100;
  const cny = inclusiveUpperBounds ? Math.round(baseCny * (country === "US" ? 1 : 1.05) * 100) / 100 : Math.round((weight * band.rate + band.fee * 1e3) * (country === "US" ? 100 : 105) / 1e3) / 100;
  return { weight, cny };
}
__name(siteFreightCny, "siteFreightCny");
async function cartFreight(items, country) {
  if (!Array.isArray(items) || !items.length || items.length > 20) throw new HttpError(422, "Shipping cannot be calculated for this cart.");
  const cotton = hasCotton(items), pvc = hasPvc(items), samples = hasSamples(items);
  let grams = samples ? 0 : pvc ? 350 : 300;
  for (const line of items) {
    if (!line || typeof line.id !== "string") throw new HttpError(422, "Shipping cannot be calculated for this selection.");
    if (cotton || pvc || samples) {
      const config = line.id === CONFIG_ID ? priceConfig(line.sel) : null;
      const valid = config ? config.ok || config.errors[0] === "This selection needs a quotation first." : !!PRODUCTS2[line.id] && quote(catalog_default, line.id, line.sel || {}).ok;
      if (!valid) throw new HttpError(422, "Shipping cannot be calculated for this selection.");
    }
    const mass = paperMass(line);
    if (!mass) throw new HttpError(422, "Shipping cannot be calculated for this selection.");
    grams += mass;
  }
  const sampleOnly = items.every((item) => item.id === "sample-kit");
  const estimate = pvc || samples ? pvcFreightCny(grams, country, sampleOnly ? sampleDestinations(settings_default.countries) : settings_default.countries) : siteFreightCny(grams, country, !cotton);
  if (!estimate) throw new HttpError(422, "Shipping is unavailable for this destination or parcel weight.");
  try {
    const fx = await fetch("https://api.frankfurter.dev/v1/latest?base=USD&symbols=CNY", { cf: { cacheTtl: 3600, cacheEverything: true }, signal: AbortSignal.timeout(7e3) });
    const rate3 = (await fx.json()).rates.CNY;
    if (!fx.ok || !Number.isFinite(rate3) || rate3 <= 0) throw Error("Invalid exchange rate");
    return { ...estimate, usd: Math.ceil(estimate.cny / rate3 * 100) / 100, channel: "Site estimate", source: "site", markupPercent: country === "US" ? 0 : 5 };
  } catch (error) {
    console.error("Site shipping exchange rate unavailable", error);
    throw new HttpError(503, "Shipping exchange rate is temporarily unavailable. Please try again.");
  }
}
__name(cartFreight, "cartFreight");
async function stripeSession(env, origin, orderNo, email2, lines) {
  const f2 = new URLSearchParams();
  f2.set("mode", "payment");
  f2.set("customer_email", email2);
  f2.set("client_reference_id", orderNo);
  f2.set("metadata[order]", orderNo);
  f2.set("success_url", `${origin}/order/thanks/?order=${encodeURIComponent(orderNo)}&paid=1`);
  f2.set("cancel_url", `${origin}/order/thanks/?order=${encodeURIComponent(orderNo)}&paid=0`);
  lines.forEach((l2, i) => {
    f2.set(`line_items[${i}][quantity]`, "1");
    f2.set(`line_items[${i}][price_data][currency]`, "usd");
    f2.set(`line_items[${i}][price_data][unit_amount]`, String(Math.round(l2.amount * 100)));
    f2.set(`line_items[${i}][price_data][product_data][name]`, l2.name.slice(0, 250));
  });
  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    body: f2,
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
    signal: AbortSignal.timeout(1e4)
  });
  if (!r.ok) {
    console.error("Stripe session failed", r.status);
    return null;
  }
  const d = await r.json();
  return d.url ? d : null;
}
__name(stripeSession, "stripeSession");
async function priceCheckoutItems(items,db){
  await ensureSamplesEnabled(db, items);
  const priced = await Promise.all(items.map(async (it) => {
    if (it?.productQuoteToken !== void 0) {
      if (it.pvcQuoteToken !== void 0) throw new HttpError(400, "Invalid product quote.");
      const record = await getProductQuote(db, it.productQuoteToken);
      if (!record || record.id !== it.id || JSON.stringify(record.sel) !== JSON.stringify(it.sel)) throw new HttpError(409, "This product quote is invalid, changed or expired. Please contact the studio.");
      const q2 = pricedProductQuote(record);
      return { id: record.id, sel: record.sel, name: q2.name || q2.product, q: q2, quoteRef: (await sha(it.productQuoteToken)).slice(0, 16) };
    }
    if (it && it.id === CONFIG_ID) {
      const cq = priceConfig(it.sel);
      if (!cq.ok) throw new HttpError(400, cq.errors[0]);
      const artworkLink = str(it.sel?.artworkLink, 500);
      if (artworkLink && !/^https:\/\//i.test(artworkLink)) throw new HttpError(400, "Artwork links must start with https://");
      str(it.sel?.notes, 2e3);
      return { id: CONFIG_ID, sel: it.sel, name: cq.name, q: cq };
    }
    if (!it || typeof it.id !== "string" || !PRODUCTS2[it.id]) throw new HttpError(400, "A product in your cart is no longer available.");
    if (it.pvcQuoteToken !== void 0) {
      if (it.id !== "bc-pvc") throw new HttpError(400, "Invalid PVC quote.");
      const record = await getPvcQuote(db, it.pvcQuoteToken);
      if (!record || JSON.stringify(it.sel) !== JSON.stringify(record.sel)) throw new HttpError(409, "This PVC quote is invalid, changed or expired. Please contact the studio.");
      return { id: it.id, sel: record.sel, name: PRODUCTS2[it.id].name, q: pricedPvcQuote(record), quoteRef: (await sha(it.pvcQuoteToken)).slice(0, 16) };
    }
    const q = quote(catalog_default, it.id, it.sel || {});
    if (!q.ok) throw new HttpError(400, `${PRODUCTS2[it.id].name}: ${q.errors[0]}`);
    return { id: it.id, sel: it.sel, name: PRODUCTS2[it.id].name, q };
  }));
  return priced;
}
async function createOrder(request, env, ctx) {
  const db = env.DB;
  const url = new URL(request.url);
  if (request.headers.get("origin") !== url.origin) throw new HttpError(403, "Please order from the Lacquera website.");
  await rate(db, "shop:ip:" + await sha(request.headers.get("cf-connecting-ip") || "local"), 20, 36e5);
  const b2 = await readJson(request);
  const c2 = b2.customer || {};
  const customer = {
    email: str(c2.email, 160, true, "email"),
    name: str(c2.name, 100, true, "name"),
    country: str(c2.country, 8, true, "country"),
    address: str(c2.address, 200, true, "street address"),
    city: str(c2.city, 100, true, "city"),
    postcode: str(c2.postcode, 20),
    phone: str(c2.phone, 40),
    notes: str(c2.notes, 1500),
    artworkNotes: str(c2.artworkNotes, 1500),
    artwork: str(c2.artwork, 10) || "later",
    artworkLink: str(c2.artworkLink, 500),
    speed: str(c2.speed, 10) || "standard"
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) throw new HttpError(400, "Please enter a valid email address.");
  if (customer.artworkLink && !/^https:\/\//.test(customer.artworkLink)) throw new HttpError(400, "Artwork links must start with https://");
  if (!["later", "link", "design", "upload"].includes(customer.artwork)) throw new HttpError(400, "Choose an artwork option.");
  const files = [];
  if (customer.artwork === "upload") {
    const uploads = b2.artworkFiles;
    if (!uploads || typeof uploads !== "object" || Array.isArray(uploads)) throw new HttpError(400, "Upload your front artwork before ordering.");
    const tokens = uploads;
    if (!tokens.front) throw new HttpError(400, "Upload your front artwork before ordering.");
    for (const side of ["front", "back"]) {
      if (!tokens[side]) continue;
      let file;
      try {
        file = await checkoutArtwork(tokens[side], db, env);
      } catch {
        throw new HttpError(503, "Artwork verification is temporarily unavailable.");
      }
      if (!file) throw new HttpError(400, "An artwork upload is invalid or expired. Please upload it again.");
      files.push({ side, ...file });
    }
  }
  const clientId = str(b2.clientId, 80, true, "request");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(clientId)) throw new HttpError(400, "Invalid checkout request. Please reload the page.");
  const requestHash = await sha(clientId);
  const requestDigest = await sha(JSON.stringify(b2));
  const saved = await db.prepare("SELECT r.order_no,r.mode,r.provider,r.payment_url,r.request_digest,o.total,o.status,o.stripe_session FROM checkout_requests r JOIN shop_orders o ON o.order_no=r.order_no WHERE r.request_hash=?").bind(requestHash).first();
  if (saved) {
    if (saved.request_digest !== requestDigest)
      return json2({ error: `Order ${saved.order_no} is already saved. Please contact the studio before changing it.` }, 409);
    if (saved.mode === "pay" && !saved.payment_url)
      return json2({ error: `Order ${saved.order_no} is saved, but payment could not be started. Please contact the studio before placing another order.` }, 409);
    return json2({ order: saved.order_no, total: saved.total, paypalOrderId: saved.status !== "paid" && saved.stripe_session?.startsWith("pp:") ? saved.stripe_session.slice(3) : void 0, payUrl: saved.status === "paid" ? void 0 : saved.payment_url || void 0 }, 200);
  }

  if (Array.isArray(b2.items) && b2.items.length > 20) throw new HttpError(400, "Please split this order into smaller carts.");
  const items = Array.isArray(b2.items) ? b2.items.slice(0, 20) : [];
  if (!items.length) throw new HttpError(400, "Your cart is empty.");
  if (Array.isArray(b2.items) && b2.items.some((it) => it?.productQuoteToken !== void 0) && b2.items.length !== 1) throw new HttpError(400, "Product quotes must be checked out separately.");
  const priced = await priceCheckoutItems(items,db);
  const subtotal = Math.round(priced.reduce((s, p2) => s + p2.q.total, 0) * 100) / 100;
  if (priced.some((p2) => !Number.isFinite(p2.q.total) || p2.q.total < 0)) throw new HttpError(400, "This order needs a price confirmation.");
  const quoted = priced.some((p2) => p2.q.quoted.length);
  const threshold = await db.prepare("SELECT value FROM studio_settings WHERE key='free_shipping'").first();
  const freeOver = threshold ? threshold.value ? Number(threshold.value) : null : settings_default.shipping.freeOver;
  if (freeOver !== null && (!Number.isFinite(freeOver) || freeOver <= 0)) throw new HttpError(503, "Shipping settings are unavailable. Please contact the studio.");
  const cotton = hasCotton(items), pvc = hasPvc(items), samples = hasSamples(items);
  const freeProductQuote = priced.length === 1 && !!priced[0].quoteRef;
  if (freeProductQuote && !settings_default.countries.some((c3) => c3.code === customer.country && c3.code !== "OTHER")) throw new HttpError(422, "Shipping is unavailable for this destination.");
  let ship = freeProductQuote ? 0 : cotton || pvc || samples ? null : shippingFor(customer.country, customer.speed, subtotal, freeOver);
  let freight = null;
  if (ship === null) {
    freight = await cartFreight(items, customer.country);
    ship = freight.usd;
  }
  const account = env.CUSTOMER_ACCOUNTS_ENABLED === "true" && env.CUSTOMER_EMAIL_FROM && env.RESEND_API_KEY ? await customerIdentity(request, db) : null;
  const promotion = await promotionPreview(db,freeProductQuote?null:account,subtotal,customer.email);
  const total = Math.round((promotion.netSubtotal + (ship || 0)) * 100) / 100;
  if ((freeProductQuote || cotton || pvc || samples) && (b2.expectedTotal === void 0 || b2.expectedShipping === void 0)) throw new HttpError(409, "Please review your shipping quote before ordering.");
  if (b2.expectedTotal !== void 0 && (typeof b2.expectedTotal !== "number" || !Number.isFinite(b2.expectedTotal) || Math.round(b2.expectedTotal * 100) !== Math.round(total * 100))) throw new HttpError(409, "Shipping or pricing changed. Please reload checkout and review the total.");
  if (b2.expectedShipping !== void 0 && (b2.expectedShipping !== null && (typeof b2.expectedShipping !== "number" || !Number.isFinite(b2.expectedShipping)) || b2.expectedShipping !== ship)) throw new HttpError(409, "Shipping changed. Please reload checkout and review the delivery terms.");
  const mode = b2.mode === "pay" ? "pay" : "proof";
  const provider = b2.provider === "paypal" ? "paypal" : "stripe";
  if (mode === "pay" && (!Number.isFinite(total) || total <= 0)) throw new HttpError(400, "This order cannot be paid online.");
  const v2 = await visitorId(request, db, url.protocol === "https:");
  const cookieHeaders = v2.cookie ? { "Set-Cookie": v2.cookie } : {};
  const existing = await db.prepare("SELECT id FROM chat_threads WHERE visitor_id=? AND request_key=?").bind(v2.id, "order:" + clientId).first();
  if (existing) {
    const o = await db.prepare("SELECT order_no,total FROM shop_orders WHERE thread_id=?").bind(existing.id).first();
    if (mode === "pay") return json2({ error: `Order ${o?.order_no || ""} is already saved. Please contact the studio about payment.` }, 409, cookieHeaders);
    return json2({ order: o?.order_no, total: o?.total }, 200, cookieHeaders);
  }
  const orderNo = "LQ-" + (/* @__PURE__ */ new Date()).toISOString().slice(2, 10).replace(/-/g, "") + "-" + hex4(crypto.getRandomValues(new Uint8Array(3)).buffer).toUpperCase();
  const summary = [
    `Order ${orderNo}`,
    ...priced.flatMap((p2, i) => [`${i + 1}. ${p2.name}: ${money(p2.q.total)}${p2.quoteRef ? ` (custom product quote ${p2.quoteRef})` : ""}`, ...p2.q.lines.map((l2) => `   - ${l2.label}${p2.quoteRef ? "" : ": " + (l2.amount == null ? "price at proof" : money(l2.amount))}`)]),
    ...priced.filter((p2) => p2.id === CONFIG_ID).flatMap((p2) => [p2.sel?.tone ? `Paper colour: ${str(p2.sel.tone, 80)}` : "", p2.sel?.artworkLink ? `Artwork link: ${str(p2.sel.artworkLink, 500)}` : "", p2.sel?.notes ? `Project notes: ${str(p2.sel.notes, 2e3)}` : ""].filter(Boolean)),
    `Products: ${money(subtotal)}`,
    ...(promotion.discount ? [`First-order saving (15%): -${money(promotion.discount)}`] : []),
    `Shipping (${freeProductQuote ? "free delivery" : freight ? "Site estimate \xA5" + freight.cny.toFixed(2) + " / " + freight.weight + " g" + (freight.markupPercent ? " / " + freight.markupPercent + "% non-US markup" : "") : customer.speed}): ${ship == null ? "billed separately after proof" : money(ship)}`,
    `Total due now: ${money(total)}${quoted || ship == null ? " (known items only; the rest is billed after proof)" : ""}`,
    "",
    `Ship to: ${customer.name}, ${customer.address}, ${customer.city} ${customer.postcode}, ${customer.country}${customer.phone ? " \xB7 " + customer.phone : ""}`,
    ...priced.filter((p2) => /^[a-f0-9]{24}$/.test(String(p2.sel?.designId))).map((p2) => `Online design: ${url.origin}/api/shop/design/${p2.sel.designId}/front.jpg \xB7 back.jpg`),
    `Artwork: ${customer.artwork === "link" ? customer.artworkLink : customer.artwork === "design" ? "needs design help" : customer.artwork === "upload" ? "uploaded with order" : "will send after ordering"}`,
    ...files.map((f2) => `Artwork ${f2.side}: ${f2.name} \xB7 ${url.origin}/api/studio/admin/media/${f2.id}`),
    ...files.length && customer.artworkNotes ? [`Artwork notes: ${customer.artworkNotes}`] : []
  ].join("\n");
  const message2 = customer.notes || "New order placed on the website.";
  const threadId = crypto.randomUUID(), now = Date.now();
  const giftStatements=promotionStatements(db,account,orderNo,promotion,now);

  try {
    await db.batch([
      ...giftStatements.before,
      db.prepare("INSERT INTO chat_threads (id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key) VALUES (?,?,?,?,?,?,'open',?,?,?)").bind(threadId, v2.id, customer.name, customer.email, `Order ${orderNo} \xB7 ${money(total)}`, summary.slice(0, 12e3), now, now, "order:" + clientId),
      db.prepare("INSERT INTO chat_messages (thread_id,sender,body,created_at,client_id) VALUES (?,'visitor',?,?,?)").bind(threadId, message2.slice(0, 2e3), now, clientId),
      db.prepare("INSERT INTO shop_orders (order_no,thread_id,email,name,country,items,subtotal,shipping,total,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)").bind(orderNo, threadId, customer.email, customer.name, customer.country, JSON.stringify(priced.map((p2, i) => ({ id: p2.id, sel: p2.sel, total: p2.q.total, ...p2.quoteRef ? { [items[i].productQuoteToken ? "productQuoteRef" : "pvcQuoteRef"]: p2.quoteRef } : {}, ...i === 0 && files.length ? { checkoutArtwork: files, checkoutArtworkNotes: customer.artworkNotes } : {} }))), subtotal, ship, total, "awaiting_proof", now, now),
      db.prepare("INSERT INTO checkout_requests (request_hash,order_no,request_digest,mode,provider) VALUES (?,?,?,?,?)").bind(requestHash, orderNo, requestDigest, mode, provider),
      ...giftStatements.after,
      ...account ? [
        db.prepare("INSERT INTO customer_request_links(thread_id,customer_id,linked_at) VALUES(?,?,?)").bind(threadId, account.id, now),
        db.prepare("INSERT INTO customer_order_links(order_no,customer_id,linked_at) VALUES(?,?,?)").bind(orderNo, account.id, now)
      ] : []
    ]);
  } catch (e) {
    const duplicate2 = await db.prepare("SELECT order_no FROM checkout_requests WHERE request_hash=?").bind(requestHash).first();
    if (duplicate2) return json2({ error: `Order ${duplicate2.order_no} is already being processed. Please wait and retry.` }, 409, cookieHeaders);
    if(promotion.discount)throw new HttpError(409,"Your first-order offer changed. Reload checkout and review the total.");
    throw e;
  }
  const alert = notifyOwner(env, { kind: "inquiry", name: customer.name, email: customer.email, subject: `New order ${orderNo} \xB7 ${money(total)}`, message: message2, context: summary }).catch(() => void 0);
  if (ctx) ctx.waitUntil(alert);
  else await alert;
  let payUrl, paypalOrderId;
  if (mode === "pay" && total > 0) {
    const lines = paymentLines(priced,promotion,ship,customer.speed);
    try {
      if (provider === "paypal") env = await checkoutEnv(env);
      if (provider === "paypal" && paypalConfigured(env, url.origin)) {
        const pp = await paypalCreate(env, url.origin, orderNo, total);
        if (pp) {
          paypalOrderId = pp.id;
          payUrl = pp.url;
          await db.batch([
            db.prepare("UPDATE shop_orders SET status='awaiting_payment', stripe_session=? WHERE order_no=?").bind("pp:" + pp.id, orderNo),
            db.prepare("UPDATE checkout_requests SET payment_url=? WHERE request_hash=?").bind(pp.url, requestHash)
          ]);
        }
      } else if (provider === "stripe" && env.STRIPE_SECRET_KEY) {
        const s = await stripeSession(env, url.origin, orderNo, customer.email, lines);
        if (s?.url) {
          payUrl = s.url;
          await db.batch([
            db.prepare("UPDATE shop_orders SET status='awaiting_payment', stripe_session=? WHERE order_no=?").bind(s.id || "", orderNo),
            db.prepare("UPDATE checkout_requests SET payment_url=? WHERE request_hash=?").bind(s.url, requestHash)
          ]);
        }
      }
    } catch {
      console.error("Payment setup failed");
      payUrl = void 0;
    }
    if (!payUrl) return json2({ error: `Order ${orderNo} is saved, but payment could not be started. Please contact the studio before placing another order.` }, 502, cookieHeaders);
  }
  return json2({ order: orderNo, total, payUrl, paypalOrderId }, 201, cookieHeaders);
}
__name(createOrder, "createOrder");
async function stripeWebhook(request, env, ctx) {
  if (!env.STRIPE_WEBHOOK_SECRET) throw new HttpError(404, "Not found.");
  const payload = await request.text();
  const sig2 = request.headers.get("stripe-signature") || "";
  const t = sig2.match(/t=(\d+)/)?.[1], v1s = [...sig2.matchAll(/v1=([a-f0-9]+)/g)].map((m) => m[1]);
  if (!t || !v1s.length || Math.abs(Date.now() / 1e3 - Number(t)) > 300) throw new HttpError(400, "Bad signature.");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.STRIPE_WEBHOOK_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const expected = hex4(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${payload}`)));
  if (!v1s.includes(expected)) throw new HttpError(400, "Bad signature.");
  const event = JSON.parse(payload);
  if (event.type === "checkout.session.completed") {
    const s = event.data.object, orderNo = s.metadata?.order || s.client_reference_id;
    const o = await env.DB.prepare("SELECT thread_id,name,email,total FROM shop_orders WHERE order_no=?").bind(orderNo).first();
    if (o) await markPaid(env, ctx, orderNo, (s.amount_total || 0) / 100, "Stripe");
  }
  return json2({ received: true });
}
__name(stripeWebhook, "stripeWebhook");
var ppBase = /* @__PURE__ */ __name((env) => env.PAYPAL_ENV === "sandbox" ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com", "ppBase");
async function ppToken(env) {
  const r = await fetch(ppBase(env) + "/v1/oauth2/token", {
    method: "POST",
    body: "grant_type=client_credentials",
    signal: AbortSignal.timeout(1e4),
    headers: { Authorization: "Basic " + btoa(`${env.PAYPAL_CLIENT_ID}:${env.PAYPAL_CLIENT_SECRET}`), "Content-Type": "application/x-www-form-urlencoded" }
  });
  if (!r.ok) {
    console.error("PayPal auth failed", r.status);
    return null;
  }
  return (await r.json()).access_token;
}
__name(ppToken, "ppToken");
async function inspectPayPalOrder(env, orderNo) {
  const order = await env.DB.prepare("SELECT stripe_session,paid_at FROM shop_orders WHERE order_no=?").bind(orderNo).first();
  if (!order) return json2({ error: "Website order not found." }, 404);
  if (!order.stripe_session?.startsWith("pp:")) return json2({ status: "No linked PayPal order", recorded: !!order.paid_at });
  const configured2 = await checkoutEnv(env), token = await ppToken(configured2);
  if (!token) return json2({ error: "PayPal authentication failed." }, 502);
  const id = order.stripe_session.slice(3);
  const response = await fetch(ppBase(configured2) + "/v2/checkout/orders/" + encodeURIComponent(id), { headers: { Authorization: "Bearer " + token }, signal: AbortSignal.timeout(1e4) });
  await logPayment(env.DB, orderNo, "Admin status lookup", response);
  if (!response.ok) return json2({ error: "PayPal status lookup returned HTTP " + response.status + "." }, 502);
  const data = await response.json();
  return json2({ status: data.status, recorded: !!order.paid_at, captures: data.purchase_units?.flatMap((unit) => unit.payments?.captures?.map((c2) => c2.status) || []) || [] });
}
__name(inspectPayPalOrder, "inspectPayPalOrder");
async function paypalCreate(env, origin, orderNo, total) {
  const t = await ppToken(env);
  if (!t) {
    await logPayment(env.DB, orderNo, "Merchant authentication failed");
    return null;
  }
  const r = await fetch(ppBase(env) + "/v2/checkout/orders", {
    method: "POST",
    signal: AbortSignal.timeout(1e4),
    headers: { Authorization: "Bearer " + t, "Content-Type": "application/json", "PayPal-Request-Id": "lq-" + orderNo },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [{ reference_id: orderNo, custom_id: orderNo, invoice_id: orderNo, description: `Lacquera order ${orderNo}`, amount: { currency_code: "USD", value: total.toFixed(2) } }],
      payment_source: { paypal: { experience_context: {
        brand_name: "Lacquera",
        user_action: "PAY_NOW",
        shipping_preference: "NO_SHIPPING",
        return_url: `${origin}/api/shop/paypal-return?order=${encodeURIComponent(orderNo)}`,
        cancel_url: `${origin}/order/thanks/?order=${encodeURIComponent(orderNo)}&paid=0`
      } } }
    })
  });
  await logPayment(env.DB, orderNo, "Create order", r);
  if (!r.ok) {
    console.error("PayPal order failed", r.status);
    return null;
  }
  const d = await r.json();
  const href = d.links?.find((l2) => l2.rel === "payer-action" || l2.rel === "approve")?.href;
  if (!d.id || !href) return null;
  try {
    const link = new URL(href);
    if (link.protocol !== "https:" || link.hostname !== (env.PAYPAL_ENV === "sandbox" ? "www.sandbox.paypal.com" : "www.paypal.com")) return null;
  } catch {
    return null;
  }
  return { id: d.id, url: href };
}
__name(paypalCreate, "paypalCreate");
async function markPaid(env, ctx, orderNo, amount, via) {
  const o = await env.DB.prepare("SELECT thread_id,name,email,total,paid_at FROM shop_orders WHERE order_no=?").bind(orderNo).first();
  if (!o || o.paid_at) return;
  const now = Date.now();
  const results = await env.DB.batch([
    env.DB.prepare("UPDATE shop_orders SET status='paid', paid_at=?, paid_by=?, updated_at=? WHERE order_no=? AND paid_at IS NULL").bind(now, via, now, orderNo),
    env.DB.prepare("INSERT OR IGNORE INTO chat_messages (thread_id,sender,body,created_at,client_id) SELECT ?,'studio',?,?,? WHERE EXISTS (SELECT 1 FROM shop_orders WHERE order_no=? AND paid_at=? AND paid_by=?)").bind(o.thread_id, `Payment received for ${orderNo}: ${money(amount)} via ${via}. We\u2019ll send your proof shortly.`, now, "paid-" + orderNo, orderNo, now, via),
    env.DB.prepare("UPDATE chat_threads SET updated_at=? WHERE id=?").bind(now, o.thread_id)
  ]);
  if (!results[0].meta.changes) return;
  const a3 = notifyOwner(env, { kind: "message", name: o.name, email: o.email, subject: `PAID ${orderNo}`, message: `${via} payment received: ${money(amount)}` }).catch(() => void 0);
  if (ctx) ctx.waitUntil(a3);
  else await a3;
}
__name(markPaid, "markPaid");
async function reconcilePayPal(env, ctx, o, ppId, captureApproved, captureId) {
  if (o.stripe_session !== "pp:" + ppId) throw new Error("PayPal order binding mismatch");
  if (o.paid_at) {
    if (o.paid_by !== "PayPal") throw new Error("Order already paid by another method");
    return;
  }
  if (!env.PAYPAL_CLIENT_ID || !env.PAYPAL_CLIENT_SECRET || !["sandbox", "live"].includes(env.PAYPAL_ENV || "")) throw new Error("PayPal credentials not configured");
  const token = await ppToken(env);
  if (!token) throw new Error("PayPal authentication failed");
  const endpoint = `${ppBase(env)}/v2/checkout/orders/${encodeURIComponent(ppId)}`;
  const lookup = /* @__PURE__ */ __name(async () => {
    const r = await fetch(endpoint, { headers: { Authorization: "Bearer " + token }, signal: AbortSignal.timeout(1e4) });
    await logPayment(env.DB, o.order_no, "Look up order", r);
    if (!r.ok) throw new Error("PayPal order lookup failed");
    return await r.json();
  }, "lookup");
  const validOrder = /* @__PURE__ */ __name((d2) => {
    const unit = d2.purchase_units?.[0];
    return d2.id === ppId && d2.intent === "CAPTURE" && d2.purchase_units?.length === 1 && unit?.reference_id === o.order_no && unit.custom_id === o.order_no && unit.amount?.currency_code === "USD" && unit.amount.value === o.total.toFixed(2);
  }, "validOrder");
  let captureFundingError=null;
  let d = await lookup();
  if (!validOrder(d)) throw new Error("PayPal order details did not match");
  if (d.status === "APPROVED" && captureApproved) {
    try {
      const r = await fetch(endpoint + "/capture", {
        method: "POST",
        signal: AbortSignal.timeout(15e3),
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", "PayPal-Request-Id": "cap-" + o.order_no, Prefer: "return=representation" },
        body: "{}"
      });
      await logPayment(env.DB, o.order_no, "Capture payment", r);
      if(!r.ok)captureFundingError=fundingError(await r.clone().json().catch(()=>null));
      d = r.ok ? await r.json() : await lookup();
    } catch {
      await logPayment(env.DB, o.order_no, "Capture request interrupted");
      console.error("PayPal capture request failed; checking order");
      d = await lookup();
    }
    if (!d.purchase_units || !d.intent) d = await lookup();
  }
  if(captureFundingError && d.status!=="COMPLETED")throw captureFundingError;
  const captures = d.purchase_units?.[0]?.payments?.captures, cap = captures?.[0];
  if (!validOrder(d) || d.status !== "COMPLETED" || captures?.length !== 1 || !cap?.id || captureId && cap.id !== captureId || cap.status !== "COMPLETED" || cap.amount?.currency_code !== "USD" || cap.amount.value !== o.total.toFixed(2)) throw new Error("PayPal capture not verified");
  await markPaid(env, ctx, o.order_no, o.total, "PayPal");
  const saved = await env.DB.prepare("SELECT paid_at,paid_by FROM shop_orders WHERE order_no=?").bind(o.order_no).first();
  if (!saved?.paid_at || saved.paid_by !== "PayPal") throw new Error("PayPal payment could not be recorded");
}
__name(reconcilePayPal, "reconcilePayPal");
async function paypalReturn(request, env, ctx) {
  const u2 = new URL(request.url), orderNo = u2.searchParams.get("order") || "", ppId = u2.searchParams.get("token") || "";
  const back = /* @__PURE__ */ __name((paid) => Response.redirect(`${u2.origin}/order/thanks/?order=${encodeURIComponent(orderNo)}&paid=${paid}`, 302), "back");
  const o = await env.DB.prepare("SELECT order_no,total,stripe_session,paid_at,paid_by FROM shop_orders WHERE order_no=?").bind(orderNo).first();
  if (!o || o.stripe_session !== "pp:" + ppId) return back(0);
  await reconcilePayPal(env, ctx, o, ppId, true);
  return back(1);
}
__name(paypalReturn, "paypalReturn");
async function paypalWebhook(request, env, ctx) {
  if (!env.PAYPAL_WEBHOOK_ID || !env.PAYPAL_CLIENT_ID || !env.PAYPAL_CLIENT_SECRET || !["sandbox", "live"].includes(env.PAYPAL_ENV || "")) throw new HttpError(503, "PayPal webhook is not configured.");
  const headers2 = {};
  for (const [field, header2] of Object.entries({ auth_algo: "paypal-auth-algo", cert_url: "paypal-cert-url", transmission_id: "paypal-transmission-id", transmission_sig: "paypal-transmission-sig", transmission_time: "paypal-transmission-time" })) {
    const value = request.headers.get(header2);
    if (!value || value.length > 2048) throw new HttpError(400, "Invalid PayPal webhook headers.");
    headers2[field] = value;
  }
  if (Number(request.headers.get("content-length")) > 262144) throw new HttpError(413, "Webhook is too large.");
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "Invalid PayPal webhook.");
  const chunks = [];
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > 262144) {
      await reader.cancel();
      throw new HttpError(413, "Webhook is too large.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  let event;
  try {
    event = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new HttpError(400, "Invalid PayPal webhook.");
  }
  if (!event || typeof event.id !== "string" || !event.id || event.id.length > 128 || typeof event.event_type !== "string") throw new HttpError(400, "Invalid PayPal webhook.");
  const token = await ppToken(env);
  if (!token) throw new HttpError(503, "PayPal verification unavailable.");
  const verification = await fetch(ppBase(env) + "/v1/notifications/verify-webhook-signature", {
    method: "POST",
    signal: AbortSignal.timeout(1e4),
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ ...headers2, webhook_id: env.PAYPAL_WEBHOOK_ID, webhook_event: event })
  });
  if (!verification.ok) throw new HttpError(503, "PayPal verification unavailable.");
  if ((await verification.json()).verification_status !== "SUCCESS") throw new HttpError(400, "Invalid PayPal webhook signature.");
  const seen = await env.DB.prepare("SELECT event_id FROM paypal_webhook_events WHERE event_id=?").bind(event.id).first();
  if (seen) return json2({ received: true });
  if (event.event_type === "CHECKOUT.ORDER.APPROVED" || event.event_type === "PAYMENT.CAPTURE.COMPLETED") {
    const approved = event.event_type === "CHECKOUT.ORDER.APPROVED";
    const ppId = approved ? event.resource?.id : event.resource?.supplementary_data?.related_ids?.order_id;
    const captureId = approved ? void 0 : event.resource?.id;
    if (typeof ppId !== "string" || !/^[A-Za-z0-9-]{1,128}$/.test(ppId) || !approved && (typeof captureId !== "string" || !/^[A-Za-z0-9-]{1,128}$/.test(captureId))) throw new HttpError(400, "Invalid PayPal event resource.");
    const o = await env.DB.prepare("SELECT order_no,total,stripe_session,paid_at,paid_by FROM shop_orders WHERE stripe_session=?").bind("pp:" + ppId).first();
    if (!o) throw new HttpError(503, "PayPal order not yet available for reconciliation.");
    await reconcilePayPal(env, ctx, o, ppId, approved, captureId);
  }
  await env.DB.prepare("INSERT OR IGNORE INTO paypal_webhook_events (event_id,processed_at) VALUES (?,?)").bind(event.id, Date.now()).run();
  return json2({ received: true });
}
__name(paypalWebhook, "paypalWebhook");
var B64 = /^[A-Za-z0-9+/]+=*$/;
async function saveDesign(request, env) {
  const db = env.DB, url = new URL(request.url);
  if (request.headers.get("origin") !== url.origin) throw new HttpError(403, "Please use the Lacquera website.");
  if (!request.headers.get("content-type")?.includes("application/json")) throw new HttpError(415, "Please send JSON.");
  const text2 = await request.text();
  if (text2.length > 19e5) throw new HttpError(413, "This design is too large. Try a smaller logo image.");
  let b2;
  try {
    b2 = JSON.parse(text2);
  } catch {
    throw new HttpError(400, "Invalid request.");
  }
  await rate(db, "design:ip:" + await sha(request.headers.get("cf-connecting-ip") || "local"), 30, 36e5);
  const orient = b2?.orient === "portrait" ? "portrait" : "landscape";
  for (const k of ["front", "back"]) if (typeof b2?.[k] !== "string" || b2[k].length > 9e5 || !b2[k].startsWith("/9j/") || !B64.test(b2[k])) throw new HttpError(400, "The design image was not valid.");
  const id = hex4(crypto.getRandomValues(new Uint8Array(12)).buffer);
  await db.prepare("INSERT INTO shop_designs (id,orient,front,back,created_at) VALUES (?,?,?,?,?)").bind(id, orient, b2.front, b2.back, Date.now()).run();
  return json2({ id }, 201);
}
__name(saveDesign, "saveDesign");
async function designImage(env, id, side) {
  const r = await env.DB.prepare(`SELECT ${side === "back" ? "back" : "front"} AS img FROM shop_designs WHERE id=?`).bind(id).first();
  if (!r) throw new HttpError(404, "Not found.");
  const bin = atob(r.img), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600", "X-Robots-Tag": "noindex" } });
}
__name(designImage, "designImage");
async function handleShop(request, env, ctx) {
  try {
    if (!env.DB) throw new HttpError(503, "Ordering is temporarily unavailable. Please email lacqueras@gmail.com.");
    const path = new URL(request.url).pathname.replace(/\/$/, "");
    const dm = path.match(/^\/api\/shop\/design\/([a-f0-9]{24})\/(front|back)\.jpg$/);
    if (request.method === "GET" && dm) return await designImage(env, dm[1], dm[2]);
    if (request.method === "GET" && path === "/api/shop/payments") {
      const paymentEnv = await checkoutEnv(env);
      const paypal = paypalConfigured(paymentEnv, new URL(request.url).origin);
      const stripe = !!env.STRIPE_SECRET_KEY;
      return json2({ stripe, paypal, paypalClientId: paypal ? paymentEnv.PAYPAL_CLIENT_ID : void 0, paypalSandbox: !paypal && !stripe });
    }
    if (request.method === "GET" && path === "/api/shop/paypal-return") {
      try {
        return await paypalReturn(request, await checkoutEnv(env), ctx);
      } catch (error) {
        console.error("PayPal return failed");
        const u2 = new URL(request.url);
        return Response.redirect(`${u2.origin}/order/thanks/?order=${encodeURIComponent(u2.searchParams.get("order") || "")}&paid=0${error instanceof PayPalFundingError ? "&reason=instrument_declined" : ""}`, 302);
      }
    }
    if (request.method !== "POST") throw new HttpError(405, "Method not allowed.");
    if (path === "/api/shop/design") return await saveDesign(request, env);
    if (path === "/api/shop/freight") {
      if (request.headers.get("origin") !== new URL(request.url).origin) throw new HttpError(403, "Invalid checkout origin.");
      await rate(env.DB, "freight:" + await sha(request.headers.get("cf-connecting-ip") || "local"), 90, 36e5);
      const b2 = await readJson(request);
      if (!Array.isArray(b2.items)) throw new HttpError(400, "Invalid cart.");
      await ensureSamplesEnabled(env.DB, b2.items);
      return json2({ quote: await cartFreight(b2.items, str(b2.country, 8)) });
    }
    if (path === "/api/shop/promotion") {
      if(request.headers.get('Origin')!==new URL(request.url).origin)throw new HttpError(403,'Please use the Lacquera website.');
      await rate(env.DB,'promotion:'+await sha(request.headers.get('cf-connecting-ip')||'local'),120,36e5);
      const input=await readJson(request);
      if(!Array.isArray(input.items)||!input.items.length||input.items.length>20)throw new HttpError(400,'Please check your cart.');
      if(input.items.some(it=>it?.productQuoteToken!==undefined)&&input.items.length!==1)throw new HttpError(400,'Product quotes must be checked out separately.');
      const priced=await priceCheckoutItems(input.items,env.DB),gross=priced.reduce((sum,p)=>sum+p.q.total,0);
      const fixedQuote=input.items.some(it=>it?.productQuoteToken||it?.pvcQuoteToken);
      const actor=!fixedQuote&&env.CUSTOMER_ACCOUNTS_ENABLED==='true'?await accountSession(request,env.DB):null;
      return json2(await promotionPreview(env.DB,actor,gross,input.email));
    }
    if (path === "/api/shop/order") return await createOrder(request, env, ctx);
    if (path === "/api/shop/paypal-capture") {
      if (request.headers.get("origin") !== new URL(request.url).origin) throw new HttpError(403, "Invalid checkout origin.");
      const data = await readJson(request), order = str(data.order, 64, true), id = str(data.paypalOrderId, 64, true);
      const local = await env.DB.prepare("SELECT order_no,total,stripe_session,paid_at,paid_by FROM shop_orders WHERE order_no=? AND stripe_session=?").bind(order, "pp:" + id).first();
      if (!local) throw new HttpError(404, "Payment order not found.");
      try{
        await reconcilePayPal(await checkoutEnv(env), ctx, local, id, true);
      }catch(error){
        if(error instanceof PayPalFundingError)return json2({paid:false,code:error.code,retryable:true,error:error.message,order},422);
        console.error("PayPal capture confirmation unavailable");
        return json2({paid:false,code:"PAYMENT_UNCONFIRMED",retryable:false,error:`Payment could not be confirmed. Check your PayPal activity and contact the studio with order ${order} before trying again.`,order},502);
      }
      return json2({ paid: true, order });
    }
    if (path === "/api/shop/stripe-webhook") return await stripeWebhook(request, env, ctx);
    if (path === "/api/shop/paypal-webhook") {
      try {
        return await paypalWebhook(request, await checkoutEnv(env), ctx);
      } catch (e) {
        if (e instanceof HttpError) throw e;
        console.error("PayPal webhook reconciliation failed");
        return json2({ error: "PayPal reconciliation unavailable; retry later." }, 503);
      }
    }
    throw new HttpError(404, "Not found.");
  } catch (e) {
    if (e instanceof HttpError) return json2({ error: e.message }, e.status);
    console.error("Shop error", e instanceof Error ? e.message : "unknown");
    return json2({ error: "We could not place the order. Please try again or email lacqueras@gmail.com." }, 500);
  }
}
__name(handleShop, "handleShop");
var REDIRECTS = {
  "/print/": "/shop/",
  "/print/postcards/": "/cards-and-postcards/postcards/",
  "/print/invitations/": "/cards-and-postcards/invitations/",
  "/print/thank-you-cards/": "/cards-and-postcards/thank-you-cards/",
  "/print/stickers/": "/stickers-and-labels/",
  "/print/brochures/": "/flyers-and-brochures/brochures/",
  "/print/flyers/": "/flyers-and-brochures/flyers/",
  "/pricing/": "/prices/",
  "/flyers-and-brochures/classic-standard": "/flyers-and-brochures/brochures/",
  "/flyers-and-brochures/classic-super": "/flyers-and-brochures/brochures/",
  "/flyers-and-brochures/classic-luxe": "/flyers-and-brochures/brochures/",
  "/flyers-and-brochures/quality": "/flyers-and-brochures/brochures/",
  "/flyers-and-brochures/special": "/flyers-and-brochures/brochures/",
  "/flyers-and-brochures/super": "/flyers-and-brochures/fine-paper-flyers/",
  "/stickers/classic": "/stickers-and-labels/paper/"
};

// server/payment-settings.ts
var encode2 = /* @__PURE__ */ __name((bytes) => btoa(String.fromCharCode(...bytes)), "encode");
var decode2 = /* @__PURE__ */ __name((value) => Uint8Array.from(atob(value), (c2) => c2.charCodeAt(0)), "decode");
async function settingsKey(env) {
  const bytes = decode2(env.PAYMENT_SETTINGS_KEY || "");
  if (bytes.length !== 32) throw new Error("Payment encryption key unavailable");
  return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}
__name(settingsKey, "settingsKey");
async function binding(env) {
  const row = await env.DB.prepare("SELECT value FROM studio_settings WHERE key='paypal_live_binding'").first();
  return row ? JSON.parse(row.value) : null;
}
__name(binding, "binding");
async function paymentSettings(request, env, input2) {
  const saved = await binding(env);
  if (request.method === "GET") {
    return Response.json({
      connected: !!saved || !!(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET),
      mode: saved ? "live" : env.PAYPAL_ENV || "live",
      clientId: saved?.clientId || env.PAYPAL_CLIENT_ID || ""
    });
  }
  const clientId = String(input2?.clientId || "").trim();
  const secret = String(input2?.secret || "").trim();
  const fail = /* @__PURE__ */ __name((error, status) => Response.json({ error }, { status }), "fail");
  if (![clientId, secret].every((v2) => /^[A-Za-z0-9._-]{8,512}$/.test(v2))) return fail("Enter the live PayPal app credentials.", 400);
  let encryptionKey;
  try {
    encryptionKey = await settingsKey(env);
  } catch {
    return fail("Set the PAYMENT_SETTINGS_KEY Worker secret before binding PayPal.", 503);
  }
  const token = await ppToken({ ...env, PAYPAL_ENV: "live", PAYPAL_CLIENT_ID: clientId, PAYPAL_CLIENT_SECRET: secret });
  if (!token) return fail("PayPal could not verify these live credentials.", 422);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, encryptionKey, new TextEncoder().encode(secret));
  const value = JSON.stringify({ clientId, iv: encode2(iv), ciphertext: encode2(new Uint8Array(encrypted)) });
  await env.DB.prepare("INSERT INTO studio_settings(key,value) VALUES('paypal_live_binding',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(value).run();
  return Response.json({ connected: true, mode: "live", clientId });
}
__name(paymentSettings, "paymentSettings");
async function checkoutEnv(env) {
  const saved = await binding(env);
  if (!saved) return env;
  const secret = await crypto.subtle.decrypt({ name: "AES-GCM", iv: decode2(saved.iv) }, await settingsKey(env), decode2(saved.ciphertext));
  return { ...env, PAYPAL_ENABLED: "true", PAYPAL_RETURN_ORIGIN: "https://lacqueras.com", PAYPAL_ENV: "live", PAYPAL_CLIENT_ID: saved.clientId, PAYPAL_CLIENT_SECRET: new TextDecoder().decode(secret) };
}
__name(checkoutEnv, "checkoutEnv");
async function sandboxTest(request, input2) {
  const fail = /* @__PURE__ */ __name((error, status = 400) => Response.json({ error }, { status }), "fail");
  const clientId = String(input2.clientId || "").trim(), secret = String(input2.secret || "").trim();
  if (![clientId, secret].every((v2) => /^[A-Za-z0-9._-]{8,512}$/.test(v2))) return fail("Enter your sandbox app credentials.");
  const token = await ppToken({ PAYPAL_ENV: "sandbox", PAYPAL_CLIENT_ID: clientId, PAYPAL_CLIENT_SECRET: secret });
  if (!token) return fail("Check the sandbox Client ID and Secret.", 422);
  const base = "https://api-m.sandbox.paypal.com/v2/checkout/orders";
  const headers2 = { Authorization: "Bearer " + token, "Content-Type": "application/json" };
  if (input2.action === "create") {
    const returnUrl = new URL("/studio/#payments", request.url).href;
    const res = await fetch(base, { method: "POST", headers: headers2, signal: AbortSignal.timeout(15e3), body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [{ custom_id: "lacquera-studio-test", amount: { currency_code: "USD", value: "1.00" } }],
      payment_source: { paypal: { experience_context: { shipping_preference: "NO_SHIPPING", user_action: "PAY_NOW", return_url: returnUrl, cancel_url: returnUrl } } }
    }) });
    if (!res.ok) return fail("PayPal could not create the sandbox order.", 502);
    const order2 = await res.json();
    const approval = order2.links?.find((link) => ["payer-action", "approve"].includes(link.rel))?.href;
    if (!approval || new URL(approval).origin !== "https://www.sandbox.paypal.com") return fail("Sandbox approval link unavailable.", 502);
    return Response.json({ orderId: order2.id, approval });
  }
  const id = String(input2.orderId || "");
  if (input2.action !== "capture" || !/^[A-Z0-9]{8,32}$/.test(id)) return fail("Invalid sandbox order.");
  const url = base + "/" + id;
  const lookup = await fetch(url, { headers: headers2, signal: AbortSignal.timeout(1e4) });
  if (!lookup.ok) return fail("Sandbox order unavailable.", 422);
  let order = await lookup.json();
  const unit = order.purchase_units?.[0];
  if (order.purchase_units?.length !== 1 || unit?.custom_id !== "lacquera-studio-test" || unit.amount?.currency_code !== "USD" || unit.amount.value !== "1.00") return fail("This order is not a Studio sandbox test.");
  if (order.status === "APPROVED") {
    const capture2 = await fetch(url + "/capture", { method: "POST", headers: { ...headers2, "PayPal-Request-Id": "studio-test-" + id, Prefer: "return=representation" }, body: "{}", signal: AbortSignal.timeout(15e3) });
    if (!capture2.ok) return fail("Capture could not be confirmed. Check the order again.", 502);
    order = await capture2.json();
  }
  const capture = order.purchase_units?.[0]?.payments?.captures?.[0];
  if (order.status !== "COMPLETED" || capture?.status !== "COMPLETED" || capture.amount.currency_code !== "USD" || capture.amount.value !== "1.00") return fail("Approve the payment with your sandbox buyer account first.", 409);
  return Response.json({ captureId: capture.id });
}
__name(sandboxTest, "sandboxTest");

// server/attachment-format.ts
var xlsxMime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
var decoder2 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: false });
function crc32(bytes) {
  let crc = 4294967295;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = crc >>> 1 ^ (crc & 1 ? 3988292384 : 0);
  }
  return (crc ^ 4294967295) >>> 0;
}
__name(crc32, "crc32");
async function validWorkbook(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 22 || view.getUint32(0, true) !== 67324752) return false;
  let end = bytes.length - 22;
  while (end >= Math.max(0, bytes.length - 65557) && view.getUint32(end, true) !== 101010256) end--;
  if (end < 0 || view.getUint32(end, true) !== 101010256 || end + 22 + view.getUint16(end + 20, true) !== bytes.length) return false;
  const count = view.getUint16(end + 10, true), start = view.getUint32(end + 16, true);
  if (!count || count > 2048 || view.getUint16(end + 4, true) || view.getUint16(end + 6, true) || view.getUint16(end + 8, true) !== count || start + view.getUint32(end + 12, true) !== end) return false;
  const entries = /* @__PURE__ */ new Map();
  let offset = start, expanded = 0;
  for (let i = 0; i < count; i++) {
    if (offset + 46 > end || view.getUint32(offset, true) !== 33639248) return false;
    const flags = view.getUint16(offset + 8, true), method = view.getUint16(offset + 10, true);
    const packed = view.getUint32(offset + 20, true), size = view.getUint32(offset + 24, true);
    const nameSize = view.getUint16(offset + 28, true), extra = view.getUint16(offset + 30, true), comment = view.getUint16(offset + 32, true);
    const local = view.getUint32(offset + 42, true);
    if (offset + 46 + nameSize + extra + comment > end || flags & 1 || ![0, 8].includes(method) || view.getUint16(offset + 34, true) || local + 30 > start) return false;
    const name = decoder2.decode(bytes.subarray(offset + 46, offset + 46 + nameSize));
    if (!name || entries.has(name) || /(^\/|\\|(?:^|\/)\.\.(?:\/|$)|[\x00-\x1f])/i.test(name) || /vba|macro|activex|embeddings|(?:^|\/)[^/]+\.(?:exe|dll|com|bat|cmd|ps1|xlsm|xlam|xlsb)$/i.test(name)) return false;
    if (view.getUint32(local, true) !== 67324752 || view.getUint16(local + 6, true) !== flags || view.getUint16(local + 8, true) !== method || view.getUint16(local + 26, true) !== nameSize) return false;
    if (!(flags & 8) && (view.getUint32(local + 18, true) !== packed || view.getUint32(local + 22, true) !== size || view.getUint32(local + 14, true) !== view.getUint32(offset + 16, true))) return false;
    const dataStart = local + 30 + nameSize + view.getUint16(local + 28, true);
    if (dataStart + packed > start || decoder2.decode(bytes.subarray(local + 30, local + 30 + nameSize)) !== name) return false;
    expanded += size;
    if (expanded > 64 * 1024 * 1024 || size > 16 * 1024 * 1024) return false;
    entries.set(name, { data: bytes.subarray(dataStart, dataStart + packed), size, crc: view.getUint32(offset + 16, true), method });
    offset += 46 + nameSize + extra + comment;
  }
  if (offset !== end) return false;
  const required = ["[Content_Types].xml", "_rels/.rels", "xl/workbook.xml", "xl/_rels/workbook.xml.rels"];
  const sheets = [...entries.keys()].filter((name) => /^xl\/worksheets\/[^/]+\.xml$/.test(name));
  if (!sheets.length || required.some((name) => !entries.has(name))) return false;
  const xml2 = /* @__PURE__ */ new Map();
  for (const name of [...required, ...sheets]) {
    const entry = entries.get(name);
    if (entry.size > 4 * 1024 * 1024) return false;
    let data = entry.data;
    if (entry.method === 8) {
      const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
      const chunks = [];
      let size = 0;
      for (; ; ) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > entry.size) {
          await reader.cancel();
          return false;
        }
        chunks.push(value);
      }
      data = new Uint8Array(size);
      let position = 0;
      for (const chunk of chunks) {
        data.set(chunk, position);
        position += chunk.length;
      }
    }
    if (data.length !== entry.size || crc32(data) !== entry.crc) return false;
    const text2 = decoder2.decode(data);
    if (/<!DOCTYPE|<!ENTITY|macroEnabled|vbaProject|activeX/i.test(text2)) return false;
    xml2.set(name, text2);
  }
  const types2 = xml2.get("[Content_Types].xml");
  const root = /* @__PURE__ */ __name((text2, tag2) => new RegExp("^\\s*(?:<\\?xml[^?]*\\?>\\s*)?<" + tag2 + "(?:\\s|>)").test(text2), "root");
  const tags = /* @__PURE__ */ __name((text2, tag2) => [...text2.matchAll(new RegExp("<" + tag2 + "\\s+([^>]+)>", "g"))].map((match2) => Object.fromEntries([...match2[1].matchAll(/([\w:]+)\s*=\s*(["'])(.*?)\2/g)].map((attribute) => [attribute[1], attribute[3]]))), "tags");
  const overrides = tags(types2, "Override");
  const relationships = tags(xml2.get("xl/_rels/workbook.xml.rels"), "Relationship");
  const workbookSheets = tags(xml2.get("xl/workbook.xml"), "sheet");
  if (!overrides.some((part) => part.PartName === "/xl/workbook.xml" && part.ContentType === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml") || !tags(xml2.get("_rels/.rels"), "Relationship").some((part) => part.Target === "xl/workbook.xml" && part.Type?.endsWith("/officeDocument")) || !workbookSheets.length || !workbookSheets.every((sheet) => relationships.some((part) => part.Id === sheet["r:id"] && part.Type?.endsWith("/worksheet") && !part.TargetMode && sheets.includes("xl/" + part.Target?.replace(/^\/xl\//, "")))) || !sheets.every((name) => overrides.some((part) => part.PartName === "/" + name && part.ContentType === "application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"))) return false;
  return root(types2, "Types") && types2.includes("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml") && root(xml2.get("_rels/.rels"), "Relationships") && xml2.get("_rels/.rels").includes("xl/workbook.xml") && root(xml2.get("xl/workbook.xml"), "workbook") && /<sheets[\s>]/.test(xml2.get("xl/workbook.xml")) && root(xml2.get("xl/_rels/workbook.xml.rels"), "Relationships") && sheets.every((name) => root(xml2.get(name), "worksheet"));
}
__name(validWorkbook, "validWorkbook");
async function attachmentMime(name, bytes, allowPdf = true) {
  if (/\.png$/i.test(name) && bytes.slice(0, 8).every((byte, i) => byte === [137, 80, 78, 71, 13, 10, 26, 10][i]) && bytes.length >= 8) return "image/png";
  if (/\.jpe?g$/i.test(name) && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
  if (allowPdf && /\.pdf$/i.test(name) && bytes.length >= 5 && bytes.slice(0, 5).every((byte, i) => byte === [37, 80, 68, 70, 45][i])) return "application/pdf";
  if (!/\.xlsx$/i.test(name)) return null;
  try {
    return await validWorkbook(bytes) ? xlsxMime : null;
  } catch (error) {
    if (error instanceof RangeError || error instanceof TypeError || error instanceof DOMException) return null;
    throw error;
  }
}
__name(attachmentMime, "attachmentMime");

// server/artwork.ts
var chunkSize = 256 * 1024;
var checkoutLimit = 4 * 1024 * 1024;
var tokenContext = new TextEncoder().encode("lacquera-checkout-artwork-v1");
var encode3 = /* @__PURE__ */ __name((bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), "encode");
var decode3 = /* @__PURE__ */ __name((value) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (c2) => c2.charCodeAt(0)), "decode");
async function uploadCheckoutArtwork(request, db, env) {
  let key;
  try {
    key = await settingsKey(env);
  } catch {
    console.error("Checkout artwork encryption key unavailable");
    return Response.json({ error: "Artwork upload is temporarily unavailable." }, { status: 503 });
  }
  const name = (new URL(request.url).searchParams.get("name") || "").replace(/[\x00-\x1f\x7f/\\]/g, "_").slice(0, 160);
  if (!/\.(pdf|png|jpe?g)$/i.test(name)) return Response.json({ error: "Choose a PDF, PNG or JPEG file." }, { status: 400 });
  const length = Number(request.headers.get("content-length"));
  if (length > checkoutLimit) return Response.json({ error: "Each file must be 4 MB or smaller." }, { status: 413 });
  const reader = request.body?.getReader();
  if (!reader) return Response.json({ error: "Select a file." }, { status: 400 });
  const chunks = [];
  let size = 0;
  for (; ; ) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > checkoutLimit) {
      await reader.cancel();
      return Response.json({ error: "Each file must be 4 MB or smaller." }, { status: 413 });
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  const hex6 = [...bytes.slice(0, 8)].map((b2) => b2.toString(16).padStart(2, "0")).join("");
  const valid = /\.pdf$/i.test(name) ? hex6.startsWith("255044462d") : /\.png$/i.test(name) ? hex6 === "89504e470d0a1a0a" : hex6.startsWith("ffd8ff");
  if (!valid) return Response.json({ error: "The file does not match its format." }, { status: 400 });
  const saved = await uploadArtwork(new Request(request.url, { method: "POST", body: bytes }), db);
  if (!saved.ok) return saved;
  const { id } = await saved.json();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const payload = new TextEncoder().encode(JSON.stringify({ id, expires: Date.now() + 48 * 60 * 60 * 1e3 }));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: tokenContext }, key, payload));
  const token = new Uint8Array(iv.length + cipher.length);
  token.set(iv);
  token.set(cipher, iv.length);
  return Response.json({ token: encode3(token), name }, { status: 201, headers: { "Cache-Control": "no-store, private" } });
}
__name(uploadCheckoutArtwork, "uploadCheckoutArtwork");
async function checkoutArtwork(token, db, env) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{1,512}$/.test(token)) return null;
  const key = await settingsKey(env);
  let data;
  try {
    const bytes = decode3(token);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12), additionalData: tokenContext }, key, bytes.slice(12));
    data = JSON.parse(new TextDecoder().decode(plain));
  } catch {
    return null;
  }
  if (!data || typeof data.id !== "string" || !/^[a-f0-9-]{36}$/.test(data.id) || !Number.isSafeInteger(data.expires) || data.expires < Date.now()) return null;
  return await db.prepare("SELECT id,name FROM artwork_files WHERE id=?").bind(data.id).first();
}
__name(checkoutArtwork, "checkoutArtwork");
async function schema(db) {
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS artwork_files(id TEXT PRIMARY KEY,name TEXT NOT NULL,mime TEXT NOT NULL,size INTEGER NOT NULL,created INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS artwork_parts(file_id TEXT NOT NULL,part INTEGER NOT NULL,bytes BLOB NOT NULL,PRIMARY KEY(file_id,part))")
  ]);
}
__name(schema, "schema");
async function uploadArtwork(request, db, mime = "application/octet-stream") {
  const fail = /* @__PURE__ */ __name((error, status) => Response.json({ error }, { status }), "fail");
  const reader = request.body?.getReader();
  if (!reader) return fail("Select a file.", 400);
  const name = (new URL(request.url).searchParams.get("name") || "Artwork").replace(/[\x00-\x1f\x7f/\\]/g, "_").slice(0, 160);
  const id = crypto.randomUUID();
  await schema(db);
  let buffer = new Uint8Array(chunkSize), used = 0, size = 0, part = 0;
  const pending = [];
  async function queue(bytes) {
    pending.push(db.prepare("INSERT INTO artwork_parts VALUES(?,?,?)").bind(id, part++, bytes.slice().buffer));
    if (pending.length >= 8) await db.batch(pending.splice(0));
  }
  __name(queue, "queue");
  try {
    for (; ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      for (let i = 0; i < value.length; ) {
        const n = Math.min(chunkSize - used, value.length - i);
        buffer.set(value.subarray(i, i + n), used);
        used += n;
        i += n;
        if (used === chunkSize) {
          await queue(buffer);
          used = 0;
        }
      }
    }
    if (!size) return fail("The selected file is empty.", 400);
    if (used) await queue(buffer.subarray(0, used));
    pending.push(db.prepare("INSERT INTO artwork_files VALUES(?,?,?,?,?)").bind(id, name, mime, size, Date.now()));
    await db.batch(pending);
  } catch (error) {
    await db.prepare("DELETE FROM artwork_parts WHERE file_id=?").bind(id).run();
    throw error;
  }
  return Response.json({ id }, { status: 201 });
}
__name(uploadArtwork, "uploadArtwork");
var transferSize = 4 * 1024 * 1024;
async function artworkTransfer(request, db, ticket) {
  const url = new URL(request.url);
  if (!ticket) {
    const size = Number(url.searchParams.get("size")), name = (url.searchParams.get("name") || "Artwork").replace(/[\x00-\x1f/\\]/g, "_").slice(0, 160);
    if (!Number.isSafeInteger(size) || size <= 0) return Response.json({ error: "Invalid file length." }, { status: 400 });
    await schema(db);
    await db.prepare("CREATE TABLE IF NOT EXISTS artwork_transfers(ticket TEXT PRIMARY KEY,id TEXT UNIQUE,name TEXT,size INTEGER,next INTEGER)").run();
    ticket = crypto.randomUUID();
    await db.prepare("INSERT INTO artwork_transfers VALUES(?,?,?,?,0)").bind(ticket, crypto.randomUUID(), name, size).run();
    return Response.json({ ticket, transferSize });
  }
  const t = await db.prepare("SELECT id,name,size,next FROM artwork_transfers WHERE ticket=?").bind(ticket).first();
  if (!t) return Response.json({ error: "Upload session unavailable." }, { status: 404 });
  const start = Number(url.searchParams.get("offset"));
  if (!Number.isSafeInteger(start) || start < 0 || start >= t.size || start % transferSize !== 0 || start > t.next) return Response.json({ error: "Invalid upload position." }, { status: 409 });
  if (start < t.next) return Response.json({ next: t.next, id: t.next === t.size ? t.id : void 0 });
  const expected = Math.min(transferSize, t.size - start);
  if (Number(request.headers.get("content-length")) !== expected) return Response.json({ error: "Incomplete upload segment." }, { status: 400 });
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length !== expected) return Response.json({ error: "Incomplete upload segment." }, { status: 400 });
  const writes = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    writes.push(db.prepare("INSERT OR IGNORE INTO artwork_parts(file_id,part,bytes) VALUES(?,?,?)").bind(t.id, (start + i) / chunkSize, bytes.slice(i, i + chunkSize).buffer));
  }
  const next = start + bytes.length;
  writes.push(db.prepare("UPDATE artwork_transfers SET next=? WHERE ticket=? AND next=?").bind(next, ticket, start));
  if (next === t.size) writes.push(db.prepare("INSERT OR IGNORE INTO artwork_files VALUES(?,?,?,?,?)").bind(t.id, t.name, "application/octet-stream", t.size, Date.now()));
  await db.batch(writes);
  return Response.json({ next, id: next === t.size ? t.id : void 0 });
}
__name(artworkTransfer, "artworkTransfer");
async function mediaLibrary(db, id, preview) {
  await schema(db);
  if (!id) return Response.json({ files: (await db.prepare("SELECT id,name,size,created FROM artwork_files ORDER BY created DESC").all()).results });
  const f2 = await db.prepare("SELECT name,size,mime FROM artwork_files WHERE id=?").bind(id).first();
  if (!f2) return new Response("File not found", { status: 404 });
  const parts = await db.prepare("SELECT count(*) AS count,coalesce(sum(length(bytes)),0) AS size,min(part) AS first,max(part) AS last,coalesce(sum(CASE WHEN length(bytes)!=min(?,?-part*?) THEN 1 ELSE 0 END),0) AS invalid FROM artwork_parts WHERE file_id=?").bind(chunkSize, f2.size, chunkSize, id).first();
  const expected = Math.ceil(f2.size / chunkSize);
  if (!Number.isSafeInteger(f2.size) || f2.size <= 0 || !parts || parts.count !== expected || parts.size !== f2.size || parts.first !== 0 || parts.last !== expected - 1 || parts.invalid !== 0) {
    console.error("Artwork data is incomplete", id);
    return new Response("The stored file is incomplete. Please contact the studio administrator.", { status: 500, headers: { "Cache-Control": "private,no-store", "X-Content-Type-Options": "nosniff" } });
  }
  let type = ["image/png", "image/jpeg", "application/pdf", xlsxMime].includes(f2.mime) ? f2.mime : "application/octet-stream";
  if (preview) {
    if (!/\.(?:pdf|png|jpe?g|gif|webp)$/i.test(f2.name)) return new Response("Download the original file instead.", { status: 415, headers: { "Cache-Control": "private,no-store", "X-Content-Type-Options": "nosniff" } });
    const head = await db.prepare("SELECT hex(substr(bytes,1,12)) AS sig FROM artwork_parts WHERE file_id=? AND part=0").bind(id).first("sig") || "";
    if (head.startsWith("89504E470D0A1A0A")) type = "image/png";
    else if (head.startsWith("FFD8FF")) type = "image/jpeg";
    else if (/^47494638(37|39)61/.test(head)) type = "image/gif";
    else if (/^52494646.{8}57454250/.test(head)) type = "image/webp";
    else if (head.startsWith("255044462D")) type = "application/pdf";
    else return new Response("Preview is available only for PDF, PNG, JPEG, GIF and WebP files. Download the original instead.", { status: 415, headers: { "Cache-Control": "private,no-store", "X-Content-Type-Options": "nosniff" } });
  }
  let part = 0;
  const stream = new ReadableStream({
    async pull(controller) {
      const row = await db.prepare("SELECT bytes FROM artwork_parts WHERE file_id=? AND part=?").bind(id, part).first();
      if (!row) throw Error("Artwork data is missing.");
      controller.enqueue(new Uint8Array(row.bytes));
      part++;
      if (part * chunkSize >= f2.size) controller.close();
    }
  });
  const filename = encodeURIComponent(f2.name).replace(/['()*]/g, (c2) => "%" + c2.charCodeAt(0).toString(16).toUpperCase());
  return new Response(stream, { headers: { "Content-Type": type, "Content-Security-Policy": "sandbox; default-src 'none'", "Content-Disposition": (preview ? "inline" : "attachment") + "; filename*=UTF-8''" + filename, "Cache-Control": "private,no-store", "X-Content-Type-Options": "nosniff" } });
}
__name(mediaLibrary, "mediaLibrary");

// server/inbox-email.ts
var mailbox = "info@lacqueras.com";
var visitor = "email-inbox";
var addressPattern = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
var imageLimit = 8 * 1024 * 1024;
function base64Size(value) {
  if (!value.length || value.length % 4 || value.length > Math.ceil(imageLimit / 3) * 4) return -1;
  const padding = value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0;
  if (/[^A-Za-z0-9+/]/.test(value.slice(0, value.length - padding))) return -1;
  return value.length / 4 * 3 - padding;
}
__name(base64Size, "base64Size");
async function digest(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (b2) => b2.toString(16).padStart(2, "0")).join("");
}
__name(digest, "digest");
async function save(db, id, address, subject, body3, key, incoming) {
  const now = Date.now();
  await db.batch([
    db.prepare("INSERT OR IGNORE INTO chat_visitors(id,token_hash,created_at) VALUES(?,?,?)").bind(visitor, visitor, now),
    db.prepare("INSERT OR IGNORE INTO chat_threads(id,visitor_id,name,email,subject,created_at,updated_at,request_key) VALUES(?,?,?,?,?,?,?,?)").bind(id, visitor, address, address, subject, now, now, id),
    db.prepare("INSERT OR IGNORE INTO chat_messages(thread_id,sender,body,created_at,client_id) VALUES(?,?,?,?,?)").bind(id, incoming ? "visitor" : "studio", body3, now, key),
    db.prepare("UPDATE chat_threads SET updated_at=?,status='open' WHERE id=? AND changes()>0").bind(now, id)
  ]);
}
__name(save, "save");
async function receiveEmail(message2, env) {
  if (message2.to.toLowerCase() !== mailbox || message2.rawSize > 12 * 1024 * 1024) {
    message2.setReject("Unsupported recipient or message size");
    return;
  }
  const mail = await PostalMime.parse(await new Response(message2.raw).arrayBuffer());
  const address = String(mail.from?.address || message2.from).toLowerCase();
  if (!addressPattern.test(address)) {
    message2.setReject("Invalid sender");
    return;
  }
  const subject = (mail.subject || "(No subject)").replace(/[\r\n]/g, " ").slice(0, 300);
  const content = mail.text || mail.html?.replace(/<[^>]*>/g, " ") || "";
  const body3 = (content.slice(0, 64e3) + (mail.attachments.length ? "\nAttachments: " + mail.attachments.map((a3) => a3.filename || "attachment").join(", ") : "")).trim() || "(Empty message)";
  const key = (mail.messageId || await digest(address + subject + body3)).slice(0, 500);
  const db = env.DB;
  let id = "mail-" + (await digest(address + "\n" + key)).slice(0, 32);
  const tag2 = subject.match(/\[LQ-([a-f0-9]{32})\]/i);
  if (tag2) {
    const t = await db.prepare("SELECT id FROM chat_threads WHERE id=? AND email=? AND visitor_id=?").bind("mail-" + tag2[1], address, visitor).first();
    if (t) id = t.id;
  } else if (mail.inReplyTo) {
    const t = await db.prepare("SELECT t.id FROM chat_threads t JOIN chat_messages m ON m.thread_id=t.id WHERE t.visitor_id=? AND t.email=? AND m.client_id=?").bind(visitor, address, mail.inReplyTo).first();
    if (t) id = t.id;
  }
  await save(db, id, address, subject, body3, key, true);
}
__name(receiveEmail, "receiveEmail");
async function sendInboxEmail(env, input2, thread2) {
  let stage = "validation", accepted = false;
  const requestId = typeof input2.clientId === "string" && /^[a-f0-9-]{36}$/.test(input2.clientId) ? input2.clientId : crypto.randomUUID();
  const failure = /* @__PURE__ */ __name((error, code, status, extra = {}) => {
    console.error("Inbox email failure", { code, stage, requestId, ...extra });
    return Response.json({ error, code, stage, requestId, accepted, ...extra }, { status });
  }, "failure");
  try {
    const key = String(input2.clientId || ""), body3 = String(input2.message || "").trim();
    const address = String(thread2?.email || input2.to || "").trim().toLowerCase();
    const subject = String(thread2?.subject || input2.subject || "").trim();
    if (!/^[a-f0-9-]{36}$/.test(key) || !addressPattern.test(address) || !subject || subject.length > 300 || /[\r\n]/.test(subject) || body3.length > 8e3) return Response.json({ error: "Check the recipient, subject and message." }, { status: 400 });
    const raw = input2.attachments === void 0 ? [] : input2.attachments;
    if (!Array.isArray(raw)) return Response.json({ error: "Invalid attachments." }, { status: 400 });
    const attachments2 = [];
    let size = 0;
    for (const item of raw) {
      if (!item || typeof item !== "object" || typeof item.filename !== "string" || typeof item.content !== "string" || !item.filename || item.filename.length > 160 || /[\x00-\x1f\x7f/\\]/.test(item.filename)) return Response.json({ error: "Invalid attachments." }, { status: 400 });
      const length = base64Size(item.content);
      if (length < 0) return Response.json({ error: "Invalid attachments." }, { status: 400 });
      size += length;
      if (!length || size > imageLimit) return Response.json({ error: "Files must total at most 8 MB." }, { status: 400 });
      const bytes = Uint8Array.from(atob(item.content), (character) => character.charCodeAt(0));
      const mime = await attachmentMime(item.filename, bytes) || "application/octet-stream";
      attachments2.push({ filename: item.filename, content: item.content, content_type: mime });
    }
    if (!body3 && !attachments2.length) return Response.json({ error: "Check the recipient, subject and message." }, { status: 400 });
    const id = thread2?.id || "mail-" + (await digest(key)).slice(0, 32), db = env.DB;
    const fingerprint = await digest(JSON.stringify({ address, subject, body: body3, attachments: attachments2 }));
    stage = "lookup";
    const prior = await db.prepare("SELECT client_id FROM chat_messages WHERE thread_id=? AND (client_id=? OR client_id LIKE ?)").bind(id, key, key + ":%").first();
    if (prior) return prior.client_id === key + ":" + fingerprint || prior.client_id === key && !attachments2.length ? Response.json({ id }) : Response.json({ error: "This send identifier was already used for a different email." }, { status: 409 });
    const tag2 = "[LQ-" + id.slice(5) + "]";
    if (!env.RESEND_API_KEY) return failure("Email sending is not configured. The email has not been sent.", "EMAIL_NOT_CONFIGURED", 503);
    const titled = (thread2 && !/^re:/i.test(subject) ? "Re: " : "") + subject;
    stage = "provider";
    const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json", "Idempotency-Key": "inbox-" + key }, body: JSON.stringify({ from: "Lacquera <" + mailbox + ">", reply_to: mailbox, to: [address], subject: titled.includes(tag2) ? titled : titled + " " + tag2, text: body3, ...(input2.branded === true ? {html:conversationEmail({subject:titled,body:body3,name:thread2?.name})} : !body3 ? { html: "<div></div>" } : {}), ...attachments2.length ? { attachments: attachments2 } : {} }) });
    if (!response.ok) {
      const known = /* @__PURE__ */ new Set(["validation_error", "missing_api_key", "restricted_api_key", "suspended_api_key", "invalid_permission", "invalid_attachment", "missing_required_field", "missing_required_parameter", "daily_quota_exceeded", "monthly_quota_exceeded", "rate_limit_exceeded", "concurrent_idempotent_requests", "invalid_idempotent_request", "application_error", "service_unavailable", "invalid_idempotency_key"]);
      let name = "unknown", reason = "";
      const reader = response.body?.getReader();
      if (reader) {
        const chunks = [];
        let size2 = 0;
        for (; ; ) {
          const { done, value } = await reader.read();
          if (done) break;
          size2 += value.length;
          if (size2 > 16384) {
            await reader.cancel();
            break;
          }
          chunks.push(value);
        }
        if (size2 <= 16384) {
          const bytes = new Uint8Array(size2);
          let offset = 0;
          for (const chunk of chunks) {
            bytes.set(chunk, offset);
            offset += chunk.length;
          }
          try {
            const detail = JSON.parse(new TextDecoder().decode(bytes));
            if (known.has(detail.name)) name = detail.name;
            if (typeof detail.message === "string") reason = detail.message;
          } catch {
            console.warn("Inbox email provider returned a non-JSON error.");
          }
        }
      }
      const providerFields = ["from", "to", "subject", "reply_to", "html", "text", "attachments", "attachments.filename", "attachments.content", "attachments.content_type"].filter((field) => ["`", '"', "'"].some((quote2) => reason.includes(quote2 + field + quote2)));
      if (!providerFields.length && /missing.*(?:html|text)|(?:html|text).*required/i.test(reason)) providerFields.push("html", "text");
      const diagnostic = { providerStatus: response.status, providerCode: name, providerFields };
      if (name === "daily_quota_exceeded" || name === "monthly_quota_exceeded") return failure("Email sending quota has been reached. Check the Resend plan or wait for the quota to reset.", "EMAIL_PROVIDER_QUOTA", 502, diagnostic);
      if (response.status === 429 || name === "rate_limit_exceeded") return failure("Email sending is rate limited. Wait a minute, then retry the unchanged reply.", "EMAIL_PROVIDER_RATE_LIMIT", 502, diagnostic);
      if (response.status === 401 || ["missing_api_key", "restricted_api_key", "suspended_api_key", "invalid_permission"].includes(name) || /api key/i.test(reason)) return failure("Email sending credentials were rejected. Ask the administrator to check the Resend API key and permissions.", "EMAIL_PROVIDER_AUTH", 502, diagnostic);
      if (response.status === 403 && /domain|testing emails/i.test(reason)) return failure("The sender domain or recipient is not permitted by Resend. Check domain verification and sending permissions.", "EMAIL_PROVIDER_DOMAIN", 502, diagnostic);
      if (name === "invalid_idempotent_request") return failure("Resend rejected a changed retry. Restore the original reply or reselect the files to start a new send.", "EMAIL_PROVIDER_RETRY_CONFLICT", 502, diagnostic);
      if (name === "concurrent_idempotent_requests") return failure("This email is still being processed. Wait a moment, then retry without changing it.", "EMAIL_PROVIDER_PENDING", 502, diagnostic);
      if (name === "invalid_attachment" || /attachment|file type|file extension/i.test(reason)) return failure("Resend rejected an attachment. Check the filename and file type; the sending service may block some formats.", "EMAIL_PROVIDER_ATTACHMENT", 502, diagnostic);
      if (providerFields.some((field) => field === "html" || field === "text")) return failure("Resend rejected the message body format. Contact the administrator with this diagnostic code.", "EMAIL_PROVIDER_BODY", 502, diagnostic);
      if (["validation_error", "missing_required_field", "missing_required_parameter"].includes(name)) return failure("Resend rejected the email fields. Check the recipient, subject and message.", "EMAIL_PROVIDER_VALIDATION", 502, diagnostic);
      return failure("Email was not accepted by the sending service.", "EMAIL_PROVIDER_REJECTED", 502, diagnostic);
    }
    accepted = true;
    stage = "record";
    const originals = [];
    for (const attachment of attachments2) {
      const bytes = Uint8Array.from(atob(attachment.content), (character) => character.charCodeAt(0));
      const uploaded = await uploadArtwork(new Request("https://studio.invalid/api/studio/admin/media?name=" + encodeURIComponent(attachment.filename), { method: "POST", body: bytes }), db, attachment.content_type);
      if (!uploaded.ok) return failure("Resend accepted this email, but its local record could not be saved. Do not send a new copy. Retry the unchanged reply to restore its record.", "EMAIL_RECORD_SAVE_FAILED", 502);
      const file = await uploaded.json();
      originals.push(attachment.filename + "\n/api/studio/admin/media/" + file.id);
    }
    const record = body3 + (attachments2.length ? "\n\nSent " + (attachments2.every((a3) => a3.content_type.startsWith("image/")) ? "images" : "files") + ": " + attachments2.map((a3) => a3.filename).join(", ") + "\n" + originals.join("\n") : "");
    await save(db, id, address, subject, record, key + ":" + fingerprint, false);
    return Response.json({ id });
  } catch {
    if (accepted) return failure("Resend accepted this email, but its local record could not be saved. Do not send a new copy. Retry the unchanged reply to restore its record.", "EMAIL_RECORD_SAVE_FAILED", 502);
    if (stage === "provider") return failure("The email service connection failed. Delivery is unconfirmed. Retry the unchanged reply, not a new copy.", "EMAIL_PROVIDER_CONNECTION", 502, { accepted: null });
    return failure("The email record could not be checked. Nothing was submitted to Resend. Retry, or contact the administrator with this error code.", "EMAIL_STORAGE_CHECK_FAILED", 503);
  }
}
__name(sendInboxEmail, "sendInboxEmail");
async function inboxStatus(env) {
  const evidence = await env.DB.prepare(`SELECT
   max(CASE WHEN m.sender='visitor' THEN m.created_at END) last_received,
   max(CASE WHEN m.sender='studio' THEN m.created_at END) last_sent
   FROM chat_messages m JOIN chat_threads t ON t.id=m.thread_id WHERE t.visitor_id='email-inbox'`).first();
  return Response.json({
    mailbox,
    inbound: "email-routing",
    outbound: "resend",
    outboundConfigured: !!env.RESEND_API_KEY,
    evidence,
    mailboxHistorySync: false
  }, { headers: { "Cache-Control": "no-store, private" } });
}
__name(inboxStatus, "inboxStatus");

// server/message-channel.ts
var channelSQL = /* @__PURE__ */ __name((alias = "t") => `CASE WHEN ${alias}.visitor_id='email-inbox' THEN 'email'
  WHEN EXISTS(SELECT 1 FROM chat_visitors v WHERE v.id=${alias}.visitor_id
    AND length(v.token_hash)=64 AND v.token_hash NOT GLOB '*[^a-f0-9]*') THEN 'chat' ELSE 'unknown' END`, "channelSQL");
async function messageChannel(db, id) {
  return db.prepare(`SELECT ${channelSQL()} channel FROM chat_threads t WHERE t.id=?`).bind(id).first("channel");
}
__name(messageChannel, "messageChannel");

// server/studio-workflows.ts
var WorkflowError = class extends Error {
  constructor(status, message2) {
    super(message2);
    this.status = status;
  }
  static {
    __name(this, "WorkflowError");
  }
};
var reply2 = /* @__PURE__ */ __name((data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store, private" } }), "reply");
var text = /* @__PURE__ */ __name((value, max, required = false) => {
  if (typeof value !== "string") {
    if (required) throw new WorkflowError(400, "Please complete the required fields.");
    return "";
  }
  const result = value.trim();
  if (result.length > max || required && !result) throw new WorkflowError(400, "Please check the required fields and text length.");
  return result;
}, "text");
function messageKey(data) {
  const key = text(data.clientId, 80);
  if (key && !/^[\w-]{8,80}$/.test(key)) throw new WorkflowError(400, "Invalid request identifier.");
  return key || crypto.randomUUID();
}
__name(messageKey, "messageKey");
async function duplicate(db, threadId, key, message2) {
  const previous = await db.prepare("SELECT sender,body FROM chat_messages WHERE thread_id=? AND client_id=?").bind(threadId, key).first();
  if (!previous) return false;
  if (previous.sender !== "studio" || previous.body !== message2) throw new WorkflowError(409, "This request identifier was already used for a different message.");
  return true;
}
__name(duplicate, "duplicate");
async function saveMessage(db, statement, threadId, message2, now, key) {
  if (await duplicate(db, threadId, key, message2)) return;
  const count = await db.prepare("SELECT count(*) n FROM chat_messages WHERE thread_id=?").bind(threadId).first();
  if ((count?.n || 0) >= 500) throw new WorkflowError(409, "This conversation is full; contact the customer in a new conversation.");
  try {
    const results = await db.batch([
      statement,
      db.prepare("INSERT INTO chat_messages(thread_id,sender,body,created_at,client_id) SELECT ?,'studio',?,?,? WHERE changes()>0").bind(threadId, message2, now, key),
      db.prepare("UPDATE chat_threads SET status='open',updated_at=? WHERE id=? AND EXISTS (SELECT 1 FROM chat_messages WHERE thread_id=? AND client_id=?)").bind(now, threadId, threadId, key)
    ]);
    if (!results[0].meta.changes || !results[1].meta.changes) throw new WorkflowError(409, "This action requires the correct current state. Refresh and try again.");
  } catch (error) {
    if (await duplicate(db, threadId, key, message2)) return;
    throw error;
  }
}
__name(saveMessage, "saveMessage");
async function body(request) {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new WorkflowError(415, "Please send JSON.");
  const reader = request.body?.getReader();
  if (!reader) throw new WorkflowError(400, "Missing request.");
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 12e3) {
      await reader.cancel();
      throw new WorkflowError(413, "Request is too large.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  const raw = new TextDecoder().decode(bytes);
  try {
    const data = JSON.parse(raw);
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {
  }
  throw new WorkflowError(400, "Invalid request.");
}
__name(body, "body");
var requestKind = `CASE WHEN w.kind IS NOT NULL THEN w.kind
  WHEN t.subject IN ('Free Sample Kit request','Material sample request') THEN 'sample'
  WHEN t.subject IN ('Business card quotation','Cards + design assistance') OR lower(t.subject) LIKE '% quotation' THEN 'quote' END`;
async function handleStudioWorkflows(request, db, path) {
  if (!path.startsWith("admin/workflows")) return null;
  try {
    const url = new URL(request.url);
    if (path === "admin/workflows/requests" && request.method === "GET") {
      const kind = url.searchParams.get("kind");
      if (kind !== "quote" && kind !== "sample") throw new WorkflowError(400, "Invalid request type.");
      const state = url.searchParams.get("state") || "all", offset = Number(url.searchParams.get("offset") || 0), id = text(url.searchParams.get("id"), 80);
      if (id && !/^[\w-]{8,80}$/.test(id)) throw new WorkflowError(400, "Invalid request identifier.");
      if (!["all", "pending", "done"].includes(state) || !Number.isSafeInteger(offset) || offset < 0 || offset > 1e6) throw new WorkflowError(400, "Invalid request filter.");
      const rows = await db.prepare(`SELECT t.id,t.name,t.email,t.subject,t.context,t.status,t.created_at,t.updated_at,
        w.quote_cents,w.quote_currency,w.quoted_at,w.address,w.carrier,w.tracking,w.shipped_at
        FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id
        WHERE (${requestKind})=? AND NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)
        AND (?='' OR t.id=?) AND (?='all' OR (?='pending' AND t.status='open' AND (CASE WHEN ?='quote' THEN w.quoted_at ELSE w.shipped_at END) IS NULL) OR (?='done' AND (CASE WHEN ?='quote' THEN w.quoted_at ELSE w.shipped_at END) IS NOT NULL))
        ORDER BY t.updated_at DESC,t.id DESC LIMIT 101 OFFSET ?`).bind(kind, id, id, state, state, kind, state, kind, offset).all();
      return reply2({ requests: rows.results.slice(0, 100), hasMore: rows.results.length > 100 });
    }
    if (path === "admin/workflows/overview" && request.method === "GET") {
      const counts = await db.prepare(`SELECT
        (SELECT COUNT(*) FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id WHERE (${requestKind})='quote' AND w.quoted_at IS NULL AND t.status='open' AND NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)) quotes,
        (SELECT COUNT(*) FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id WHERE (${requestKind})='sample' AND w.shipped_at IS NULL AND t.status='open' AND NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)) samples,
        (SELECT COUNT(*) FROM shop_orders o LEFT JOIN studio_order_workflows w ON w.order_no=o.order_no WHERE coalesce(w.stage,'proofing')='proofing' AND o.status!='cancelled') proofs,
        (SELECT COUNT(*) FROM shop_orders o JOIN studio_order_workflows w ON w.order_no=o.order_no WHERE w.stage='production' AND o.status!='cancelled') shipments,
        (SELECT COUNT(*) FROM chat_threads t WHERE t.status='open' AND EXISTS (SELECT 1 FROM chat_messages m WHERE m.thread_id=t.id AND m.sender='visitor' AND m.id>t.admin_seen_id)) chats`).first();
      const filter = url.searchParams.get("kind") || "all", offset = Number(url.searchParams.get("offset") || 0);
      if (!["all", "quotes", "samples", "proofs", "shipments", "chats"].includes(filter) || !Number.isSafeInteger(offset) || offset < 0 || offset > 1e6) throw new WorkflowError(400, "Invalid task filter.");
      const tasks = await db.prepare(`WITH tasks AS (
        SELECT 'quotes' kind,t.id id,t.subject title,t.name detail,t.updated_at updated FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id WHERE (${requestKind})='quote' AND w.quoted_at IS NULL AND t.status='open' AND NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)
        UNION ALL SELECT 'samples',t.id,t.subject,t.name,t.updated_at FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id WHERE (${requestKind})='sample' AND w.shipped_at IS NULL AND t.status='open' AND NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)
        UNION ALL SELECT 'proofs',o.order_no,o.order_no,o.name,o.updated_at FROM shop_orders o LEFT JOIN studio_order_workflows w ON w.order_no=o.order_no WHERE coalesce(w.stage,'proofing')='proofing' AND o.status!='cancelled'
        UNION ALL SELECT 'shipments',o.order_no,o.order_no,o.name,w.updated_at FROM shop_orders o JOIN studio_order_workflows w ON w.order_no=o.order_no WHERE w.stage='production' AND o.status!='cancelled'
        UNION ALL SELECT 'chats',t.id,t.subject,t.name,t.updated_at FROM chat_threads t WHERE t.status='open' AND EXISTS (SELECT 1 FROM chat_messages m WHERE m.thread_id=t.id AND m.sender='visitor' AND m.id>t.admin_seen_id)
        ) SELECT * FROM tasks WHERE (?='all' OR kind=?) ORDER BY updated DESC,id DESC LIMIT 101 OFFSET ?`).bind(filter, filter, offset).all();
      return reply2({ counts, tasks: tasks.results.slice(0, 100), hasMore: tasks.results.length > 100 });
    }
    if (path === "admin/workflows/customers" && request.method === "GET") {
      const offset = Number(url.searchParams.get("offset") || 0);
      if (!Number.isSafeInteger(offset) || offset < 0 || offset > 1e6) throw new WorkflowError(400, "Invalid page.");
      const rows = await db.prepare(`SELECT 'account' type,c.id id,c.email,c.name,COUNT(o.order_no) orders,coalesce(SUM(CASE WHEN o.paid_at IS NOT NULL THEN o.total ELSE 0 END),0) spent,max(o.created_at) last_order
        FROM customer_accounts c LEFT JOIN customer_order_links l ON l.customer_id=c.id LEFT JOIN shop_orders o ON o.order_no=l.order_no GROUP BY c.id
        UNION ALL
        SELECT 'guest' type,lower(o.email) id,lower(o.email) email,(SELECT g.name FROM shop_orders g WHERE lower(g.email)=lower(o.email) AND NOT EXISTS (SELECT 1 FROM customer_order_links gl WHERE gl.order_no=g.order_no) ORDER BY g.created_at DESC,g.order_no DESC LIMIT 1) name,count(*) orders,SUM(CASE WHEN o.paid_at IS NOT NULL THEN o.total ELSE 0 END) spent,max(o.created_at) last_order
        FROM shop_orders o WHERE NOT EXISTS (SELECT 1 FROM customer_order_links l WHERE l.order_no=o.order_no) GROUP BY lower(o.email)
        ORDER BY last_order DESC,type,id LIMIT 101 OFFSET ?`).bind(offset).all();
      return reply2({ customers: rows.results.slice(0, 100), hasMore: rows.results.length > 100, currency: "USD" });
    }
    if (path === "admin/workflows/customer-orders" && request.method === "GET") {
      const type = url.searchParams.get("type"), id = text(url.searchParams.get("id"), 160, true), offset = Number(url.searchParams.get("offset") || 0);
      if (type !== "account" && type !== "guest" || !Number.isSafeInteger(offset) || offset < 0 || offset > 1e6) throw new WorkflowError(400, "Invalid customer type or page.");
      const statement = type === "account" ? db.prepare("SELECT o.order_no,o.total,o.paid_at,o.created_at FROM shop_orders o JOIN customer_order_links l ON l.order_no=o.order_no WHERE l.customer_id=? ORDER BY o.created_at DESC,o.order_no DESC LIMIT 101 OFFSET ?") : db.prepare("SELECT o.order_no,o.total,o.paid_at,o.created_at FROM shop_orders o WHERE lower(o.email)=? AND NOT EXISTS (SELECT 1 FROM customer_order_links l WHERE l.order_no=o.order_no) ORDER BY o.created_at DESC,o.order_no DESC LIMIT 101 OFFSET ?");
      const orders = await statement.bind(id, offset).all();
      return reply2({ orders: orders.results.slice(0, 100), hasMore: orders.results.length > 100 });
    }
    if (path === "admin/workflows/insights" && request.method === "GET") {
      const now = /* @__PURE__ */ new Date(), quarter = Math.floor(now.getUTCMonth() / 3) * 3;
      const start = Date.UTC(now.getUTCFullYear(), quarter, 1);
      const counts = await db.prepare(`SELECT (SELECT count(*) FROM shop_orders WHERE created_at>=?) orders,
        (SELECT count(*) FROM studio_order_workflows WHERE stage='shipped' AND updated_at>=?) shipped,
        (SELECT count(*) FROM studio_request_workflows WHERE kind='sample' AND shipped_at>=?) samples`).bind(start, start, start).first();
      const monday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - (now.getUTCDay() + 6) % 7 * 864e5;
      const since = monday - 11 * 7 * 864e5;
      const rows = await db.prepare("SELECT date(created_at/1000,'unixepoch','weekday 0','-6 days') week,count(*) count FROM shop_orders WHERE created_at>=? GROUP BY week ORDER BY week").bind(since).all();
      const byWeek = new Map(rows.results.map((row) => [row.week, row.count]));
      const weeks = Array.from({ length: 12 }, (_, i) => {
        const week = new Date(since + i * 7 * 864e5).toISOString().slice(0, 10);
        return { week, count: byWeek.get(week) || 0 };
      });
      return reply2({ counts, weeks, start });
    }
    const classifyMatch = path.match(/^admin\/workflows\/classify\/([\w-]+)$/);
    if (classifyMatch && request.method === "POST") {
      const id = classifyMatch[1], data = await body(request), kind = text(data.kind, 10, true);
      if (kind !== "quote" && kind !== "sample") throw new WorkflowError(400, "Invalid request type.");
      const t = await db.prepare("SELECT t.id,w.kind FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id WHERE t.id=? AND NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)").bind(id).first();
      if (!t) throw new WorkflowError(404, "Request not found or already belongs to an order.");
      if (t.kind && t.kind !== kind) throw new WorkflowError(409, "This request already has a different workflow.");
      await db.prepare("INSERT OR IGNORE INTO studio_request_workflows(thread_id,kind) VALUES(?,?)").bind(id, kind).run();
      const saved = await db.prepare("SELECT kind FROM studio_request_workflows WHERE thread_id=?").bind(id).first();
      if (saved?.kind !== kind) throw new WorkflowError(409, "This request changed; reload and try again.");
      return reply2({ ok: true });
    }
    const orderMatch = path.match(/^admin\/workflows\/order\/([\w-]+)\/(proof|production|ship|reminder|tracking)$/);
    if (orderMatch && request.method === "POST") {
      const [, orderNo, action] = orderMatch, data = await body(request);
      const order = await db.prepare("SELECT thread_id,paid_at,status FROM shop_orders WHERE order_no=?").bind(orderNo).first();
      if (!order) throw new WorkflowError(404, "Order not found.");
      if (order.status === "cancelled") throw new WorkflowError(409, "This order is cancelled.");
      if (action === "tracking") {
        const shipped=await db.prepare("SELECT order_no FROM studio_order_workflows WHERE order_no=? AND stage='shipped'").bind(orderNo).first();
        if(shipped)throw new WorkflowError(409,"This shipment was already confirmed. Contact the customer in a new email to correct tracking details.");
        const carrier = text(data.carrier, 100, true), tracking = text(data.tracking, 150, true);
        const saved = await db.prepare("INSERT INTO studio_order_workflows(order_no,stage,carrier,tracking,updated_at) SELECT order_no,'proofing',?,?,? FROM shop_orders WHERE order_no=? AND status!='cancelled' ON CONFLICT(order_no) DO UPDATE SET carrier=excluded.carrier,tracking=excluded.tracking,updated_at=excluded.updated_at WHERE studio_order_workflows.stage!='shipped'").bind(carrier, tracking, Date.now(), orderNo).run();
        if (!saved.meta.changes) throw new WorkflowError(409, "Order is no longer editable.");
        return reply2({ ok: true });
      }
      const now = Date.now(), key = messageKey(data);
      let statement, message2;
      if (action === "proof") {
        const proof = text(data.proof, 1e3, true);
        let link;
        try {
          link = new URL(proof);
        } catch {
          throw new WorkflowError(400, "Enter a valid HTTPS proof link.");
        }
        if (link.protocol !== "https:" || link.username || link.password) throw new WorkflowError(400, "Enter a valid HTTPS proof link.");
        statement = db.prepare("INSERT INTO studio_order_workflows(order_no,stage,proof,proof_revision,updated_at) SELECT ?,'awaiting_customer',?,?,? WHERE EXISTS (SELECT 1 FROM shop_orders WHERE order_no=? AND status!='cancelled') ON CONFLICT(order_no) DO UPDATE SET stage='awaiting_customer',proof=excluded.proof,proof_revision=excluded.proof_revision,approved_at=NULL,updated_at=excluded.updated_at WHERE stage IN ('proofing','awaiting_customer','approved')").bind(orderNo, proof, key, now, orderNo);
        message2 = `Your proof for ${orderNo} is ready: ${proof}
Please review it carefully and approve it using the button in this conversation.`;
      } else if (action === "production") {
        statement = db.prepare("UPDATE studio_order_workflows SET stage='production',updated_at=? WHERE order_no=? AND stage='approved' AND approved_at IS NOT NULL AND EXISTS (SELECT 1 FROM shop_orders WHERE order_no=? AND paid_at IS NOT NULL AND status!='cancelled')").bind(now, orderNo, orderNo);
        message2 = `Your approved and paid order ${orderNo} has entered production.`;
      } else if (action === "ship") {
        const carrier = text(data.carrier, 100, true), tracking = text(data.tracking, 150, true);
        statement = db.prepare("UPDATE studio_order_workflows SET stage='shipped',carrier=?,tracking=?,updated_at=? WHERE order_no=? AND stage='production' AND EXISTS (SELECT 1 FROM shop_orders WHERE order_no=? AND status!='cancelled')").bind(carrier, tracking, now, orderNo, orderNo);
        message2 = `Your order ${orderNo} has shipped. Carrier: ${carrier}. Tracking: ${tracking}.`;
      } else {
        statement = db.prepare("UPDATE studio_order_workflows SET updated_at=? WHERE order_no=? AND stage='awaiting_customer' AND EXISTS (SELECT 1 FROM shop_orders WHERE order_no=? AND status!='cancelled')").bind(now, orderNo, orderNo);
        message2 = `A reminder to review and approve the proof for ${orderNo} in this conversation.`;
      }
      await saveMessage(db, statement, order.thread_id, message2, now, key);
      return reply2({ ok: true });
    }
    const addressMatch = path.match(/^admin\/workflows\/sample\/([\w-]+)\/address$/);
    if (addressMatch && request.method === "POST") {
      const id = addressMatch[1], data = await body(request), address = text(data.address, 1e3, true);
      const t = await db.prepare(`SELECT ${requestKind} kind FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id WHERE t.id=? AND NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)`).bind(id).first();
      if (!t || t.kind !== "sample") throw new WorkflowError(404, "Sample request not found.");
      const result = await db.prepare("INSERT INTO studio_request_workflows(thread_id,kind,address) VALUES(?,'sample',?) ON CONFLICT(thread_id) DO UPDATE SET address=excluded.address WHERE kind='sample' AND shipped_at IS NULL").bind(id, address).run();
      if (!result.meta.changes) throw new WorkflowError(409, "This sample has already shipped.");
      return reply2({ ok: true });
    }
    const match2 = path.match(/^admin\/workflows\/(quote|sample)\/([\w-]+)$/);
    if (match2 && request.method === "POST") {
      const [, kind, id] = match2, data = await body(request);
      const t = await db.prepare(`SELECT t.id,${requestKind} kind FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id WHERE t.id=? AND NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)`).bind(id).first();
      if (!t || t.kind !== kind) throw new WorkflowError(404, "Request not found.");
      const now = Date.now(), key = messageKey(data);
      let statement, message2;
      if (kind === "quote") {
        const amount = text(data.amount, 20, true);
        if (!/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(amount)) throw new WorkflowError(400, "Enter a valid USD amount with at most two decimal places.");
        const cents = Math.round(Number(amount) * 100);
        if (cents <= 0 || !Number.isSafeInteger(cents)) throw new WorkflowError(400, "Quote must be greater than zero.");
        statement = db.prepare("INSERT INTO studio_request_workflows(thread_id,kind,quote_cents,quote_currency,quoted_at) VALUES(?,'quote',?,'USD',?) ON CONFLICT(thread_id) DO UPDATE SET quote_cents=excluded.quote_cents,quote_currency='USD',quoted_at=excluded.quoted_at WHERE kind='quote'").bind(id, cents, now);
        message2 = `Quotation: USD ${(cents / 100).toFixed(2)}. Please reply here if you have any questions.`;
      } else {
        const address = text(data.address, 1e3, true), carrier = text(data.carrier, 100, true), tracking = text(data.tracking, 150, true);
        statement = db.prepare("INSERT INTO studio_request_workflows(thread_id,kind,address,carrier,tracking,shipped_at) VALUES(?,'sample',?,?,?,?) ON CONFLICT(thread_id) DO UPDATE SET address=excluded.address,carrier=excluded.carrier,tracking=excluded.tracking,shipped_at=excluded.shipped_at WHERE kind='sample' AND shipped_at IS NULL").bind(id, address, carrier, tracking, now);
        message2 = `Your sample kit has been shipped to: ${address}
Carrier: ${carrier}. Tracking: ${tracking}.`;
      }
      await saveMessage(db, statement, id, message2, now, key);
      return reply2({ ok: true });
    }
    throw new WorkflowError(404, "Not found.");
  } catch (error) {
    if (error instanceof WorkflowError) return reply2({ error: error.message }, error.status);
    console.error("Studio workflow request failed");
    return reply2({ error: "Unable to complete this request. Please try again." }, 500);
  }
}
__name(handleStudioWorkflows, "handleStudioWorkflows");

// server/admin-xlsx.ts
var xml = /* @__PURE__ */ __name((value) => String(value ?? "").replace(/[&<>"']/g, (c2) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c2]).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ""), "xml");
var encoder4 = new TextEncoder();
function crc322(bytes) {
  let crc = 4294967295;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = crc >>> 1 ^ (crc & 1 ? 3988292384 : 0);
  }
  return (crc ^ 4294967295) >>> 0;
}
__name(crc322, "crc32");
function header(size) {
  const bytes = new Uint8Array(size);
  return { bytes, view: new DataView(bytes.buffer) };
}
__name(header, "header");
function zip(files) {
  const local = [], central = [];
  let offset = 0, directorySize = 0;
  for (const [path, content] of Object.entries(files)) {
    const name = encoder4.encode(path), data = encoder4.encode(content), crc = crc322(data);
    const h = header(30 + name.length);
    h.view.setUint32(0, 67324752, true);
    h.view.setUint16(4, 20, true);
    h.view.setUint32(14, crc, true);
    h.view.setUint32(18, data.length, true);
    h.view.setUint32(22, data.length, true);
    h.view.setUint16(26, name.length, true);
    h.bytes.set(name, 30);
    local.push(h.bytes, data);
    const d = header(46 + name.length);
    d.view.setUint32(0, 33639248, true);
    d.view.setUint16(4, 20, true);
    d.view.setUint16(6, 20, true);
    d.view.setUint32(16, crc, true);
    d.view.setUint32(20, data.length, true);
    d.view.setUint32(24, data.length, true);
    d.view.setUint16(28, name.length, true);
    d.view.setUint32(42, offset, true);
    d.bytes.set(name, 46);
    central.push(d.bytes);
    directorySize += d.bytes.length;
    offset += h.bytes.length + data.length;
  }
  const end = header(22), count = central.length;
  end.view.setUint32(0, 101010256, true);
  end.view.setUint16(8, count, true);
  end.view.setUint16(10, count, true);
  end.view.setUint32(12, directorySize, true);
  end.view.setUint32(16, offset, true);
  const result = new Uint8Array(offset + directorySize + end.bytes.length);
  let cursor = 0;
  for (const part of [...local, ...central, end.bytes]) {
    result.set(part, cursor);
    cursor += part.length;
  }
  return result;
}
__name(zip, "zip");
function spreadsheet(headers2, rows) {
  const column = /* @__PURE__ */ __name((index) => {
    let text2 = "";
    for (let n = index + 1; n; n = Math.floor((n - 1) / 26)) text2 = String.fromCharCode(65 + (n - 1) % 26) + text2;
    return text2;
  }, "column");
  const sheet = [headers2, ...rows].map((row, index) => '<row r="' + (index + 1) + '">' + row.map((value, i) => {
    const ref = column(i) + (index + 1);
    return typeof value === "number" && Number.isFinite(value) ? `<c r="${ref}"><v>${value}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
  }).join("") + "</row>").join("");
  return zip({
    "[Content_Types].xml": '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    "_rels/.rels": '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    "xl/workbook.xml": '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Records" sheetId="1" r:id="rId1"/></sheets></workbook>',
    "xl/_rels/workbook.xml.rels": '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    "xl/worksheets/sheet1.xml": '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData>' + sheet + "</sheetData></worksheet>"
  });
}
__name(spreadsheet, "spreadsheet");

// public/admin/locales/statuses.json
var statuses_default = {
  pending_quotation: { en: "Pending quotation", "zh-CN": "\u5F85\u62A5\u4EF7" },
  quoted: { en: "Quoted", "zh-CN": "\u5DF2\u62A5\u4EF7" },
  confirmed: { en: "Confirmed", "zh-CN": "\u5DF2\u786E\u8BA4" },
  rejected: { en: "Rejected", "zh-CN": "\u5DF2\u62D2\u7EDD" },
  pending_payment: { en: "Pending payment", "zh-CN": "\u5F85\u4ED8\u6B3E" },
  paid: { en: "Paid", "zh-CN": "\u5DF2\u4ED8\u6B3E" },
  pending_verification: { en: "Pending verification", "zh-CN": "\u5F85\u6838\u5B9E\u4ED8\u6B3E" },
  pending_upload: { en: "Pending upload", "zh-CN": "\u5F85\u4E0A\u4F20" },
  partially_uploaded: { en: "Partially uploaded", "zh-CN": "\u5DF2\u90E8\u5206\u4E0A\u4F20" },
  files_complete: { en: "Files complete", "zh-CN": "\u6587\u4EF6\u9F50\u5168" },
  pending_proof: { en: "Pending proof", "zh-CN": "\u5F85\u6253\u6837" },
  awaiting_customer_confirmation: { en: "Awaiting customer confirmation", "zh-CN": "\u5F85\u5BA2\u6237\u786E\u8BA4" },
  in_production: { en: "In production", "zh-CN": "\u751F\u4EA7\u4E2D" },
  production_completed: { en: "Production completed", "zh-CN": "\u751F\u4EA7\u5B8C\u6210" },
  pending_shipment: { en: "Pending shipment", "zh-CN": "\u5F85\u53D1\u8D27" },
  shipped: { en: "Shipped", "zh-CN": "\u5DF2\u53D1\u8D27" },
  delivered: { en: "Delivered", "zh-CN": "\u5DF2\u9001\u8FBE" },
  cancelled: { en: "Cancelled", "zh-CN": "\u5DF2\u53D6\u6D88" },
  website: { en: "Website", "zh-CN": "\u7F51\u7AD9" },
  email: { en: "Email", "zh-CN": "\u90AE\u4EF6" },
  yellow_pages: { en: "Yellow Pages", "zh-CN": "\u9EC4\u9875" },
  order: { en: "Order", "zh-CN": "\u8BA2\u5355" },
  sample_request: { en: "Sample request", "zh-CN": "\u6837\u54C1\u7533\u8BF7" },
  lead: { en: "Lead", "zh-CN": "\u6F5C\u5728\u5BA2\u6237" },
  inquiry_customer: { en: "Inquiry customer", "zh-CN": "\u8BE2\u76D8\u5BA2\u6237" },
  active_customer: { en: "Active customer", "zh-CN": "\u6D3B\u8DC3\u5BA2\u6237" },
  to_contact: { en: "To contact", "zh-CN": "\u5F85\u8054\u7CFB" },
  contacted: { en: "Contacted", "zh-CN": "\u5DF2\u8054\u7CFB" },
  in_follow_up: { en: "In follow-up", "zh-CN": "\u8DDF\u8FDB\u4E2D" },
  deal_closed: { en: "Deal closed", "zh-CN": "\u5DF2\u6210\u4EA4" }
};

// server/admin-panel.ts
var labels = statuses_default;
var display = /* @__PURE__ */ __name((value, locale) => value == null ? "\u2014" : labels[String(value)]?.[locale] || String(value), "display");
var statuses = {
  quotation_status: ["pending_quotation", "quoted", "confirmed", "rejected"],
  payment_status: ["pending_payment", "paid", "pending_verification"],
  file_status: ["pending_upload", "partially_uploaded", "files_complete"],
  production_status: ["pending_proof", "awaiting_customer_confirmation", "in_production", "production_completed"],
  shipping_status: ["pending_shipment", "shipped", "delivered", "cancelled"]
};
function exportDesigns(record, zh) {
  try {
    const items = JSON.parse(String(record.items));
    if (!Array.isArray(items)) throw Error("Stored item details must be an array.");
    return items.filter((item) => Array.isArray(item?.sel?.designQuantities)).map((item) => (item.name || item.id || "") + ": " + designSummary(item.sel.designQuantities, zh ? "zh-CN" : "en", designUnit(item.id, zh ? "zh-CN" : "en"))).join("\n");
  } catch (error) {
    console.warn("Order design details could not be exported.", record.order_no, error instanceof Error ? error.name : "Invalid data");
    return zh ? "\u65E0\u6CD5\u8BFB\u53D6\u5DF2\u5B58\u50A8\u7684\u6B3E\u5F0F\u660E\u7EC6" : "Stored design details could not be read.";
  }
}
__name(exportDesigns, "exportDesigns");
var PanelError = class extends Error {
  constructor(status, message2) {
    super(message2);
    this.status = status;
  }
  static {
    __name(this, "PanelError");
  }
};
var json3 = /* @__PURE__ */ __name((data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store, private" } }), "json");
var string = /* @__PURE__ */ __name((value, max = 2e3, required = false) => {
  if (typeof value !== "string" || value.length > max || required && !value.trim()) {
    if (!required && value == null) return "";
    throw new PanelError(400, "Please check the required fields and text length.");
  }
  return value.trim();
}, "string");
var integer = /* @__PURE__ */ __name((value, max) => {
  const n = Number(value || 0);
  if (!Number.isSafeInteger(n) || n < 0 || n > max) throw new PanelError(400, "Invalid page.");
  return n;
}, "integer");
var fields = Object.keys(statuses);
var panelSchema = [
  `CREATE TABLE IF NOT EXISTS admin_order_notes (
    order_no TEXT PRIMARY KEY NOT NULL REFERENCES shop_orders(order_no),
    note TEXT NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS studio_request_workflows (
    thread_id TEXT PRIMARY KEY NOT NULL REFERENCES chat_threads(id),
    kind TEXT NOT NULL CHECK(kind IN ('quote','sample')), quote_cents INTEGER, quote_currency TEXT, quoted_at INTEGER,
    address TEXT NOT NULL DEFAULT '', carrier TEXT NOT NULL DEFAULT '', tracking TEXT NOT NULL DEFAULT '', shipped_at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS studio_order_workflows (
    order_no TEXT PRIMARY KEY NOT NULL REFERENCES shop_orders(order_no),
    stage TEXT NOT NULL CHECK(stage IN ('proofing','awaiting_customer','approved','production','shipped')),
    proof TEXT NOT NULL DEFAULT '', proof_revision TEXT NOT NULL DEFAULT '', approved_at INTEGER,
    carrier TEXT NOT NULL DEFAULT '', tracking TEXT NOT NULL DEFAULT '', updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_order_state (
    order_no TEXT PRIMARY KEY REFERENCES shop_orders(order_no),
    quotation_status TEXT NOT NULL CHECK(quotation_status IN ('pending_quotation','quoted','confirmed','rejected')),
    payment_status TEXT NOT NULL CHECK(payment_status IN ('pending_payment','paid','pending_verification')),
    file_status TEXT NOT NULL CHECK(file_status IN ('pending_upload','partially_uploaded','files_complete')),
    production_status TEXT NOT NULL CHECK(production_status IN ('pending_proof','awaiting_customer_confirmation','in_production','production_completed')),
    shipping_status TEXT NOT NULL CHECK(shipping_status IN ('pending_shipment','shipped','delivered','cancelled')),
    updated_by TEXT NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_audit (
    id INTEGER PRIMARY KEY AUTOINCREMENT, order_no TEXT, thread_id TEXT, customer_email TEXT,
    operator TEXT NOT NULL, action TEXT NOT NULL, status_field TEXT, status_before TEXT, status_after TEXT,
    private_note TEXT NOT NULL DEFAULT '', attachments TEXT NOT NULL DEFAULT '[]', created_at INTEGER NOT NULL,
    request_id TEXT UNIQUE)`,
  "CREATE INDEX IF NOT EXISTS admin_audit_order ON admin_audit(order_no,id)",
  "CREATE INDEX IF NOT EXISTS admin_audit_thread ON admin_audit(thread_id,id)",
  "CREATE INDEX IF NOT EXISTS admin_audit_customer ON admin_audit(customer_email,id)",
  `CREATE TABLE IF NOT EXISTS admin_contacts (
    email TEXT PRIMARY KEY COLLATE NOCASE, name TEXT NOT NULL DEFAULT '', company TEXT NOT NULL DEFAULT '', country TEXT NOT NULL DEFAULT '',
    source TEXT NOT NULL CHECK(source IN ('website','email','yellow_pages','order','sample_request')),
    type TEXT NOT NULL CHECK(type IN ('lead','inquiry_customer','active_customer')),
    follow_up TEXT NOT NULL CHECK(follow_up IN ('to_contact','contacted','in_follow_up','deal_closed')),
    updated_at INTEGER NOT NULL)`,
  "CREATE TABLE IF NOT EXISTS admin_shared_files(thread_id TEXT NOT NULL REFERENCES chat_threads(id),file_id TEXT NOT NULL,PRIMARY KEY(thread_id,file_id))",
  "CREATE TRIGGER IF NOT EXISTS admin_audit_no_update BEFORE UPDATE ON admin_audit BEGIN SELECT RAISE(ABORT,'Audit entries are append-only'); END",
  "CREATE TRIGGER IF NOT EXISTS admin_audit_no_delete BEFORE DELETE ON admin_audit BEGIN SELECT RAISE(ABORT,'Audit entries are append-only'); END",
  `CREATE TRIGGER IF NOT EXISTS admin_order_created AFTER INSERT ON shop_orders BEGIN
    INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,created_at)
    VALUES(NEW.order_no,NEW.thread_id,lower(NEW.email),'customer','order_submitted',NEW.created_at); END`,
  `CREATE TRIGGER IF NOT EXISTS admin_order_amount AFTER UPDATE OF total ON shop_orders WHEN OLD.total != NEW.total BEGIN
    INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,status_before,status_after,created_at)
    VALUES(NEW.order_no,NEW.thread_id,lower(NEW.email),'system','amount_changed',CAST(OLD.total AS TEXT),CAST(NEW.total AS TEXT),NEW.updated_at); END`,
  `CREATE TRIGGER IF NOT EXISTS admin_order_payment AFTER UPDATE OF paid_at ON shop_orders WHEN OLD.paid_at IS NOT NEW.paid_at BEGIN
    INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,status_field,status_before,status_after,created_at)
    VALUES(NEW.order_no,NEW.thread_id,lower(NEW.email),coalesce(NEW.paid_by,'system'),'payment_recorded','payment_status',
    CASE WHEN OLD.paid_at IS NULL THEN 'pending_payment' ELSE 'paid' END,CASE WHEN NEW.paid_at IS NULL THEN 'pending_payment' ELSE 'paid' END,NEW.updated_at);
    UPDATE admin_order_state SET payment_status=CASE WHEN NEW.paid_at IS NULL THEN 'pending_payment' ELSE 'paid' END WHERE order_no=NEW.order_no; END`,
  `CREATE TRIGGER IF NOT EXISTS admin_order_artwork AFTER UPDATE OF items ON shop_orders WHEN OLD.items != NEW.items BEGIN
    INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,created_at)
    VALUES(NEW.order_no,NEW.thread_id,lower(NEW.email),'customer','artwork_or_items_changed',NEW.updated_at); END`,
  `CREATE TRIGGER IF NOT EXISTS admin_order_workflow_updated AFTER UPDATE ON studio_order_workflows BEGIN
    INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,status_field,status_before,status_after,attachments,created_at)
    SELECT NEW.order_no,o.thread_id,lower(o.email),'system','workflow_changed','legacy_stage',OLD.stage,NEW.stage,
    CASE WHEN NEW.proof != '' THEN json_array(json_object('url',NEW.proof,'name','Proof')) ELSE '[]' END,NEW.updated_at FROM shop_orders o WHERE o.order_no=NEW.order_no;
    UPDATE admin_order_state SET production_status=CASE NEW.stage WHEN 'awaiting_customer' THEN 'awaiting_customer_confirmation' WHEN 'production' THEN 'in_production' WHEN 'shipped' THEN 'production_completed' ELSE 'pending_proof' END,
    shipping_status=CASE WHEN NEW.stage='shipped' THEN 'shipped' ELSE shipping_status END WHERE order_no=NEW.order_no; END`,
  `CREATE TRIGGER IF NOT EXISTS admin_order_workflow_created AFTER INSERT ON studio_order_workflows BEGIN
    INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,status_field,status_after,attachments,created_at)
    SELECT NEW.order_no,o.thread_id,lower(o.email),'system','workflow_changed','legacy_stage',NEW.stage,
    CASE WHEN NEW.proof != '' THEN json_array(json_object('url',NEW.proof,'name','Proof')) ELSE '[]' END,NEW.updated_at FROM shop_orders o WHERE o.order_no=NEW.order_no; END`,
  `CREATE TRIGGER IF NOT EXISTS admin_quote_sent AFTER INSERT ON studio_settings WHEN NEW.key LIKE 'product_quote_thread:%' BEGIN
    INSERT INTO admin_audit(thread_id,operator,action,attachments,created_at)
    SELECT json_extract(NEW.value,'$.threadId'),'system','quote_created',
    json_array(json_object('url','/checkout/#product-quote='||json_extract(NEW.value,'$.token'),'name','Product quote')),
    coalesce(json_extract(NEW.value,'$.created'),CAST(strftime('%s','now') AS INTEGER)*1000)
    WHERE json_valid(NEW.value); END`
];
var initialized = /* @__PURE__ */ new WeakMap();
async function initializePanel(db) {
  let pending = initialized.get(db);
  if (!pending) {
    pending = db.batch(panelSchema.map((sql) => db.prepare(sql))).then(() => void 0);
    initialized.set(db, pending);
  }
  try {
    await pending;
  } catch (error) {
    initialized.delete(db);
    throw error;
  }
}
__name(initializePanel, "initializePanel");
function selectOrders() {
  return `SELECT o.order_no,o.thread_id,o.name,o.email,o.country,o.items,o.subtotal,o.shipping,o.total,o.status,o.paid_at,o.created_at,o.updated_at,
    w.stage,w.proof,w.approved_at,w.carrier,w.tracking,
    coalesce(s.quotation_status,CASE WHEN o.paid_at IS NOT NULL THEN 'confirmed' ELSE 'quoted' END) quotation_status,
    coalesce(s.payment_status,CASE WHEN o.paid_at IS NOT NULL THEN 'paid' ELSE 'pending_payment' END) payment_status,
    coalesce(s.file_status,CASE WHEN EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(o.items) THEN o.items ELSE '[]' END) item
      WHERE coalesce(json_extract(CASE WHEN json_valid(item.value) THEN item.value ELSE '{}' END,'$.sel.artworkLink'),'')!=''
      OR coalesce(json_array_length(CASE WHEN json_valid(item.value) THEN item.value ELSE '{}' END,'$.checkoutArtwork'),0)>0
      OR coalesce(json_array_length(CASE WHEN json_valid(item.value) THEN item.value ELSE '{}' END,'$.artwork'),0)>0) THEN 'partially_uploaded' ELSE 'pending_upload' END) file_status,
    coalesce(s.production_status,CASE w.stage WHEN 'awaiting_customer' THEN 'awaiting_customer_confirmation' WHEN 'production' THEN 'in_production' WHEN 'shipped' THEN 'production_completed' ELSE 'pending_proof' END) production_status,
    coalesce(s.shipping_status,CASE WHEN o.status='cancelled' THEN 'cancelled' WHEN w.stage='shipped' THEN 'shipped' ELSE 'pending_shipment' END) shipping_status,
    'order' record_type
    FROM shop_orders o LEFT JOIN studio_order_workflows w ON w.order_no=o.order_no LEFT JOIN admin_order_state s ON s.order_no=o.order_no`;
}
__name(selectOrders, "selectOrders");
function inquiryOrders() {
  return `SELECT t.id order_no,t.id thread_id,t.name,t.email,'' country,'[]' items,
    coalesce(w.quote_cents,0)/100.0 subtotal,0 shipping,coalesce(w.quote_cents,0)/100.0 total,t.status,NULL paid_at,t.created_at,t.updated_at,
    NULL stage,NULL proof,NULL approved_at,NULL carrier,NULL tracking,
    CASE WHEN w.quoted_at IS NULL THEN 'pending_quotation' ELSE 'quoted' END quotation_status,
    NULL payment_status,NULL file_status,NULL production_status,NULL shipping_status,'inquiry' record_type
    FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id
    WHERE NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)
    AND (w.kind='quote' OR lower(t.subject) LIKE '%quotation%' OR t.subject='Cards + design assistance')`;
}
__name(inquiryOrders, "inquiryOrders");
function orderFilters(url) {
  const clauses = [], values = [];
  const q = string(url.searchParams.get("q") || "", 100);
  if (q) {
    clauses.push("instr(lower(order_no||' '||name||' '||email),lower(?))>0");
    values.push(q);
  }
  for (const field of fields) {
    const value = url.searchParams.get(field);
    if (!value) continue;
    if (!statuses[field].includes(value)) throw new PanelError(400, "Invalid order status.");
    clauses.push(field + "=?");
    values.push(value);
  }
  for (const [key, compare] of [["from", ">="], ["to", "<"]]) {
    const value = url.searchParams.get(key);
    if (!value) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) throw new PanelError(400, "Invalid date range.");
    const offset = Number(url.searchParams.get(key + "_offset") || 0);
    if (!Number.isSafeInteger(offset) || Math.abs(offset) > 840) throw new PanelError(400, "Invalid date range.");
    clauses.push("created_at" + compare + "?");
    values.push(Date.parse(value) + (key === "to" ? 864e5 : 0) + offset * 6e4);
  }
  if (url.searchParams.get("from") && url.searchParams.get("to") && url.searchParams.get("from") > url.searchParams.get("to")) throw new PanelError(400, "Invalid date range.");
  const sort = url.searchParams.get("sort") || "date_desc";
  const sorts = { date_desc: "created_at DESC,order_no DESC", date_asc: "created_at,order_no", amount_desc: "total DESC,order_no DESC", amount_asc: "total,order_no" };
  if (!sorts[sort]) throw new PanelError(400, "Invalid sort.");
  return { where: clauses.length ? " WHERE " + clauses.join(" AND ") : "", values, sort: sorts[sort] };
}
__name(orderFilters, "orderFilters");
async function input(request) {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new PanelError(415, "Please send JSON.");
  const reader = request.body?.getReader();
  if (!reader) throw new PanelError(400, "Missing request.");
  const chunks = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > 16e3) {
      await reader.cancel();
      throw new PanelError(413, "Request is too large.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const c2 of chunks) {
    bytes.set(c2, offset);
    offset += c2.length;
  }
  try {
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {
  }
  throw new PanelError(400, "Invalid request.");
}
__name(input, "input");
function attachments(value) {
  if (value == null) return "[]";
  if (!Array.isArray(value) || value.length > 8) throw new PanelError(400, "Invalid attachments.");
  return JSON.stringify(value.map((item) => {
    if (!item || typeof item !== "object") throw new PanelError(400, "Invalid attachments.");
    const entry = item;
    const url = string(entry.url, 200, true), name = string(entry.name, 160, true);
    if (!/^\/api\/studio\/admin\/panel\/files\/[a-f0-9-]{36}$/.test(url)) throw new PanelError(400, "Invalid attachments.");
    return { url, name };
  }));
}
__name(attachments, "attachments");
function audit(db, actor, entry) {
  return db.prepare("INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,status_field,status_before,status_after,private_note,attachments,created_at,request_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").bind(
    entry.order?.order_no ?? null,
    entry.order?.thread_id ?? entry.thread ?? null,
    String(entry.order?.email ?? entry.email ?? "").toLowerCase() || null,
    actor.email,
    entry.action,
    entry.field ?? null,
    entry.before ?? null,
    entry.after ?? null,
    entry.note ?? "",
    entry.files ?? "[]",
    Date.now(),
    entry.requestId ?? null
  );
}
__name(audit, "audit");
var sources = ["website", "email", "yellow_pages", "order", "sample_request"];
var types = ["lead", "inquiry_customer", "active_customer"];
var followUps = ["to_contact", "contacted", "in_follow_up", "deal_closed"];
var contactQuery = `WITH emails AS (
    SELECT lower(email) email FROM shop_orders WHERE email!='' UNION SELECT lower(email) FROM chat_threads WHERE email!=''
    UNION SELECT lower(email) FROM customer_accounts UNION SELECT lower(email) FROM admin_contacts),
  customers AS (SELECT e.email,coalesce(nullif(c.name,''),(SELECT name FROM customer_accounts WHERE lower(email)=e.email),
    (SELECT name FROM shop_orders WHERE lower(email)=e.email ORDER BY created_at DESC LIMIT 1),
    (SELECT name FROM chat_threads WHERE lower(email)=e.email ORDER BY created_at DESC LIMIT 1),'') name,
    coalesce(c.company,'') company,coalesce(nullif(c.country,''),(SELECT country FROM shop_orders WHERE lower(email)=e.email ORDER BY created_at DESC LIMIT 1),'') country,
    coalesce(c.source,CASE WHEN EXISTS(SELECT 1 FROM shop_orders WHERE lower(email)=e.email) THEN 'order'
      WHEN EXISTS(SELECT 1 FROM chat_threads WHERE lower(email)=e.email AND id LIKE 'mail-%') THEN 'email'
      WHEN EXISTS(SELECT 1 FROM chat_threads WHERE lower(email)=e.email AND subject LIKE '%sample%') THEN 'sample_request' ELSE 'website' END) source,
    coalesce(c.type,CASE WHEN EXISTS(SELECT 1 FROM shop_orders WHERE lower(email)=e.email AND paid_at IS NOT NULL) THEN 'active_customer' ELSE 'inquiry_customer' END) type,
    coalesce(c.follow_up,'to_contact') follow_up,
    (SELECT count(*) FROM shop_orders WHERE lower(email)=e.email) orders,
    coalesce((SELECT sum(total) FROM shop_orders WHERE lower(email)=e.email AND paid_at IS NOT NULL),0) spent
    FROM emails e LEFT JOIN admin_contacts c ON c.email=e.email)`;
async function handleAdminPanel(request, db, path, actor) {
  try {
    if (actor.role === "readonly" && request.method !== "GET") throw new PanelError(403, "This account has read-only access.");
    await initializePanel(db);
    const url = new URL(request.url), route = path.slice("admin/panel/".length);
    if (route === "new-order" && request.method === "POST") {
      const data = await input(request), name = string(data.name, 200, true), email2 = string(data.email, 160, true).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email2)) throw new PanelError(400, "Please enter a valid email address.");
      const amount = string(data.amount, 20, true);
      if (!/^(?:0|[1-9]\d{0,6})(?:\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) throw new PanelError(400, "Enter a valid USD amount with at most two decimal places.");
      const subject = string(data.subject, 200, true), context = string(data.message, 2e3, true), country = string(data.country, 100), now = Date.now(), threadId = crypto.randomUUID(), visitor3 = crypto.randomUUID();
      const orderNo = "LQ-" + new Date(now).toISOString().slice(2, 10).replaceAll("-", "") + "-" + crypto.randomUUID().slice(0, 6).toUpperCase();
      const token = crypto.getRandomValues(new Uint8Array(32)), hash2 = [...token].map((x) => x.toString(16).padStart(2, "0")).join("");
      await db.batch([
        db.prepare("INSERT INTO chat_visitors(id,token_hash,created_at) VALUES(?,?,?)").bind(visitor3, hash2, now),
        db.prepare("INSERT INTO chat_threads(id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key) VALUES(?,?,?,?,?,?,'open',?,?,?)").bind(threadId, visitor3, name, email2, subject, context, now, now, threadId),
        db.prepare("INSERT INTO shop_orders(order_no,thread_id,email,name,country,items,subtotal,shipping,total,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,0,?,'awaiting_payment',?,?)").bind(orderNo, threadId, email2, name, country, JSON.stringify([{ name: subject, qty: 1, unit_price: Number(amount), spec: { description: context } }]), Number(amount), Number(amount), now, now),
        audit(db, actor, { thread: threadId, email: email2, action: "manual_order_created", note: context })
      ]);
      return json3({ threadId, orderNo }, 201);
    }
    if (route === "orders" && request.method === "GET" || route === "orders/export" && request.method === "POST") {
      const filters = orderFilters(url), base = `WITH records AS (${selectOrders()} UNION ALL ${inquiryOrders()})`;
      const summary = await db.prepare(base + ` SELECT count(*) total,coalesce(sum(CASE WHEN paid_at IS NOT NULL THEN total ELSE 0 END),0) received,
        sum(CASE WHEN record_type='order' AND payment_status!='paid' THEN 1 ELSE 0 END) pending_payment,
        sum(CASE WHEN payment_status='paid' AND file_status='pending_upload' THEN 1 ELSE 0 END) awaiting_files,
        sum(CASE WHEN quotation_status='pending_quotation' THEN 1 ELSE 0 END) pending_quotation FROM records` + filters.where).bind(...filters.values).first();
      if (route.endsWith("/export")) {
        const timeZone = string(url.searchParams.get("time_zone") || "UTC", 100);
        try {
          new Intl.DateTimeFormat("en", { timeZone });
        } catch {
          throw new PanelError(400, "Invalid date range.");
        }
        const count = Number(summary?.total || 0);
        if (count > 1e4) throw new PanelError(413, "Too many records to export. Narrow the filters.");
        const rows2 = [];
        for (let offset2 = 0; offset2 < count; offset2 += 500) {
          const page = await db.prepare(base + " SELECT * FROM records" + filters.where + " ORDER BY " + filters.sort + " LIMIT 500 OFFSET ?").bind(...filters.values, offset2).all();
          rows2.push(...page.results);
        }
        const exportedOrders = JSON.stringify(rows2.filter((r) => r.record_type === "order").map((r) => r.order_no));
        await db.batch([
          audit(db, actor, { action: "orders_exported", note: JSON.stringify({ filters: [...url.searchParams], count: rows2.length }) }),
          db.prepare(`INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,created_at)
            SELECT order_no,thread_id,lower(email),?,'order_exported',? FROM shop_orders
            WHERE order_no IN (SELECT value FROM json_each(?))`).bind(actor.email, Date.now(), exportedOrders)
        ]);
        const zh = url.searchParams.get("lang") === "zh-CN";
        const columns = zh ? ["\u8BA2\u5355", "\u5BA2\u6237", "\u65E5\u671F", "\u603B\u989D\uFF08USD\uFF09", "\u62A5\u4EF7", "\u4ED8\u6B3E", "\u6587\u4EF6", "\u751F\u4EA7", "\u7269\u6D41", "\u5BA2\u6237\u90AE\u7BB1", "\u6536\u8D27\u56FD\u5BB6", "\u6B3E\u5F0F\u6570\u91CF\u660E\u7EC6"] : ["Order", "Customer", "Date", "Total (USD)", "Quotation", "Payment", "Files", "Production", "Shipping", "Customer email", "Shipping country", "Design quantities"];
        return new Response(spreadsheet(columns, rows2.map((r) => [
          r.order_no,
          r.name,
          new Date(Number(r.created_at)).toLocaleString(zh ? "zh-CN" : "en-US", { timeZone }),
          Number(r.total),
          ...fields.map((f2) => display(r[f2], zh ? "zh-CN" : "en")),
          r.email,
          r.country,
          exportDesigns(r, zh)
        ])), {
          headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": 'attachment; filename="lacquera-orders.xlsx"', "Cache-Control": "no-store, private" }
        });
      }
      const offset = integer(url.searchParams.get("offset"), 1e6);
      const rows = await db.prepare(base + " SELECT * FROM records" + filters.where + " ORDER BY " + filters.sort + " LIMIT 50 OFFSET ?").bind(...filters.values, offset).all();
      return json3({ orders: rows.results, summary, offset });
    }
    const orderMatch = route.match(/^orders\/([\w-]+)(?:\/(status|note|amount))?$/);
    if (orderMatch) {
      const order = await db.prepare(selectOrders() + " WHERE o.order_no=?").bind(orderMatch[1]).first();
      if (!order) throw new PanelError(404, "Order not found.");
      if (!orderMatch[2] && request.method === "GET") {
        const logs = await db.prepare("SELECT * FROM admin_audit WHERE order_no=? OR (thread_id=? AND order_no IS NULL) ORDER BY id").bind(order.order_no, order.thread_id).all();
        const brief = await db.prepare("SELECT context FROM chat_threads WHERE id=?").bind(order.thread_id).first();
        const oldNote = await db.prepare("SELECT note,updated_by,updated_at FROM admin_order_notes WHERE order_no=?").bind(order.order_no).first();
        return json3({ order, logs: logs.results, context: brief?.context || "", previousNote: oldNote, role: actor.role || "admin" });
      }
      if (request.method !== "POST") throw new PanelError(405, "Method not allowed.");
      const data = await input(request), note = string(data.note), files = attachments(data.attachments);
      if (orderMatch[2] === "note") {
        if (!note && files === "[]") throw new PanelError(400, "Write a note or attach a file.");
        await audit(db, actor, { order, action: "private_note", note, files }).run();
        return json3({ ok: true });
      }
      if (data.confirmed !== true) throw new PanelError(400, "Confirm this change before saving.");
      if (orderMatch[2] === "amount") {
        const amount = string(data.amount, 20, true);
        if (!/^(?:0|[1-9]\d{0,6})(?:\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) throw new PanelError(400, "Enter a valid USD amount with at most two decimal places.");
        if (order.paid_at) throw new PanelError(409, "Paid order amounts cannot be changed.");
        if (Number(data.previous) !== Number(order.total)) throw new PanelError(409, "The order changed; refresh before saving.");
        const result2 = await db.batch([
          db.prepare("UPDATE shop_orders SET total=?,updated_at=? WHERE order_no=? AND total=? AND paid_at IS NULL").bind(Number(amount), Date.now(), order.order_no, order.total),
          db.prepare("INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,private_note,created_at) SELECT ?,?,?,?,'amount_change_note',?,? WHERE changes()>0").bind(order.order_no, order.thread_id, order.email, actor.email, note, Date.now())
        ]);
        if (!result2[0].meta.changes) throw new PanelError(409, "The order changed; refresh before saving.");
        return json3({ ok: true });
      }
      const field = string(data.field, 40, true);
      if (!fields.includes(field) || !statuses[field].includes(String(data.value))) throw new PanelError(400, "Invalid order status.");
      const value = string(data.value, 40, true), key = field;
      if (data.previous !== order[key]) throw new PanelError(409, "The order changed; refresh before saving.");
      if (field === "payment_status" && value === "paid" && data.independentlyVerified !== true) throw new PanelError(400, "Independently verify payment before marking it paid.");
      if (field === "payment_status" && order.paid_at && value !== "paid") throw new PanelError(409, "Recorded payments cannot be removed here.");
      if (field === "production_status" && value === "in_production" && (!order.paid_at || !order.approved_at)) throw new PanelError(409, "Production requires recorded payment and customer proof approval.");
      const now = Date.now();
      const statements = [
        db.prepare(`INSERT OR IGNORE INTO admin_order_state VALUES(?,?,?,?,?,?,?,?)`).bind(order.order_no, ...fields.map((f2) => order[f2]), actor.email, now),
        db.prepare(`UPDATE admin_order_state SET ${key}=?,updated_by=?,updated_at=? WHERE order_no=? AND ${key}=?`).bind(value, actor.email, now, order.order_no, order[key]),
        db.prepare("INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,status_field,status_before,status_after,private_note,created_at) SELECT ?,?,?,?,'status_changed',?,?,?,?,? WHERE changes()>0").bind(order.order_no, order.thread_id, order.email, actor.email, key, order[key], value, note, now)
      ];
      if (field === "payment_status" && value === "paid") statements.push(db.prepare("UPDATE shop_orders SET paid_at=?,paid_by=?,updated_at=? WHERE order_no=? AND paid_at IS NULL AND EXISTS(SELECT 1 FROM admin_order_state WHERE order_no=? AND payment_status='paid')").bind(now, actor.email, now, order.order_no, order.order_no));
      const result = await db.batch(statements);
      if (!result[1].meta.changes) throw new PanelError(409, "The order changed; refresh before saving.");
      return json3({ ok: true });
    }
    if (route === "customers" && request.method === "GET" || route === "customers/export" && request.method === "POST") {
      const clauses = [], values = [], q = string(url.searchParams.get("q") || "", 100);
      if (q) {
        clauses.push("instr(lower(name||' '||company||' '||email),lower(?))>0");
        values.push(q);
      }
      for (const [field, legal] of [["source", sources], ["type", types], ["follow_up", followUps], ["country", null]]) {
        const value = string(url.searchParams.get(field) || "", 100);
        if (value) {
          if (legal && !legal.includes(value)) throw new PanelError(400, "Invalid customer filter.");
          clauses.push(field + "=?");
          values.push(value);
        }
      }
      const where = clauses.length ? " WHERE " + clauses.join(" AND ") : "";
      const count = await db.prepare(contactQuery + " SELECT count(*) total FROM customers" + where).bind(...values).first();
      const total = Number(count?.total || 0), offset = integer(url.searchParams.get("offset"), 1e6);
      if (route.endsWith("/export") && total > 1e4) throw new PanelError(413, "Too many records to export. Narrow the filters.");
      const customers = [];
      const limit2 = route.endsWith("/export") ? total : 50;
      for (let start = route.endsWith("/export") ? 0 : offset; start < (route.endsWith("/export") ? total : offset + 1); start += 500) {
        customers.push(...(await db.prepare(contactQuery + " SELECT * FROM customers" + where + " ORDER BY name,email LIMIT ? OFFSET ?").bind(...values, Math.min(limit2, 500), start).all()).results);
      }
      if (route.endsWith("/export")) {
        await audit(db, actor, { action: "customers_exported", note: JSON.stringify({ filters: [...url.searchParams], count: customers.length }) }).run();
        const locale = url.searchParams.get("lang") === "zh-CN" ? "zh-CN" : "en";
        const headers2 = locale === "zh-CN" ? ["\u59D3\u540D", "\u516C\u53F8", "\u90AE\u7BB1", "\u56FD\u5BB6", "\u6765\u6E90", "\u7C7B\u578B", "\u8DDF\u8FDB\u72B6\u6001", "\u8BA2\u5355\u6570", "\u5DF2\u4ED8\u91D1\u989D\uFF08USD\uFF09"] : ["Name", "Company", "Email", "Country", "Source", "Type", "Follow-up", "Orders", "Paid total (USD)"];
        return new Response(spreadsheet(headers2, customers.map((c2) => [c2.name, c2.company, c2.email, c2.country, display(c2.source, locale), display(c2.type, locale), display(c2.follow_up, locale), c2.orders, c2.spent])), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": 'attachment; filename="lacquera-customers.xlsx"', "Cache-Control": "no-store, private" } });
      }
      const countries = await db.prepare(contactQuery + " SELECT DISTINCT country FROM customers WHERE country!='' ORDER BY country").all();
      return json3({ customers, total, countries: countries.results });
    }
    if (route === "customer" && request.method === "GET") {
      const email2 = string(url.searchParams.get("email"), 160, true).toLowerCase();
      const customer = await db.prepare(contactQuery + " SELECT * FROM customers WHERE email=?").bind(email2).first();
      if (!customer) throw new PanelError(404, "Customer not found.");
      const orders = await db.prepare(selectOrders() + " WHERE lower(o.email)=? ORDER BY o.created_at DESC LIMIT 50 OFFSET ?").bind(email2, integer(url.searchParams.get("offset"), 1e6)).all();
      const threads = await db.prepare("SELECT id,subject,created_at,status FROM chat_threads WHERE lower(email)=? ORDER BY created_at DESC LIMIT 100").bind(email2).all();
      const notes = await db.prepare("SELECT * FROM admin_audit WHERE customer_email=? ORDER BY id").bind(email2).all();
      return json3({ customer, orders: orders.results, threads: threads.results, notes: notes.results });
    }
    if (route === "customer" && request.method === "POST") {
      const data = await input(request), email2 = string(data.email, 160, true).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email2)) throw new PanelError(400, "Please enter a valid email address.");
      const previous = await db.prepare(contactQuery + " SELECT * FROM customers WHERE email=?").bind(email2).first();
      if (data.action === "note") {
        if (!previous) throw new PanelError(404, "Customer not found.");
        await audit(db, actor, { email: email2, action: "customer_note", note: string(data.note, 2e3, true) }).run();
      } else {
        const follow = string(data.follow_up || previous?.follow_up || "to_contact", 40), source = string(data.source || previous?.source || "website", 40), type = string(data.type || previous?.type || "lead", 40);
        if (!followUps.includes(follow) || !sources.includes(source) || !types.includes(type)) throw new PanelError(400, "Invalid customer filter.");
        await db.batch([
          db.prepare("INSERT INTO admin_contacts(email,name,company,country,source,type,follow_up,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET name=excluded.name,company=excluded.company,country=excluded.country,source=excluded.source,type=excluded.type,follow_up=excluded.follow_up,updated_at=excluded.updated_at").bind(email2, string(data.name ?? previous?.name, 200), string(data.company ?? previous?.company, 200), string(data.country ?? previous?.country, 100), source, type, follow, Date.now()),
          audit(db, actor, { email: email2, action: previous ? "customer_updated" : "customer_created", before: String(previous?.follow_up || ""), after: follow, note: string(data.note) })
        ]);
      }
      return json3({ ok: true });
    }
    const threadMatch = route.match(/^threads\/([\w-]+)(?:\/(note|classify))?$/);
    if (threadMatch) {
      const thread2 = await db.prepare("SELECT id,name,email,subject,status FROM chat_threads WHERE id=?").bind(threadMatch[1]).first();
      if (!thread2) throw new PanelError(404, "Conversation not found.");
      if (request.method === "GET" && !threadMatch[2]) {
        const orders = await db.prepare(selectOrders() + " WHERE o.thread_id=? ORDER BY o.created_at DESC").bind(thread2.id).all();
        const notes = await db.prepare("SELECT * FROM admin_audit WHERE thread_id=? ORDER BY id").bind(thread2.id).all();
        const customer = thread2.email ? await db.prepare(contactQuery + " SELECT * FROM customers WHERE email=?").bind(String(thread2.email).toLowerCase()).first() : null;
        return json3({ orders: orders.results, notes: notes.results, customer });
      }
      if (request.method === "POST" && threadMatch[2]) {
        const data = await input(request), note = string(data.note), files = attachments(data.attachments);
        if (threadMatch[2] === "note") {
          if (!note && files === "[]") throw new PanelError(400, "Write a note or attach a file.");
          await audit(db, actor, { thread: String(thread2.id), email: String(thread2.email), action: "private_note", note, files }).run();
        } else {
          const kind = string(data.kind, 10, true);
          if (!["quote", "sample"].includes(kind)) throw new PanelError(400, "Invalid request type.");
          const previous = await db.prepare("SELECT kind FROM studio_request_workflows WHERE thread_id=?").bind(thread2.id).first();
          if (previous && previous.kind !== kind) throw new PanelError(409, "This request already has a different workflow.");
          await db.batch([
            db.prepare("INSERT OR IGNORE INTO studio_request_workflows(thread_id,kind) VALUES(?,?)").bind(thread2.id, kind),
            audit(db, actor, { thread: String(thread2.id), email: String(thread2.email), action: kind === "quote" ? "added_to_quote" : "added_to_sample" })
          ]);
        }
        return json3({ ok: true });
      }
    }
    const sharedUpload = route.match(/^threads\/([\w-]+)\/file$/);
    if ((route === "files" || sharedUpload) && request.method === "POST") {
      if (sharedUpload && !await db.prepare("SELECT id FROM chat_threads WHERE id=?").bind(sharedUpload[1]).first()) throw new PanelError(404, "Conversation not found.");
      const length = Number(request.headers.get("content-length"));
      if (length > 4 * 1024 * 1024) throw new PanelError(413, "Each file must be 4 MB or smaller.");
      const reader = request.body?.getReader();
      if (!reader) throw new PanelError(400, "Select a file.");
      const parts = [];
      let size = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 4 * 1024 * 1024) {
          await reader.cancel();
          throw new PanelError(413, "Each file must be 4 MB or smaller.");
        }
        parts.push(value);
      }
      const bytes = new Uint8Array(size);
      let offset = 0;
      for (const p2 of parts) {
        bytes.set(p2, offset);
        offset += p2.length;
      }
      const name = string(url.searchParams.get("name"), 160, true), mime = await attachmentMime(name, bytes) || "application/octet-stream";
      const response = await uploadArtwork(new Request(request.url, { method: "POST", body: bytes }), db, mime);
      if (!response.ok) return response;
      const file = await response.json();
      if (sharedUpload) {
        await db.batch([
          db.prepare("INSERT INTO admin_shared_files(thread_id,file_id) VALUES(?,?)").bind(sharedUpload[1], file.id),
          audit(db, actor, { thread: sharedUpload[1], action: "shared_attachment_uploaded", files: JSON.stringify([{ url: "/api/studio/admin/media/" + file.id, name }]) })
        ]);
        return json3({ url: "/api/studio/threads/" + sharedUpload[1] + "/attachments/" + file.id, name }, 201);
      }
      await audit(db, actor, { action: "private_attachment_uploaded", files: JSON.stringify([{ url: "/api/studio/admin/panel/files/" + file.id, name }]) }).run();
      return json3({ url: "/api/studio/admin/panel/files/" + file.id, name }, 201);
    }
    const fileMatch = route.match(/^files\/([a-f0-9-]{36})$/);
    if (fileMatch && request.method === "GET") return mediaLibrary(db, fileMatch[1], url.searchParams.has("preview"));
    throw new PanelError(404, "Not found.");
  } catch (error) {
    if (error instanceof PanelError) return json3({ error: error.message }, error.status);
    console.error("Administrator panel request failed", error);
    return json3({ error: "Unable to complete this request. Please try again." }, 500);
  }
}
__name(handleAdminPanel, "handleAdminPanel");

// server/studio.ts
async function alertOwner(env, ctx, alert) {
  const job = notifyOwner(env, alert).catch(() => void 0);
  if (ctx) ctx.waitUntil(job);
  else await job;
}
__name(alertOwner, "alertOwner");
var ApiError = class extends Error {
  constructor(status, message2) {
    super(message2);
    this.status = status;
  }
  static {
    __name(this, "ApiError");
  }
};
var json4 = /* @__PURE__ */ __name((data, status = 200, extra = {}) => Response.json(data, { status, headers: { "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff", "Vary": "Cookie", ...extra } }), "json");
var hash = /* @__PURE__ */ __name(async (s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((n) => n.toString(16).padStart(2, "0")).join(""), "hash");
var str2 = /* @__PURE__ */ __name((v2, max, required = false) => {
  if (typeof v2 !== "string") v2 = "";
  const s = v2.trim();
  if (s.length > max || required && !s) throw new ApiError(400, `Please check the required fields and text length.`);
  return s;
}, "str");
var ident = /* @__PURE__ */ __name((v2) => {
  const s = str2(v2, 80, true);
  if (!/^[\w-]{8,80}$/.test(s)) throw new ApiError(400, "Invalid request identifier.");
  return s;
}, "ident");
var email = /* @__PURE__ */ __name((v2) => {
  const s = str2(v2, 160);
  if (s && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new ApiError(400, "Please enter a valid email address.");
  return s;
}, "email");
var defaults = { instagram: "https://www.instagram.com/lacquera_01/", x: "https://x.com/Satin_wg", xiaohongshu: "https://www.xiaohongshu.com/user/profile/60742a6100000000010026f2", facebook: "https://www.facebook.com/share/19Z6e3REoR/?mibextid=wwXIfr", telegram: "https://t.me/Satinoo1", xiaohongshuAccount: "49277060469", facebookAccount: "19283294757" };
async function body2(request, maxSize = 24e3) {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new ApiError(415, "Please send JSON.");
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, "Missing request.");
  let size = 0;
  const chunks = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maxSize) {
      await reader.cancel();
      throw new ApiError(413, "This message or its attachments are too large.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let pos = 0;
  for (const c2 of chunks) {
    bytes.set(c2, pos);
    pos += c2.length;
  }
  try {
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || typeof data !== "object" || Array.isArray(data)) throw Error();
    return data;
  } catch {
    throw new ApiError(400, "Invalid request.");
  }
}
__name(body2, "body");
async function rate2(db, key, max, window2) {
  const now = Date.now();
  const r = await db.prepare("INSERT INTO chat_rate_limits (key,count,reset_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at <= ? THEN 1 ELSE count+1 END, reset_at=CASE WHEN reset_at <= ? THEN excluded.reset_at ELSE reset_at END RETURNING count").bind(key, now + window2, now, now).first();
  if ((r?.count || 0) > max) throw new ApiError(429, "Please wait a moment before trying again.");
}
__name(rate2, "rate");
async function visitor2(request, db) {
  const cookies = request.headers.get("cookie") || "";
  const token = cookies.split(";").map((s) => s.trim()).find((s) => s.startsWith("lacquera_visitor="))?.slice(17);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return db.prepare("SELECT id FROM chat_visitors WHERE token_hash=?").bind(await hash(token)).first();
}
__name(visitor2, "visitor");
async function requireVisitor(request, db) {
  const v2 = await visitor2(request, db);
  if (!v2) throw new ApiError(401, "Open the chat again to start a secure conversation.");
  return v2;
}
__name(requireVisitor, "requireVisitor");
async function thread(db, id, v2) {
  const t = await db.prepare("SELECT * FROM chat_threads WHERE id=?" + (v2 ? " AND visitor_id=?" : "")).bind(...v2 ? [id, v2.id] : [id]).first();
  if (!t) throw new ApiError(404, "Conversation not found.");
  return t;
}
__name(thread, "thread");
async function publicSettings(db) {
  const rows = await db.prepare("SELECT key,value FROM studio_settings WHERE key IN ('available','last_online','social_instagram','social_x','social_xiaohongshu','social_facebook','social_telegram','away_message','contact_email','announcement','samples_enabled','free_shipping')").all();
  const values = Object.fromEntries(rows.results.map((r) => [r.key, r.value]));
  return { online: values.available === "true" && Number(values.last_online) > Date.now() - 65e3, available: values.available === "true", socials: { ...defaults, ...safeSocials(values) }, awayMessage: values.away_message || "Leave a message. We will reply here; add your email if you would like us to contact you there.", contactEmail: values.contact_email || "lacqueras@gmail.com", announcement: values.announcement || "", samplesEnabled: values.samples_enabled !== "false", freeShipping: values.free_shipping === void 0 ? settings_default.shipping.freeOver : values.free_shipping ? Number(values.free_shipping) : null };
}
__name(publicSettings, "publicSettings");
function safeSocials(values) {
  const out = {};
  for (const key of ["instagram", "x", "xiaohongshu", "facebook", "telegram"]) {
    const value = values["social_" + key];
    if (value && validSocial(key, value)) out[key] = value;
  }
  return out;
}
__name(safeSocials, "safeSocials");
function validSocial(key, value) {
  try {
    const u2 = new URL(value);
    const domains = { instagram: ["instagram.com", "www.instagram.com"], x: ["x.com", "www.x.com", "twitter.com", "www.twitter.com"], xiaohongshu: ["xiaohongshu.com", "www.xiaohongshu.com", "xhslink.com"], facebook: ["facebook.com", "www.facebook.com", "m.facebook.com", "fb.me"], telegram: ["t.me", "www.t.me", "telegram.me", "www.telegram.me"] };
    return u2.protocol === "https:" && !u2.username && !u2.password && domains[key]?.includes(u2.hostname);
  } catch {
    return false;
  }
}
__name(validSocial, "validSocial");
async function handleStudio(request, env, user = null, ctx) {
  try {
    const db = env.DB;
    if (!db) throw new ApiError(503, "The studio inbox is temporarily unavailable. Please use email or WhatsApp.");
    const url = new URL(request.url), path = url.pathname.replace(/^\/api\/studio\/?/, "").replace(/\/$/, "");
    if (!["GET", "POST"].includes(request.method)) throw new ApiError(405, "Method not allowed.");
    if (request.method === "POST") {
      const origin = request.headers.get("origin");
      if (origin !== url.origin) throw new ApiError(403, "Please send your message from the Lacquera website.");
      const ip = request.headers.get("cf-connecting-ip") || "local";
      await rate2(db, "ip:" + await hash(ip), 120, 6e4);
    }
    const transfer = path.match(/^artwork-transfer(?:\/([0-9a-f-]{36}))?$/);
    if (transfer && request.method === "POST") {
      if (!transfer[1]) await rate2(db, "artwork:" + await hash(request.headers.get("cf-connecting-ip") || "local"), 8, 36e5);
      return await artworkTransfer(request, db, transfer[1] || "");
    }
    if (path === "artwork" && request.method === "POST") {
      await rate2(db, "artwork:" + await hash(request.headers.get("cf-connecting-ip") || "local"), 8, 36e5);
      return await uploadArtwork(request, db);
    }
    if (path === "checkout-artwork" && request.method === "POST") {
      await rate2(db, "artwork:" + await hash(request.headers.get("cf-connecting-ip") || "local"), 8, 36e5);
      return await uploadCheckoutArtwork(request, db, env);
    }
    if (path === "settings" && request.method === "GET") return json4(await publicSettings(db));
    if (path === "pvc-quote" && request.method === "POST") {
      const data = await body2(request), record = await getPvcQuote(db, data.token);
      if (!record) throw new ApiError(404, "This PVC quote is invalid or has expired. Please contact the studio.");
      return json4({ sel: record.sel, expires: record.expires, quote: pricedPvcQuote(record) });
    }
    if (path === "product-quote" && request.method === "POST") {
      const data = await body2(request), record = await getProductQuote(db, data.token);
      if (!record) throw new ApiError(404, "This product quote is invalid or has expired. Please contact the studio.");
      return json4({ id: record.id, sel: record.sel, expires: record.expires, quote: pricedProductQuote(record) });
    }
    if (path.match(/^products(?:\/([^\/]+))?$/)) {
      const [, productId] = path.match(/^products(?:\/([^\/]+))?$/) || [];
      if (!productId) {
        const rows = await db.prepare("SELECT id,name,category,subcategory,description,min_order FROM products WHERE active=1 ORDER BY category,name").all();
        return json4({ products: rows.results }, 200, { "Cache-Control": "public, max-age=3600" });
      } else {
        const product = await db.prepare("SELECT id,name,category,subcategory,description,min_order FROM products WHERE id=?").bind(productId).first();
        if (!product) throw new ApiError(404, "Product not found.");
        const sizes = await db.prepare("SELECT id,size_mm,size_inch,base_price_usd FROM product_sizes WHERE product_id=? ORDER BY base_price_usd DESC").bind(productId).all();
        return json4({ product, sizes: sizes.results });
      }
    }
    if (path === "papers" && request.method === "GET") {
      const rows = await db.prepare("SELECT id,name,gsm,material_type,surface_finish,price_markup_percent FROM papers ORDER BY material_type,name").all();
      return json4({ papers: rows.results });
    }
    if (path === "finishes" && request.method === "GET") {
      const rows = await db.prepare("SELECT id,name,category,price_markup_percent,production_days FROM finishes ORDER BY category,name").all();
      return json4({ finishes: rows.results });
    }
    if (path.startsWith("admin/") && !user) throw new ApiError(401, "Administrator access is required.");
    if (path.startsWith("admin/") && user) {
      if (user.role === "readonly" && request.method !== "GET") throw new ApiError(403, "This account has read-only access.");
      await initializePanel(db);
      if(path==='admin/categories')return categoriesAction(request,db,{canWrite:user.role!=='readonly'});
      if(path==='admin/account-mail'&&request.method==='GET'){const rows=await db.prepare("SELECT * FROM (SELECT e.event_key,e.kind,e.status,e.attempts,e.created_at,e.sent_at,e.last_error,a.email FROM customer_lifecycle_outbox e JOIN customer_accounts a ON a.id=e.customer_id UNION ALL SELECT 'welcome:'||i.customer_id,'welcome','pending',0,i.created_at,NULL,'preparing_welcome',a.email FROM customer_welcome_intents i JOIN customer_accounts a ON a.id=i.customer_id WHERE NOT EXISTS(SELECT 1 FROM customer_lifecycle_outbox e WHERE e.event_key='welcome:'||i.customer_id)) ORDER BY created_at DESC LIMIT 50").all();return json4({events:rows.results});}
      if(path==='admin/account-mail'&&request.method==='POST'){const input=await body2(request);if(typeof input.eventKey!=='string'||input.eventKey.length>160)throw new ApiError(400,'Choose a saved email event.');try{const event=await db.prepare('SELECT event_key FROM customer_lifecycle_outbox WHERE event_key=?').bind(input.eventKey).first();return json4(!event&&input.eventKey.startsWith('welcome:')?await reconcileWelcome(request,env,input.eventKey.slice(8),{notify:queueAccountMail,retry:retryAccountMail}):await retryAccountMail(env,input.eventKey));}catch{throw new ApiError(503,'Account email retry is unavailable. Please try again.');}}
      const operation = await adminOrderActions(request,env,user,path,{readBody:body2,describe:operationDescribe,saveInbox:save});
      if(operation)return operation;
      if (path.startsWith("admin/panel/")) return handleAdminPanel(request, db, path, user);
    }
    const quoteThread = path.match(/^admin\/threads\/([\w-]+)\/product-quotes$/);
    if (quoteThread) {
      const t = await thread(db, ident(quoteThread[1]));
      try {
        if (request.method === "GET") {
          const history = await productQuoteHistory(db, t.id, url.searchParams.get("after") || "");
          return json4({ ...history, quotes: history.quotes.map((record2) => ({ ...record2, url: url.origin + "/checkout/#product-quote=" + record2.token })) });
        }
        const data = await body2(request);
        if (data.threadId !== t.id) throw new ApiError(409, "This conversation changed. Reopen the product quote.");
        const record = await createProductQuote(db, t.id, data.id, data.sel, data.amount, data.clientId);
        if (data.clientId !== void 0) await db.prepare(`INSERT OR IGNORE INTO admin_audit(thread_id,customer_email,operator,action,private_note,attachments,created_at,request_id)
       VALUES(?,?,?,'payment_link_created',?,?,?,?)`).bind(
          t.id,
          t.email.toLowerCase(),
          user.email,
          JSON.stringify({ product: record.id, sel: record.sel, cents: record.cents }),
          JSON.stringify([{ url: "/checkout/#product-quote=" + record.token, name: "Payment link" }]),
          record.created,
          "payment-link:" + t.id + ":" + data.clientId
        ).run();
        return json4({ url: url.origin + "/checkout/#product-quote=" + record.token, threadId: t.id, expires: record.expires, cents: record.cents }, 201);
      } catch (error) {
        if (error instanceof ProductQuoteError) throw new ApiError(error.status, error.message);
        throw error;
      }
    }
    if (path === "admin/pvc-quote" && request.method === "POST") {
      const data = await body2(request);
      let record;
      try {
        record = await createPvcQuote(db, data.sel, data.amount);
      } catch (error) {
        if (error instanceof Error && /^(Invalid PVC|Enter a|Choose a)/.test(error.message)) throw new ApiError(400, error.message);
        throw error;
      }
      return json4({ url: url.origin + "/checkout/#pvc-quote=" + record.token, expires: record.expires }, 201);
    }
    if (request.method === "GET" && /^admin\/media(?:\/[a-f0-9-]{36})?$/.test(path)) return await mediaLibrary(db, path.split("/")[2] || "", url.searchParams.has("preview"));
    if (path.startsWith("admin/workflows")) return await handleStudioWorkflows(request, db, path);
    if (path === "session" && request.method === "POST") {
      const v2 = await visitor2(request, db);
      if (v2) return json4({ ready: true });
      await rate2(db, "sessions:" + await hash(request.headers.get("cf-connecting-ip") || "local"), 20, 36e5);
      const token = Array.from(crypto.getRandomValues(new Uint8Array(32))).map((n) => n.toString(16).padStart(2, "0")).join("");
      await db.prepare("INSERT INTO chat_visitors (id,token_hash,created_at) VALUES (?,?,?)").bind(crypto.randomUUID(), await hash(token), Date.now()).run();
      const secure = url.protocol === "https:" ? "; Secure" : "";
      return json4({ ready: true }, 200, { "Set-Cookie": `lacquera_visitor=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000${secure}` });
    }
    if (path === "threads" && request.method === "GET") {
      const v2 = await visitor2(request, db);
      if (!v2) return json4({ threads: [] });
      const rows = await db.prepare("SELECT t.id,t.name,t.subject,t.status,t.updated_at,(SELECT body FROM chat_messages m WHERE m.thread_id=t.id ORDER BY m.id DESC LIMIT 1) last_message,(SELECT count(*) FROM chat_messages m WHERE m.thread_id=t.id AND m.sender='studio' AND m.id>t.visitor_seen_id) unread FROM chat_threads t WHERE visitor_id=? ORDER BY updated_at DESC LIMIT 30").bind(v2.id).all();
      return json4({ threads: rows.results });
    }
    const sharedFile = path.match(/^threads\/([\w-]+)\/attachments\/([a-f0-9-]{36})$/);
    if (sharedFile && request.method === "GET") {
      await thread(db, sharedFile[1], user ? void 0 : await requireVisitor(request, db));
      await initializePanel(db);
      const linked = await db.prepare("SELECT file_id FROM admin_shared_files WHERE thread_id=? AND file_id=?").bind(sharedFile[1], sharedFile[2]).first();
      if (!linked) throw new ApiError(404, "File not found.");
      return mediaLibrary(db, sharedFile[2], url.searchParams.has("preview"));
    }
    if (path === "threads" && request.method === "POST") {
      const v2 = await requireVisitor(request, db), b2 = await body2(request), name = str2(b2.name, 100, true), address = email(b2.email), subject = str2(b2.subject, 120) || "A new project", context = str2(b2.context, 12e3), message2 = str2(b2.message, 2e3, true), clientId = ident(b2.clientId);
      const existing = await db.prepare("SELECT id FROM chat_threads WHERE visitor_id=? AND request_key=?").bind(v2.id, clientId).first();
      if (existing) return json4({ id: existing.id });
      if (["Free Sample Kit request", "Material sample request"].includes(subject) && !(await publicSettings(db)).samplesEnabled) throw new ApiError(403, "Sample requests are currently unavailable. Please contact the studio.");
      await rate2(db, "threads:" + v2.id, 10, 864e5);
      const id = crypto.randomUUID(), now = Date.now();
      const customer = env.CUSTOMER_ACCOUNTS_ENABLED === "true" && env.CUSTOMER_EMAIL_FROM && env.RESEND_API_KEY ? await customerIdentity(request, db) : null;
      await db.batch([db.prepare("INSERT INTO chat_threads (id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key) VALUES (?,?,?,?,?,?,'open',?,?,?)").bind(id, v2.id, name, address, subject, context, now, now, clientId), db.prepare("INSERT INTO chat_messages (thread_id,sender,body,created_at,client_id) VALUES (?,'visitor',?,?,?)").bind(id, message2, now, clientId), ...customer ? [db.prepare("INSERT INTO customer_request_links(thread_id,customer_id,linked_at) VALUES(?,?,?)").bind(id, customer.id, now)] : []]);
      await alertOwner(env, ctx, { kind: "inquiry", name, email: address, subject, message: message2, context });
      return json4({ id }, 201);
    }
    const guestMatch = path.match(/^threads\/([\w-]+)(?:\/(messages|read|proof-approve))?$/);
    if (guestMatch) {
      const v2 = await requireVisitor(request, db), t = await thread(db, guestMatch[1], v2);
      const action = guestMatch[2];
      if (request.method === "GET" && !action) {
        const rows = await db.prepare("SELECT id,sender,body,created_at FROM chat_messages WHERE thread_id=? ORDER BY id LIMIT 500").bind(t.id).all();
        const proof = await db.prepare("SELECT o.order_no,w.proof,w.proof_revision FROM shop_orders o JOIN studio_order_workflows w ON w.order_no=o.order_no WHERE o.thread_id=? AND o.status!='cancelled' AND w.stage='awaiting_customer'").bind(t.id).first();
        return json4({ thread: { id: t.id, name: t.name, email: t.email, subject: t.subject, context: t.context, status: t.status }, messages: rows.results, proof, ...await publicSettings(db) });
      }
      if (request.method === "POST" && action === "proof-approve") {
        const b2 = await body2(request), revision = ident(b2.revision), now = Date.now(), key = crypto.randomUUID();
        const count = await db.prepare("SELECT count(*) n FROM chat_messages WHERE thread_id=?").bind(t.id).first();
        if ((count?.n || 0) >= 500) throw new ApiError(409, "This conversation is full; please contact the studio.");
        const results = await db.batch([
          db.prepare("UPDATE studio_order_workflows SET stage='approved',approved_at=?,updated_at=? WHERE proof_revision=? AND stage='awaiting_customer' AND order_no IN (SELECT order_no FROM shop_orders WHERE thread_id=? AND status!='cancelled')").bind(now, now, revision, t.id),
          db.prepare("INSERT INTO chat_messages(thread_id,sender,body,created_at,client_id) SELECT ?,'visitor','I approve the current proof for production.',?,? WHERE changes()>0").bind(t.id, now, key),
          db.prepare("UPDATE chat_threads SET status='open',updated_at=? WHERE id=? AND EXISTS (SELECT 1 FROM chat_messages WHERE thread_id=? AND client_id=?)").bind(now, t.id, t.id, key)
        ]);
        if (!results[0].meta.changes || !results[1].meta.changes) throw new ApiError(409, "This proof has changed or was already approved. Please refresh the conversation.");
        return json4({ ok: true });
      }
      if (request.method === "POST" && action === "read") {
        const b2 = await body2(request), id = Number(b2.id);
        if (!Number.isSafeInteger(id) || id < 0) throw new ApiError(400, "Invalid message.");
        await db.prepare("UPDATE chat_threads SET visitor_seen_id=max(visitor_seen_id,?) WHERE id=?").bind(id, t.id).run();
        return json4({ ok: true });
      }
      if (request.method === "POST" && action === "messages") return await addMessage(request, db, t, "visitor", env, ctx);
    }
    if (path === "admin/threads" && request.method === "GET") {
      const q = (url.searchParams.get("q") || "").slice(0, 100), status = url.searchParams.get("status") || "open", before = Number(url.searchParams.get("before") || Number.MAX_SAFE_INTEGER), beforeId = url.searchParams.get("beforeId") || "~";
      const unreadOnly = url.searchParams.get("unread") === "1";
      const channel = url.searchParams.get("channel") || "all";
      if (!["all", "chat", "email", "unknown"].includes(channel) || !["open", "closed", "all"].includes(status) || !Number.isSafeInteger(before) || before < 0) throw new ApiError(400, "Invalid conversation filter.");
      const source = `WITH records AS (SELECT t.*,${channelSQL()} channel FROM chat_threads t)`;
      const rows = await db.prepare(source + " SELECT t.*,(SELECT body FROM chat_messages m WHERE m.thread_id=t.id ORDER BY m.id DESC LIMIT 1) last_message,(SELECT count(*) FROM chat_messages m WHERE m.thread_id=t.id AND m.sender='visitor' AND m.id>t.admin_seen_id) unread FROM records t WHERE (?='all' OR channel=?) AND (?='all' OR status=?) AND (?='' OR instr(lower(name||' '||email||' '||subject),lower(?))>0) AND (?=0 OR EXISTS (SELECT 1 FROM chat_messages m WHERE m.thread_id=t.id AND m.sender='visitor' AND m.id>t.admin_seen_id)) AND (updated_at<? OR (updated_at=? AND id<?)) ORDER BY updated_at DESC,id DESC LIMIT 50").bind(channel, channel, status, status, q, q, unreadOnly ? 1 : 0, before, before, beforeId).all();
      const totals = await db.prepare(source + ` SELECT count(*) total,coalesce(sum(CASE WHEN status='open' THEN 1 ELSE 0 END),0) open,
     coalesce(sum((SELECT count(*) FROM chat_messages m WHERE m.thread_id=t.id AND m.sender='visitor' AND m.id>t.admin_seen_id)),0) unread
     FROM records t WHERE (?='all' OR channel=?) AND (?='' OR instr(lower(name||' '||email||' '||subject),lower(?))>0)`).bind(channel, channel, q, q).first();
      const channels = await db.prepare(source + ` SELECT channel,count(*) total,coalesce(sum((SELECT count(*) FROM chat_messages m WHERE m.thread_id=t.id AND m.sender='visitor' AND m.id>t.admin_seen_id)),0) unread FROM records t GROUP BY channel`).all();
      return json4({ threads: rows.results, totals, channels: channels.results });
    }
    if (path === "admin/email-status" && request.method === "GET") return inboxStatus(env);
    if (path === "admin/compose-email" && request.method === "POST") return sendInboxEmail(env, await body2(request, 1125e4));
    const adminMatch = path.match(/^admin\/threads\/([\w-]+)(?:\/(messages|read|status))?$/);
    if (adminMatch) {
      const t = await thread(db, adminMatch[1]), action = adminMatch[2];
      const channel = await messageChannel(db, t.id), expected = url.searchParams.get("channel");
      if (expected && expected !== channel) throw new ApiError(409, "This conversation belongs to a different channel.");
      if (request.method === "GET" && !action) {
        const rows = await db.prepare("SELECT id,sender,body,created_at FROM chat_messages WHERE thread_id=? ORDER BY id LIMIT 500").bind(t.id).all();
        return json4({ thread: { ...t, channel }, messages: rows.results });
      }
      if (request.method === "POST" && action === "messages") {
        if (channel !== "chat" && channel !== "email") throw new ApiError(409, "The conversation channel is unknown. Sending is disabled.");
        const data = await body2(request.clone(), channel === "email" ? 1125e4 : 16e3);
        const response = channel === "email" ? await sendInboxEmail(env, data, t) : await addMessage(request, db, t, "studio");
        if (response.ok && typeof data.message === "string") {
          const match2 = data.message.trim().match(/^https?:\/\/[^/\s]+\/checkout\/#product-quote=([a-f0-9]{64})$/);
          if (match2 && new URL(data.message.trim()).origin === url.origin) {
            const quote2 = await getProductQuote(db, match2[1]);
            if (quote2?.threadId === t.id) await db.prepare(`INSERT OR IGNORE INTO admin_audit(thread_id,customer_email,operator,action,attachments,created_at,request_id)
           VALUES(?,?,?,'payment_link_sent',?,?,?)`).bind(
              t.id,
              t.email.toLowerCase(),
              user.email,
              JSON.stringify([{ url: "/checkout/#product-quote=" + match2[1], name: "Payment link" }]),
              Date.now(),
              "payment-link-sent:" + t.id + ":" + data.clientId
            ).run();
          }
        }
        return response;
      }
      if (request.method === "POST" && action === "read") {
        const b2 = await body2(request), id = Number(b2.id);
        if (!Number.isSafeInteger(id) || id < 0) throw new ApiError(400, "Invalid message.");
        await db.prepare("UPDATE chat_threads SET admin_seen_id=max(admin_seen_id,?) WHERE id=?").bind(id, t.id).run();
        return json4({ ok: true });
      }
      if (request.method === "POST" && action === "status") {
        const b2 = await body2(request);
        if (!["open", "closed"].includes(String(b2.status))) throw new ApiError(400, "Invalid status.");
        await db.prepare("UPDATE chat_threads SET status=?,updated_at=? WHERE id=?").bind(b2.status, Date.now(), t.id).run();
        return json4({ ok: true });
      }
    }
    if (path === "sandbox-receipts" || path === "admin/sandbox-receipts") {
      await db.prepare("CREATE TABLE IF NOT EXISTS sandbox_receipts (id TEXT PRIMARY KEY, capture TEXT UNIQUE, amount TEXT NOT NULL, items TEXT NOT NULL, created INTEGER NOT NULL, verified INTEGER NOT NULL DEFAULT 0)").run();
      if (path === "admin/sandbox-receipts" && request.method === "GET") {
        await db.prepare("INSERT OR IGNORE INTO sandbox_receipts VALUES(?,?,?,?,?,1)").bind("SB-7NE149812K0287142", "7NE149812K0287142", "109.74", "", 1796108355e3).run();
        const rows = await db.prepare("SELECT capture,amount,items,created,verified FROM sandbox_receipts WHERE capture IS NOT NULL ORDER BY created DESC LIMIT 100").all();
        return json4({ orders: rows.results });
      }
      if (path === "sandbox-receipts" && request.method === "POST") {
        const data = await body2(request);
        if (data.action === "start") {
          const amount = String(data.amount);
          if (!/^\d{1,8}\.\d{2}$/.test(amount) || Number(amount) <= 0) throw new ApiError(400, "Invalid test amount.");
          const id2 = crypto.randomUUID();
          const artwork = Array.isArray(data.artwork) ? data.artwork.filter((a3) => a3 && typeof a3.link === "string" && /^https:\/\/lacqueras\.com\/api\/studio\/admin\/media\/[a-f0-9-]{36}$/.test(a3.link)).map((a3) => ({ link: a3.link, name: String(a3.name || "Uploaded artwork").slice(0, 200) })) : [];
          if (data.artworkFiles) {
            if (typeof data.artworkFiles !== "object" || Array.isArray(data.artworkFiles)) throw new ApiError(400, "Invalid artwork uploads.");
            const tokens = data.artworkFiles;
            if (!tokens.front) throw new ApiError(400, "Upload your front artwork before ordering.");
            for (const side of ["front", "back"]) {
              if (!tokens[side]) continue;
              let file;
              try {
                file = await checkoutArtwork(tokens[side], db, env);
              } catch {
                throw new ApiError(503, "Artwork verification is temporarily unavailable.");
              }
              if (!file) throw new ApiError(400, "An artwork upload is invalid or expired. Please upload it again.");
              artwork.push({ link: url.origin + "/api/studio/admin/media/" + file.id, name: (side === "front" ? "Front: " : "Back: ") + file.name });
            }
          }
          const notes = str2(data.artworkNotes, 1500), summary = str2(data.items, 2e3) + (notes ? " \xB7 Artwork notes: " + notes : "");
          const receiptItems = artwork.length ? JSON.stringify({ summary, artwork }) : summary;
          await db.prepare("INSERT INTO sandbox_receipts(id,amount,items,created) VALUES(?,?,?,?)").bind(id2, amount, receiptItems, Date.now()).run();
          return json4({ id: id2 });
        }
        const capture = String(data.capture), id = String(data.id);
        if (!/^[A-Z0-9]{17}$/.test(capture) || !/^[-0-9a-f]{36}$/.test(id)) throw new ApiError(400, "Invalid test receipt.");
        const result = await db.prepare("UPDATE sandbox_receipts SET capture=? WHERE id=? AND (capture IS NULL OR capture=?)").bind(capture, id, capture).run();
        if (!result.meta.changes) throw new ApiError(409, "Unknown test checkout.");
        return json4({ ok: true });
      }
    }
    if (path === "admin/paypal-sandbox" && request.method === "POST") return await sandboxTest(request, await body2(request));
    if (path === "admin/smtp") return smtpSettings(env, request.method === "POST" ? await body2(request) : void 0);
    if (path === "admin/freight-estimate" && request.method === "POST") {
      const data = await body2(request), country = String(data.country || "").trim().toUpperCase(), weight = Number(data.weight);
      if (!/^[A-Z]{2}$/.test(country) || !Number.isInteger(weight) || weight <= 0 || weight >= 1e6) throw new ApiError(400, "Enter a two-letter country code and packed weight in grams.");
      const parcel = { country_code: country, weight: String(weight), cargocode: "P", recipient_post_code: str2(data.postcode, 32) };
      const dimensions = ["length", "width", "height"];
      if (dimensions.some((k) => data[k])) for (const k of dimensions) {
        const value = Number(data[k]);
        if (!(value > 0 && value < 1e3)) throw new ApiError(400, "Enter all three parcel dimensions in centimetres.");
        parcel[k] = value.toFixed(2);
      }
      let rates;
      try {
        rates = await estimateFreight(env, parcel);
      } catch {
        throw new ApiError(502, "4PX could not quote this parcel. Check the address and freight API permissions.");
      }
      if (!rates) throw new ApiError(409, "Save your 4PX credentials first.");
      return json4({ rates });
    }
    if (path === "admin/shipping-test" && request.method === "POST") {
      const tracking = String((await body2(request)).tracking || "").trim();
      if (!tracking || tracking.length > 50 || /^DEMO-/i.test(tracking)) throw new ApiError(400, "Enter a real 4PX tracking number (up to 50 characters).");
      let events;
      try {
        events = await fourPxEvents(env, tracking);
      } catch (e) {
        if (e instanceof NoFourPxTracking) throw new ApiError(404, "4PX returned no tracking history for this number (AT014002). Try a shipment with a known carrier scan.");
        throw new ApiError(502, "Lookup unsuccessful. Check the tracking number, saved credentials and tracking API permission, then try again.");
      }
      if (!events) throw new ApiError(409, "Save 4PX credentials before testing.");
      return json4({ scans: events.length });
    }
    if (path === "admin/shipping-settings") {
      if (request.method === "POST") {
        const data = await body2(request);
        if (typeof data.enabled !== "boolean") throw new ApiError(400, "Choose a tracking setting.");
        const statements = [db.prepare("INSERT OR REPLACE INTO studio_settings(key,value) VALUES('4px_tracking',?)").bind(String(data.enabled))];
        const appKey = String(data.appKey || "").trim(), secret = String(data.secret || "").trim();
        const current = await fourPxBinding(env);
        if (secret) {
          if (!appKey || appKey.length > 256 || secret.length > 512) throw new ApiError(400, "Enter your 4PX app key and secret.");
          statements.push(await saveFourPx(env, appKey, secret));
        } else if (appKey !== (current?.appKey || "")) throw new ApiError(400, "Enter the secret for this app key.");
        await db.batch(statements);
      }
      const row = await db.prepare("SELECT value FROM studio_settings WHERE key='4px_tracking'").first();
      const saved = await fourPxBinding(env);
      return json4({ enabled: row?.value !== "false", appKey: saved?.appKey || "", configured: !!saved });
    }
    const inspectOrder = path.match(/^admin\/payment-status\/(LQ-[0-9]{6}-[0-9A-F]{6})$/);
    if (inspectOrder && request.method === "GET") return inspectPayPalOrder(env, inspectOrder[1]);
    if (path === "admin/payment-log" && request.method === "GET") return json4({ events: await paymentLog(db) });
    if (path === "admin/payment-settings") return await paymentSettings(request, env, request.method === "POST" ? await body2(request) : void 0);
    if (path === "admin/presence" && request.method === "POST") {
      const b2 = await body2(request);
      const online = b2.available === true;
      await db.batch([db.prepare("INSERT INTO studio_settings(key,value) VALUES('available',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(online)), db.prepare("INSERT INTO studio_settings(key,value) VALUES('last_online',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(Date.now()))]);
      return json4({ online });
    }
    if (path === "admin/settings" && request.method === "GET") {
      const values = await publicSettings(db);
      const quick = await db.prepare("SELECT value FROM studio_settings WHERE key='quick_reply'").first();
      const shop=await db.prepare("SELECT value FROM studio_settings WHERE key='shop_all_url'").first();
      return json4({ ...values, quickReply: quick?.value || "",shopAllUrl:shop?.value||'https://lacqueras.com/products/' });
    }
    if (path === "admin/settings" && request.method === "POST") {
      const b2 = await body2(request), statements = [];
      if(b2.shopAllUrl!==undefined){let u;try{u=new URL(b2.shopAllUrl);}catch{throw new ApiError(400,'Choose a valid website URL.');}if(u.origin!=='https://lacqueras.com'||!u.pathname.startsWith('/products/')||u.username||u.password)throw new ApiError(400,'Use the Lacquera All products URL.');statements.push(db.prepare("INSERT INTO studio_settings(key,value) VALUES('shop_all_url',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(u.href));}
      for (const key of ["instagram", "x", "xiaohongshu", "facebook", "telegram"]) {
        if (b2[key] === void 0) continue;
        const v2 = str2(b2[key], 500);
        if (v2 && !validSocial(key, v2)) throw new ApiError(400, "Please use a valid HTTPS profile link for " + key + ".");
        statements.push(db.prepare("INSERT INTO studio_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind("social_" + key, v2));
      }
      if (b2.awayMessage !== void 0) statements.push(db.prepare("INSERT INTO studio_settings(key,value) VALUES('away_message',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(str2(b2.awayMessage, 400, true)));
      if (b2.contactEmail !== void 0) {
        const value = email(b2.contactEmail);
        if (!value) throw new ApiError(400, "Enter a contact email.");
        statements.push(db.prepare("INSERT INTO studio_settings(key,value) VALUES('contact_email',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(value));
      }
      for (const [field, key, max] of [["announcement", "announcement", 300], ["quickReply", "quick_reply", 2e3]]) if (b2[field] !== void 0) statements.push(db.prepare("INSERT INTO studio_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(key, str2(b2[field], max)));
      for (const [field, key] of [["samplesEnabled", "samples_enabled"], ["available", "available"]]) if (b2[field] !== void 0) {
        if (typeof b2[field] !== "boolean") throw new ApiError(400, "Invalid setting.");
        statements.push(db.prepare("INSERT INTO studio_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(key, String(b2[field])));
      }
      if (b2.freeShipping !== void 0) {
        const value = str2(b2.freeShipping, 20);
        if (value && !/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(value)) throw new ApiError(400, "Enter a valid free shipping threshold.");
        if (value && Number(value) <= 0) throw new ApiError(400, "Free shipping threshold must be greater than zero.");
        statements.push(db.prepare("INSERT INTO studio_settings(key,value) VALUES('free_shipping',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(value));
      }
      if (statements.length) await db.batch(statements);
      return json4({ ok: true });
    }
    if (path.match(/^admin\/products/)) {
      const productMatch = path.match(/^admin\/products(?:\/([^\/]+))?(?:\/([^\/]+))?$/);
      const [, productId, action] = productMatch || [];
      if (!productId && request.method === "GET") {
        const rows = await db.prepare("SELECT p.*,(SELECT count(*) FROM product_sizes WHERE product_id=p.id) size_count FROM products p WHERE active=1 ORDER BY category,name").all();
        return json4({ products: rows.results });
      }
      if (!productId && request.method === "POST") {
        const b2 = await body2(request);
        const id = str2(b2.id, 50, true);
        const name = str2(b2.name, 200, true);
        const category = str2(b2.category, 100, true);
        const subcategory = str2(b2.subcategory, 100) || null;
        const description = str2(b2.description, 2e3) || null;
        const minOrder = Number(b2.minOrder) || 50;
        const now = Date.now();
        await db.prepare("INSERT INTO products(id,name,category,subcategory,description,min_order,recommended_order,active,created_at,updated_at) VALUES(?,?,?,?,?,?,?,1,?,?)").bind(id, name, category, subcategory, description, minOrder, minOrder * 2, now, now).run();
        return json4({ ok: true, id }, 201);
      }
      if (productId && !action && request.method === "GET") {
        const product = await db.prepare("SELECT * FROM products WHERE id=?").bind(productId).first();
        if (!product) throw new ApiError(404, "Product not found.");
        const sizes = await db.prepare("SELECT * FROM product_sizes WHERE product_id=? ORDER BY base_price_usd DESC").bind(productId).all();
        return json4({ product, sizes: sizes.results });
      }
      if (productId && !action && request.method === "POST") {
        const b2 = await body2(request);
        const name = b2.name !== void 0 ? str2(b2.name, 200, true) : void 0;
        const category = b2.category !== void 0 ? str2(b2.category, 100, true) : void 0;
        const subcategory = b2.subcategory !== void 0 ? str2(b2.subcategory, 100) : void 0;
        const description = b2.description !== void 0 ? str2(b2.description, 2e3) : void 0;
        const minOrder = b2.minOrder !== void 0 ? Number(b2.minOrder) : void 0;
        const active = b2.active !== void 0 ? Number(Boolean(b2.active)) : void 0;
        const updates = [], params = [];
        if (name !== void 0) {
          updates.push("name=?");
          params.push(name);
        }
        if (category !== void 0) {
          updates.push("category=?");
          params.push(category);
        }
        if (subcategory !== void 0) {
          updates.push("subcategory=?");
          params.push(subcategory);
        }
        if (description !== void 0) {
          updates.push("description=?");
          params.push(description);
        }
        if (minOrder !== void 0) {
          updates.push("min_order=?");
          params.push(minOrder);
        }
        if (active !== void 0) {
          updates.push("active=?");
          params.push(active);
        }
        if (updates.length) {
          updates.push("updated_at=?");
          params.push(Date.now());
          params.push(productId);
          await db.prepare(`UPDATE products SET ${updates.join(",")} WHERE id=?`).bind(...params).run();
        }
        return json4({ ok: true });
      }
      if (productId && action === "sizes") {
        if (request.method === "GET") {
          const sizes = await db.prepare("SELECT * FROM product_sizes WHERE product_id=? ORDER BY base_price_usd DESC").bind(productId).all();
          return json4({ sizes: sizes.results });
        }
        if (request.method === "POST") {
          const b2 = await body2(request);
          const sizeMm = str2(b2.size_mm, 50, true);
          const sizeInch = str2(b2.size_inch, 50) || null;
          const basePrice = Number(b2.base_price_usd) || 0;
          const now = Date.now();
          await db.prepare("INSERT INTO product_sizes(product_id,size_mm,size_inch,base_price_usd,created_at) VALUES(?,?,?,?,?)").bind(productId, sizeMm, sizeInch, basePrice, now).run();
          return json4({ ok: true }, 201);
        }
      }
    }
    if (path.match(/^admin\/papers/)) {
      if (path === "admin/papers" && request.method === "GET") {
        const rows = await db.prepare("SELECT * FROM papers WHERE 1=1 ORDER BY material_type,name").all();
        return json4({ papers: rows.results });
      }
      if (path === "admin/papers" && request.method === "POST") {
        const b2 = await body2(request);
        const id = str2(b2.id, 50, true);
        const name = str2(b2.name, 200, true);
        const gsm = Number(b2.gsm) || null;
        const markup = Number(b2.price_markup_percent) || 0;
        const now = Date.now();
        await db.prepare("INSERT INTO papers(id,name,gsm,material_type,surface_finish,price_markup_percent,notes,suitable_for,created_at) VALUES(?,?,?,?,?,?,?,?,?)").bind(id, name, gsm, str2(b2.material_type, 100) || null, str2(b2.surface_finish, 100) || null, markup, str2(b2.notes, 500) || null, str2(b2.suitable_for, 200) || null, now).run();
        return json4({ ok: true, id }, 201);
      }
    }
    if (path.match(/^admin\/finishes/)) {
      if (path === "admin/finishes" && request.method === "GET") {
        const rows = await db.prepare("SELECT * FROM finishes ORDER BY category,name").all();
        return json4({ finishes: rows.results });
      }
      if (path === "admin/finishes" && request.method === "POST") {
        const b2 = await body2(request);
        const id = str2(b2.id, 50, true);
        const name = str2(b2.name, 200, true);
        const category = str2(b2.category, 100, true);
        const markup = Number(b2.price_markup_percent) || 0;
        const days = Number(b2.production_days) || 2;
        const now = Date.now();
        await db.prepare("INSERT INTO finishes(id,name,description,category,price_markup_percent,production_days,notes,created_at) VALUES(?,?,?,?,?,?,?,?)").bind(id, name, str2(b2.description, 500) || null, category, markup, days, str2(b2.notes, 500) || null, now).run();
        return json4({ ok: true, id }, 201);
      }
    }
    if (path === "admin/order-search" && request.method === "GET") {
      const q = str2(url.searchParams.get("q") || "", 100), offset = Number(url.searchParams.get("offset") || 0);
      const status = str2(url.searchParams.get("status") || "", 40);
      if (!Number.isSafeInteger(offset) || offset < 0 || offset > 1e6) throw new ApiError(400, "Invalid page.");
      if (status && !["awaiting_payment", "proofing", "awaiting_customer", "approved", "production", "shipped", "cancelled", "sandbox"].includes(status)) throw new ApiError(400, "Invalid order status.");
      await db.prepare("CREATE TABLE IF NOT EXISTS sandbox_receipts (id TEXT PRIMARY KEY, capture TEXT UNIQUE, amount TEXT NOT NULL, items TEXT NOT NULL, created INTEGER NOT NULL, verified INTEGER NOT NULL DEFAULT 0)").run();
      const rows = await db.prepare("SELECT o.order_no AS order_no,o.name,o.email,o.items,o.total,o.status,o.paid_at,o.created_at AS created_at,o.thread_id,coalesce(n.note,'') note,coalesce(w.stage,'proofing') stage,w.proof,w.approved_at,w.carrier,w.tracking,0 sandbox,0 verified FROM shop_orders o LEFT JOIN admin_order_notes n ON n.order_no=o.order_no LEFT JOIN studio_order_workflows w ON w.order_no=o.order_no WHERE (?='' OR instr(lower(o.order_no||' '||o.name||' '||o.email||' '||o.items),lower(?))>0) AND (?='' OR (?='awaiting_payment' AND o.status='awaiting_payment' AND o.paid_at IS NULL) OR (?='cancelled' AND o.status='cancelled') OR (o.status!='cancelled' AND coalesce(w.stage,'proofing')=? AND ? NOT IN ('awaiting_payment','cancelled'))) UNION ALL SELECT 'SB-'||capture,'','',items,CAST(amount AS REAL),'sandbox',NULL,created,NULL,'','sandbox',NULL,NULL,NULL,NULL,1,verified FROM sandbox_receipts WHERE capture IS NOT NULL AND ? IN ('','sandbox') AND (?='' OR instr(lower('sandbox SB-'||capture||' '||items),lower(?))>0) ORDER BY created_at DESC,order_no DESC LIMIT 101 OFFSET ?").bind(q, q, status, status, status, status, status, status, q, q, offset).all();
      return json4({ orders: rows.results.slice(0, 100), hasMore: rows.results.length > 100 });
    }
    const noteMatch = path.match(/^admin\/order-note\/([\w-]+)$/);
    if (noteMatch && request.method === "POST") {
      const b2 = await body2(request), note = str2(b2.note, 2e3), orderNo = noteMatch[1];
      const order = await db.prepare("SELECT order_no FROM shop_orders WHERE order_no=?").bind(orderNo).first();
      if (!order) throw new ApiError(404, "Order not found.");
      await db.prepare("INSERT INTO admin_order_notes(order_no,note,updated_at,updated_by) VALUES(?,?,?,?) ON CONFLICT(order_no) DO UPDATE SET note=excluded.note,updated_at=excluded.updated_at,updated_by=excluded.updated_by").bind(orderNo, note, Date.now(), user.email).run();
      return json4({ ok: true });
    }
    if (path.match(/^admin\/orders/)) {
      if (path === "admin/orders" && request.method === "GET") {
        const before = Number(url.searchParams.get("before") || Number.MAX_SAFE_INTEGER);
        const rows = await db.prepare("SELECT order_no,name customer_name,email customer_email,items,total,status,paid_at,paid_by,created_at FROM shop_orders WHERE created_at<? ORDER BY created_at DESC LIMIT 100").bind(before).all();
        return json4({ orders: rows.results });
      }
      const paidMatch = path.match(/^admin\/orders\/([\w-]+)\/paid$/);
      if (paidMatch && request.method === "POST") {
        const orderNo = paidMatch[1];
        const o = await db.prepare("SELECT order_no,thread_id,name,email,total,paid_at,status FROM shop_orders WHERE order_no=?").bind(orderNo).first();
        if (!o) throw new ApiError(404, "Order not found.");
        if (o.paid_at) return json4({ ok: true, already: true, paid_at: o.paid_at });
        if (o.status === "cancelled") throw new ApiError(409, "This order is cancelled.");
        const now = Date.now();
        const results = await db.batch([
          db.prepare("UPDATE shop_orders SET status='paid',paid_at=?,paid_by=?,updated_at=? WHERE order_no=? AND paid_at IS NULL AND status!='cancelled'").bind(now, user.email, now, orderNo),
          db.prepare("INSERT OR IGNORE INTO chat_messages(thread_id,sender,body,created_at,client_id) SELECT ?,'studio',?,?,? WHERE changes()>0").bind(o.thread_id, `Payment confirmed for ${orderNo}. We will send your proof shortly.`, now, "paid-" + orderNo),
          db.prepare("UPDATE chat_threads SET updated_at=? WHERE id=? AND EXISTS (SELECT 1 FROM shop_orders WHERE order_no=? AND paid_at=?)").bind(now, o.thread_id, orderNo, now)
        ]);
        if (!results[0].meta.changes) throw new ApiError(409, "The order changed; refresh before recording payment.");
        return json4({ ok: true, paid_at: now });
      }
      if (path === "admin/orders" && request.method === "POST") {
        const b2 = await body2(request);
        const id = crypto.randomUUID();
        const productId = str2(b2.product_id, 50, true);
        const sizeMm = str2(b2.size_mm, 50, true);
        const quantity = Number(b2.quantity) || 50;
        const paperId = str2(b2.paper_id, 50) || null;
        const finishIds = Array.isArray(b2.finish_ids) ? JSON.stringify(b2.finish_ids) : "[]";
        const now = Date.now();
        await db.prepare("INSERT INTO orders(id,visitor_id,customer_name,customer_email,product_id,size_mm,quantity,paper_id,finish_ids,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,'pending',?,?)").bind(id, crypto.randomUUID(), str2(b2.customer_name, 200) || "", str2(b2.customer_email, 160) || "", productId, sizeMm, quantity, paperId, finishIds, now, now).run();
        return json4({ ok: true, id }, 201);
      }
    }
    throw new ApiError(404, "Not found.");
  } catch (e) {
    const url = new URL(request.url);
    if (user && request.method === "POST" && (url.pathname === "/api/studio/admin/compose-email" || /^\/api\/studio\/admin\/threads\/[\w-]+\/messages$/.test(url.pathname) && url.searchParams.get("channel") === "email")) {
      const code = e instanceof ApiError ? "EMAIL_REQUEST_REJECTED" : "EMAIL_REQUEST_FAILED", requestId = crypto.randomUUID();
      console.error("Inbox email request failure", { code, requestId });
      return json4({ error: e instanceof ApiError ? e.message : "The email request could not be completed. Delivery is unconfirmed. Contact the administrator with this diagnostic code.", code, stage: "request", requestId, accepted: null }, e instanceof ApiError ? e.status : 500);
    }
    if (e instanceof ApiError) return json4({ error: e.message }, e.status);
    console.error("Studio API error", e instanceof Error ? e.message : "Unknown error");
    return json4({ error: "We could not complete that request. Please try again or contact us by email." }, 500);
  }
}
__name(handleStudio, "handleStudio");
async function addMessage(request, db, t, sender2, env, ctx) {
  const b2 = await body2(request), message2 = str2(b2.message, 2e3, true), clientId = ident(b2.clientId);
  const existing = await db.prepare("SELECT id FROM chat_messages WHERE thread_id=? AND client_id=?").bind(t.id, clientId).first();
  if (existing) return json4({ id: existing.id });
  await rate2(db, "messages:" + sender2 + ":" + t.id, 30, 6e4);
  const count = await db.prepare("SELECT count(*) n FROM chat_messages WHERE thread_id=?").bind(t.id).first();
  if ((count?.n || 0) >= 500) throw new ApiError(409, "Please start a new conversation to continue this project.");
  const now = Date.now();
  await db.batch([db.prepare("INSERT INTO chat_messages(thread_id,sender,body,created_at,client_id) VALUES(?,?,?,?,?)").bind(t.id, sender2, message2, now, clientId), db.prepare("UPDATE chat_threads SET status='open',updated_at=? WHERE id=?").bind(now, t.id)]);
  if (sender2 === "visitor" && env) await alertOwner(env, ctx, { kind: "message", name: t.name, email: t.email, subject: t.subject, message: message2 });
  return json4({ ok: true }, 201);
}
__name(addMessage, "addMessage");

// server/auth.ts
var encoder5 = new TextEncoder();
var hex5 = /* @__PURE__ */ __name((a3) => Array.from(new Uint8Array(a3)).map((n) => n.toString(16).padStart(2, "0")).join(""), "hex");
var random = /* @__PURE__ */ __name(() => hex5(crypto.getRandomValues(new Uint8Array(32))), "random");
var digest2 = /* @__PURE__ */ __name(async (s) => hex5(await crypto.subtle.digest("SHA-256", encoder5.encode(s))), "digest");
var COOKIE2 = "lacquera_admin";
var SESSION_MS2 = 12 * 60 * 60 * 1e3;
var ITERATIONS = 1e5;
var reply3 = /* @__PURE__ */ __name((data, status = 200, headers2 = {}) => Response.json(data, { status, headers: { "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff", ...headers2 } }), "reply");
var cookie2 = /* @__PURE__ */ __name((request, token, age = SESSION_MS2 / 1e3) => `${COOKIE2}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${new URL(request.url).protocol === "https:" ? "; Secure" : ""}`, "cookie");
function same(a3, b2) {
  if (a3.length !== b2.length) return false;
  let difference = 0;
  for (let i = 0; i < a3.length; i++) difference |= a3.charCodeAt(i) ^ b2.charCodeAt(i);
  return difference === 0;
}
__name(same, "same");
async function passwordHash(password, salt, iterations = ITERATIONS) {
  const key = await crypto.subtle.importKey("raw", encoder5.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: encoder5.encode(salt), iterations }, key, 256);
  return hex5(bits);
}
__name(passwordHash, "passwordHash");
async function limitedBody(request) {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new Error("JSON required");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing body");
  let text2 = "", size = 0;
  const decoder3 = new TextDecoder();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 4096) {
      await reader.cancel();
      throw new Error("Request too large");
    }
    text2 += decoder3.decode(value, { stream: true });
  }
  text2 += decoder3.decode();
  const data = JSON.parse(text2);
  if (!data || Array.isArray(data) || typeof data !== "object") throw new Error("Invalid request");
  return data;
}
__name(limitedBody, "limitedBody");
async function limit(db, key, maximum) {
  const now = Date.now();
  const row = await db.prepare("INSERT INTO chat_rate_limits(key,count,reset_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at<=? THEN 1 ELSE count+1 END,reset_at=CASE WHEN reset_at<=? THEN excluded.reset_at ELSE reset_at END RETURNING count").bind(key, now + 9e5, now, now).first();
  return (row?.count ?? maximum + 1) <= maximum;
}
__name(limit, "limit");
async function identity(request, env) {
  const token = (request.headers.get("cookie") || "").split(";").map((s) => s.trim()).find((s) => s.startsWith(COOKIE2 + "="))?.slice(COOKIE2.length + 1);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const tokenHash2 = await digest2(token);
  const row = await env.DB.prepare("SELECT c.email FROM admin_sessions s JOIN admin_credentials c ON c.id=s.admin_id WHERE s.token_hash=? AND s.expires_at>?").bind(tokenHash2, Date.now()).first();
  return row && row.email === env.ADMIN_EMAIL.toLowerCase().trim() ? { email: row.email, tokenHash: tokenHash2, role: env.ADMIN_ROLE === "readonly" ? "readonly" : "admin" } : null;
}
__name(identity, "identity");
async function createSession(request, env) {
  const token = random(), now = Date.now();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM admin_sessions WHERE expires_at<=?").bind(now),
    env.DB.prepare("INSERT INTO admin_sessions(token_hash,admin_id,created_at,expires_at) VALUES (?,1,?,?)").bind(await digest2(token), now, now + SESSION_MS2)
  ]);
  return reply3({ ok: true, redirect: "/admin/" }, 200, { "Set-Cookie": cookie2(request, token) });
}
__name(createSession, "createSession");
async function handleAuth(request, env, action) {
  if (!["auth", "login", "setup", "logout"].includes(action)) return null;
  if (action === "auth" && request.method === "GET") {
    const user = await identity(request, env);
    const credential = await env.DB.prepare("SELECT id FROM admin_credentials WHERE id=1").first();
    return reply3({ signedIn: !!user, admin: !!user, email: user?.email || "", role: user?.role || "", setupRequired: !credential, signIn: "/admin/login/", signOut: "/admin/login/?logout=1" });
  }
  if (request.method !== "POST") return reply3({ error: "Method not allowed." }, 405);
  if (request.headers.get("origin") !== new URL(request.url).origin) return reply3({ error: "Please use the Lacquera website." }, 403);
  if (action === "logout") {
    const user = await identity(request, env);
    if (user) await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash=?").bind(user.tokenHash).run();
    return reply3({ ok: true }, 200, { "Set-Cookie": cookie2(request, "", 0) });
  }
  const ipHash = await digest2(request.headers.get("cf-connecting-ip") || "local");
  if (!await limit(env.DB, "auth:" + action + ":" + ipHash, 8) || !await limit(env.DB, "auth-global:" + action, 60)) return reply3({ error: "Too many attempts. Please wait 15 minutes." }, 429, { "Retry-After": "900" });
  let data;
  try {
    data = await limitedBody(request);
  } catch {
    return reply3({ error: "Please check your details." }, 400);
  }
  const password = typeof data.password === "string" ? data.password : "";
  const email2 = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  if (password.length > 256) return reply3({ error: "Please check your details." }, 400);
  const current = await env.DB.prepare("SELECT email,password_hash,salt,iterations FROM admin_credentials WHERE id=1").first();
  if (action === "setup") {
    if (current) return reply3({ error: "Administrator setup is already complete. Please sign in." }, 409);
    const activation = typeof data.activation === "string" ? data.activation : "";
    const deadline = Number(env.ADMIN_SETUP_EXPIRES);
    if (!env.ADMIN_SETUP_HASH || !Number.isFinite(deadline) || deadline < Date.now() || !/^[a-f0-9]{64}$/.test(activation) || !same(await digest2(activation), env.ADMIN_SETUP_HASH)) return reply3({ error: "This activation code is invalid or expired." }, 403);
    if (email2 !== env.ADMIN_EMAIL.toLowerCase().trim() || password.length < 16) return reply3({ error: "Use the administrator email and a password of at least 16 characters." }, 400);
    const salt = random();
    const result = await env.DB.prepare("INSERT OR IGNORE INTO admin_credentials(id,email,password_hash,salt,iterations,created_at) VALUES (1,?,?,?,?,?)").bind(email2, await passwordHash(password, salt), salt, ITERATIONS, Date.now()).run();
    if (result.meta.changes !== 1) return reply3({ error: "Administrator setup is already complete. Please sign in." }, 409);
    return createSession(request, env);
  }
  const calculated = await passwordHash(password, current?.salt || "0000000000000000000000000000000000000000000000000000000000000000", current?.iterations || ITERATIONS);
  if (!current || email2 !== current.email || email2 !== env.ADMIN_EMAIL.toLowerCase().trim() || !same(calculated, current.password_hash)) return reply3({ error: "The email or password is incorrect." }, 401);
  return createSession(request, env);
}
__name(handleAuth, "handleAuth");

// server/retired-content.ts
var stickerSlugs = /* @__PURE__ */ new Set(["bottle-labels", "candle-labels", "chocolate-labels", "circle-stickers", "clear-labels", "coffee-bag-labels", "cosmetic-labels", "cotton-paper-stickers", "custom-sticker-sheets", "envelope-seals", "gold-flake-stickers", "jar-labels", "kiss-cut-stickers", "kraft-labels", "laid-paper-labels", "linen-labels", "logo-stickers", "packaging-stickers", "product-labels", "rectangle-stickers", "return-address-labels", "shimmer-stickers", "skincare-labels", "soap-labels", "square-stickers", "thank-you-stickers", "washi-paper-stickers", "waterproof-labels", "wedding-stickers", "wine-labels", "woodgrain-labels"]);
var libraryGroups = ["forest-gold-edge", "navy-silver-line", "oval-type-study", "pink-oval", "silver-on-charcoal", "warm-metallic-stack", "white-on-white"];
var brandNames = ["aia", "aws", "bosch", "bucherer", "chowbus", "fendi", "wd-40", "yamaha"];
function retiredContent(pathname) {
  let p2;
  try {
    p2 = decodeURIComponent(pathname).replace(/\\/g, "/").replace(/\/{2,}/g, "/").toLowerCase();
  } catch {
    return false;
  }
  if (STICKERS.some(d=>new RegExp("^/(?:[a-z]{2}(?:-[a-z]{2})?/)?stickers-and-labels/"+d.slug+"(?:/|$)").test(p2)))return false;
  if (p2 === "/library/readme.md" || p2 === "/library/export-library.py") return true;
  if (p2.startsWith("/sticker-artwork/")) return true;
  if (/^\/shop\/img\/bc-laminated-example-0[1-4](?:[.-]|\/|$)/.test(p2)) return true;
  if (libraryGroups.some((g) => new RegExp("^/library/(?:thumbs/)?" + g + "(?:[./-]|$)").test(p2))) return true;
  if (brandNames.some((g) => p2.startsWith("/brands/" + g) && /^[.\/-]|^$/.test(p2.slice(("/brands/" + g).length)))) return true;
  const match2 = p2.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?stickers-and-labels\/([^/]+)(?:\/|$)/);
  return !!match2 && stickerSlugs.has(match2[1]);
}
__name(retiredContent, "retiredContent");

// server/public-pricing.ts
async function handlePublicPricing(request) {
  const pathname = new URL(request.url).pathname;
  if (!["/api/shop/price", "/api/shop/config-price"].includes(pathname)) return null;
  const headers2 = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
  if (request.method !== "POST") return Response.json({ error: "Method not allowed." }, { status: 405, headers: { ...headers2, Allow: "POST" } });
  if (Number(request.headers.get("Content-Length") || 0) > 1e5) return Response.json({ error: "Request too large." }, { status: 413, headers: headers2 });
  try {
    const text2 = await request.text();
    if (text2.length > 1e5) return Response.json({ error: "Request too large." }, { status: 413, headers: headers2 });
    const body3 = JSON.parse(text2);
    if (pathname.endsWith("/config-price")) {
      const result = priceConfig(body3.sel);
      const knownSubtotal = round2(result.lines.reduce((sum, line) => sum + (line.amount || 0), 0));
      return Response.json({
        ...result,
        total: result.ok ? result.total : knownSubtotal,
        qty: body3.sel?.designQuantities ? result.qty : Number(body3.sel?.quantity) * Number(body3.sel?.designs || 1)
      }, { headers: headers2 });
    }
    if (!Array.isArray(body3.selections) || body3.selections.length > 100) throw Error("Choose valid product selections.");
    const results = body3.selections.map((item) => {
      if (!item || typeof item.id !== "string" || !Object.hasOwn(PRODUCTS, item.id) || !item.sel || typeof item.sel !== "object" || Array.isArray(item.sel) || JSON.stringify(item.sel).length > 5e3) throw Error("Choose valid product selections.");
      return quote(catalog_default, item.id, item.sel);
    });
    return Response.json({ results }, { headers: headers2 });
  } catch {
    return Response.json({ error: "Choose valid product selections." }, { status: 400, headers: headers2 });
  }
}
__name(handlePublicPricing, "handlePublicPricing");

// server/worker.ts
var worker_default = {
  email: receiveEmail,
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (retiredContent(url.pathname)) {
      return new Response("Not found.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
    }
    if (url.hostname === "www.lacqueras.com" || url.protocol === "http:" && !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) {
      if (url.hostname === "www.lacqueras.com") url.hostname = "lacqueras.com";
      url.protocol = "https:";
      return Response.redirect(url.href, 308);
    }
    const moved = REDIRECTS[url.pathname];
    if (moved && request.method === "GET") return Response.redirect(new URL(moved + url.search, url.origin).href, 301);
    try {
      let response;
      const publicPricing = await handlePublicPricing(request);
      if (publicPricing) {
        response = publicPricing;
      } else if (url.pathname.startsWith("/api/customer/")) {
        response = await handleCustomer(request, env);
      } else if (url.pathname.startsWith("/api/shop/")) {
        response = await handleShop(request, env, ctx);
      } else if (url.pathname === "/admin/login/submit" && request.method === "POST") {
        const form = await request.formData();
        const authRequest = new Request(new URL("/api/studio/login", request.url), {
          method: "POST",
          headers: { "Content-Type": "application/json", Origin: url.origin },
          body: JSON.stringify({
            email: form.get("email") || "",
            password: form.get("password") || "",
            activation: form.get("activation") || ""
          })
        });
        const authResponse = await handleAuth(authRequest, env, "login");
        if (!authResponse || !authResponse.ok) {
          response = authResponse || Response.json({ error: "Unable to sign in." }, { status: 400 });
        } else {
          response = new Response(null, {
            status: 303,
            headers: {
              Location: "/studio/?session=" + Date.now(),
              "Cache-Control": "no-store, private",
              ...authResponse.headers.get("Set-Cookie") ? { "Set-Cookie": authResponse.headers.get("Set-Cookie") } : {}
            }
          });
        }
      } else if (url.pathname === "/admin" || url.pathname === "/admin/" || url.pathname === "/studio" || url.pathname === "/studio/") {
        const admin = await identity(request, env);
        response = admin ? await env.ASSETS.fetch(new Request(new URL("/admin/", request.url).href, request)) : await env.ASSETS.fetch(new Request(new URL("/admin/login/", request.url).href, request));
      } else if (url.pathname.startsWith("/api/studio/")) {
        if (!env.DB) return Response.json({ error: "The studio is temporarily unavailable." }, { status: 503 });
        const action = url.pathname.slice("/api/studio/".length).replace(/\/$/, "");
        const authResponse = await handleAuth(request, env, action);
        if (authResponse) {
          authResponse.headers.set("X-Content-Type-Options", "nosniff");
          authResponse.headers.set("Referrer-Policy", "no-referrer");
          authResponse.headers.set("X-Frame-Options", "SAMEORIGIN");
          authResponse.headers.set("Cache-Control", "no-store, private");
          authResponse.headers.set("X-Robots-Tag", "noindex, nofollow");
          return authResponse;
        }
        response = await handleStudio(request, env, action.startsWith("admin/") ? await identity(request, env) : null, ctx);
      } else if (url.pathname.startsWith("/api/")) {
        response = Response.json({ error: "Not found." }, { status: 404 });
      } else {
        response = await lifecycleAsset(request,env) || stickerStorefront.asset(request) || cottonAsset(request) || operationAsset(request) || await env.ASSETS.fetch(request);
      }
      const result = new Response(response.body, response);
      result.headers.set("X-Content-Type-Options", "nosniff");
      result.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
      result.headers.set("X-Frame-Options", "SAMEORIGIN");
      if ((result.headers.get("Content-Type") || "").toLowerCase().startsWith("text/html")) {
        result.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
        result.headers.set("CDN-Cache-Control", "no-store");
        result.headers.set("X-Lacquera-Opening", "v41");
      }
      if (url.pathname.startsWith("/admin") || url.pathname === "/studio" || url.pathname === "/studio/" || url.pathname.startsWith("/api/")) {
        result.headers.set("Cache-Control", "no-store, private");
        result.headers.set("Referrer-Policy", "no-referrer");
        result.headers.set("X-Robots-Tag", "noindex, nofollow");
      }
      return result;
    } catch {
      console.error("Studio request failed");
      return Response.json({ error: "The studio is temporarily unavailable. Please contact us by email or WhatsApp." }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
  }
};
export {
  worker_default as default
};
/*! Bundled license information:

@noble/hashes/utils.js:
  (*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) *)
*/
//# sourceMappingURL=worker.js.map


function operationDescribe(item){
 const p=PRODUCTS[item.id],s=item.sel||{};let specifications=basicSpecifications(item);
 const sticker=catalog_default.stickers;
 const variant=p?.line?catalog_default.businessCards?.[p.line]?.variants?.find(v=>v.id===s.variant):null;
 specifications=specifications.map(row=>{
   let value=row.value;
   if(row.label==='Material')value=sticker?.materials?.find(m=>m.id===s.material)?.name||value;
   if(row.label==='Stock')value=variant?.label?.replace(/\n/g,' ')||variant?.name||value;
   if(row.label==='Size')value=sticker?.sizes?.find(z=>z.id===s.size)?.label||({std:'3.5 × 2 in',sq:'2.56 × 2.56 in'}[s.size])||value;
   if(row.label==='Shape')value=({square:'Square corners',rounded:'Rounded corners',circle:'Circle',custom:'Custom shape'}[s.shape])||value;
   if(row.label==='Lamination')value=({none:'None',gloss:'Gloss',matte:'Matte',soft:'Soft touch'}[s.lamination])||value;
   return {...row,value};
 });
 try{const q=item.id===CONFIG_ID?priceConfig(s):quote(catalog_default,item.id,s);for(const line of q.lines||[])if(line.label&&!/[\u3400-\u9fff]/.test(line.label))specifications.push({label:'Print specification',value:line.label});}catch{}
 return {name:p?.name||(item.id===CONFIG_ID?'Custom Business Cards':item.name||'Custom print order'),specifications};
}
