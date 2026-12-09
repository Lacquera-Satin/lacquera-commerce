(() => {
  'use strict';
  let language = 'en';
  try { if (localStorage.getItem('studio-language') === 'zh-CN') language = 'zh-CN'; }
  catch { console.warn('Administrator language preference could not be read.'); }
  const english = {
    status_changed:'Status changed',order_submitted:'Order submitted',amount_changed:'Amount changed',amount_change_note:'Amount change note',
    payment_recorded:'Payment recorded',artwork_or_items_changed:'Artwork or items updated',workflow_changed:'Order workflow updated',
    quote_created:'Product quote created',private_note:'Private note',order_exported:'Order exported',orders_exported:'Orders exported',
    customer_note:'Customer note',customer_created:'Customer created',customer_updated:'Customer updated',added_to_quote:'Added to Quote',
    added_to_sample:'Added to Sample Kit',private_attachment_uploaded:'Private attachment uploaded',shared_attachment_uploaded:'Shared attachment uploaded',
    manual_order_created:'Manual order created',legacy_stage:'Legacy workflow',payment_link_created:'Payment link created',payment_link_sent:'Payment link sent',
    account:'Registered customer',guest:'Guest customer',proofs:'Proofs to review',shipments:'Orders to ship',chats:'Chats to answer',
    samples:'Sample kits',quotes:'Quotes',live:'Live',sandbox:'Sandbox',proofing:'Proofing',awaiting_customer:'Awaiting customer',approved:'Approved',production:'In production',awaiting_payment:'Awaiting payment',
  };
  const t = (key, values = {}) => {
    const text = language === 'zh-CN' ? window.AdminChinese[key] || english[key] || key : english[key] || key;
    return text.replace(/\{(\w+)\}/g, (match, name) => values[name] === undefined ? match : String(values[name]));
  };
  const error = message => language === 'zh-CN'
    ? (window.AdminChinese[message] || (/[\u3400-\u9fff]/.test(message || '') ? message : '操作未完成，请重试；如持续失败，请联系网站维护人员。'))
    : message || 'Unable to complete this action. Please try again.';
  const apply = (scope = document) => {
    document.documentElement.lang = language;
    scope.querySelectorAll('[data-i18n]').forEach(element => { element.textContent = t(element.dataset.i18n); });
    for (const attribute of ['placeholder','aria-label','alt']) {
      scope.querySelectorAll('[data-i18n-' + attribute + ']').forEach(element => {
        element.setAttribute(attribute, t(element.getAttribute('data-i18n-' + attribute)));
      });
    }
    scope.querySelectorAll('template').forEach(template => apply(template.content));
  };
  window.AdminI18n = {
    t, error, language,
    date: value => new Date(value).toLocaleString(language === 'zh-CN' ? 'zh-CN' : 'en-US'),
    money: (value, currency = 'USD') => new Intl.NumberFormat(language === 'zh-CN' ? 'zh-CN' : 'en-US', {style:'currency',currency}).format(value),
    setLanguage(value) {
      if (!['en','zh-CN'].includes(value)) return;
      try { localStorage.setItem('studio-language', value); }
      catch { throw Error(t('Unable to complete this action.')); }
      location.reload();
    },
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => apply());
  else apply();
})();
