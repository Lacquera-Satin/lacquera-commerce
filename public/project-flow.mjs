const artworkChoices = new Set(['ready', 'help']);

/** Resolve only this site's card configurator; the returned path is safe to navigate. */
export function configurationDestination(href, current) {
  if (typeof href !== 'string' || !href.trim() || href.trim().startsWith('#')) return null;
  try {
    const base = new URL(current);
    const destination = new URL(href, base);
    if (!['http:', 'https:'].includes(destination.protocol) || destination.origin !== base.origin) return null;
    return /^\/configure\/?$/.test(destination.pathname) ? destination : null;
  } catch (_) { return null; }
}

export function needsArtworkDecision(destination, { sampleMode = false } = {}) {
  return Boolean(destination && !sampleMode && destination.searchParams.get('request') !== 'samples' && !artworkChoices.has(destination.searchParams.get('artwork')));
}

export function isOrdinaryPrimaryClick(event, { target = '', download = false } = {}) {
  return Boolean(event && !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !download && (!target || target.toLowerCase() === '_self'));
}

export function withArtwork(href, choice, current) {
  if (!artworkChoices.has(choice)) return null;
  const destination = configurationDestination(href, current);
  if (!destination) return null;
  destination.searchParams.set('artwork', choice);
  return destination.pathname + destination.search + destination.hash;
}

const plain = value => String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim();
const limits = { name: 100, email: 160, country: 100, city: 120, postal: 40, interest: 300, message: 2000 };

/** Build the real studio brief, retaining the same request key for an unchanged retry. */
export function prepareKitSubmission(input = {}, previous, newId) {
  const fields = {};
  const errors = {};
  for (const key of Object.keys(limits)) {
    fields[key] = key === 'message' ? String(input[key] ?? '').trim() : plain(input[key]);
    if (fields[key].length > limits[key]) errors[key] = `Please keep this under ${limits[key]} characters.`;
  }
  if (!fields.name) errors.name = 'Please enter your name.';
  if (!fields.email) errors.email = 'Please enter your email.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) errors.email = 'Please enter a valid email address.';
  if (!fields.country) errors.country = 'Please enter your delivery country or region.';
  if (Object.keys(errors).length) return { valid: false, fields, errors };

  const fingerprint = JSON.stringify(fields);
  const clientId = previous?.fingerprint === fingerprint && typeof previous?.clientId === 'string' && previous.clientId ? previous.clientId : newId();
  const context = [
    'FREE SAMPLE KIT REQUEST',
    'Kit price: Free',
    'Shipping: To be confirmed based on the delivery destination.',
    'Availability and kit contents: To be confirmed by the studio.',
    '',
    `Name: ${fields.name}`,
    `Email: ${fields.email}`,
    `Country / region: ${fields.country}`,
    `City: ${fields.city || 'To be confirmed'}`,
    `Postal code: ${fields.postal || 'Not supplied'}`,
    `Paper / finish interests: ${fields.interest || 'Open to the studio’s suggestions'}`,
  ].join('\n');
  const message = 'I would like a free Sample Kit. Please confirm shipping for my delivery destination.' + (fields.message ? `\n\n${fields.message}` : '');
  return {
    valid: true, fields, fingerprint, clientId,
    payload: { name: fields.name, email: fields.email, subject: 'Free Sample Kit request', context, message, clientId },
  };
}
