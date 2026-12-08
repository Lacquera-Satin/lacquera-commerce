(() => {
  'use strict';const t=(key,values)=>window.AdminI18n ? window.AdminI18n.t(key,values) : key;

  const $ = s => document.querySelector(s);
  let setup = false;
  const status = message => $('#login-status').textContent = message;
  $('#login-language').value = window.AdminI18n.language;
  $('#login-language').addEventListener('change', event => {
    try { window.AdminI18n.setLanguage(event.target.value); }
    catch (error) { status(error.message); }
  });
  const errors = {
    'The email or password is incorrect.': t("The email or password is incorrect. Please try again."),
    'Too many attempts. Please wait 15 minutes.': t("Too many attempts. Please wait 15 minutes."),
    'This activation code is invalid or expired.': t("This activation code is invalid or expired. Contact the website maintainer."),
    'Administrator setup is already complete. Please sign in.': t("Administrator setup is already complete. Refresh and sign in."),
    'Use the administrator email and a password of at least 16 characters.': t("Use the administrator email and a password of at least 16 characters."),
  };
  async function post(action, body = {}) {
    const response = await fetch('/api/studio/' + action, {method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
    if (response.ok) return {ok:true};
    const data = JSON.parse(await response.text());
    throw Error(errors[data.error] || t("Unable to complete this action. Please try again shortly."));
  }
  async function init() {
    try {
      if (new URLSearchParams(location.search).has('logout')) {
        await post('logout'); history.replaceState(null, '', '/admin/login/');
      }
      const response = await fetch('/api/studio/auth', {credentials:'same-origin', cache:'no-store'});
      if (!response.ok) throw Error(t("Unable to connect to the studio. Please try again shortly."));
      const data = JSON.parse(await response.text());
      if (data.admin) {location.replace('/studio/?session=' + Date.now()); return;}
      setup = data.setupRequired;
      if (setup) {
        $('#login-heading').textContent = t("Activate your studio.");
        $('#login-description').textContent = t("Set your administrator password to manage customer enquiries.");
        $('#activation-section').hidden = false; $('#activation').required = true;
        $('#confirm-section').hidden = false; $('#confirm').required = true;
        $('#password').minLength = 16; $('#password').autocomplete = 'new-password';
      }
      $('#login-submit').textContent = setup ? t("Activate & enter the studio ↗") : t("Enter the studio ↗");
      $('#login-submit').disabled = false;
    } catch (error) {status(window.AdminI18n.error(error.message) || t("Connection failed. Please refresh shortly."));}
  }
  $('#login-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (setup && $('#password').value !== $('#confirm').value) {status(t("The passwords do not match.")); return;}
    $('#login-submit').disabled = true; status(t("Verifying…"));
    try {
      await post(setup ? 'setup' : 'login', {
        email: $('#email').value,
        password: $('#password').value,
        activation: setup ? $('#activation').value : '',
      });
      location.replace('/admin/');
    } catch (error) {
      status(window.AdminI18n.error(error.message));
      $('#login-submit').disabled = false;
    }
  });
  init();
})();
