import assert from 'node:assert/strict';
import {
  configurationDestination,
  needsArtworkDecision,
  isOrdinaryPrimaryClick,
  withArtwork,
  prepareKitSubmission,
} from '../public/project-flow.mjs';

const current = 'https://lacquera.com/business-cards/letterpress/';
const checks = [];
function check(name, run) { run(); checks.push(name); }

check('Configuration choices preserve the selected paper, finish and hash', () => {
  const result = withArtwork('/configure/?material=cotton&paper=cotton-600&front=letterpress&foil=gold#craft', 'help', current);
  assert.equal(result, '/configure/?material=cotton&paper=cotton-600&front=letterpress&foil=gold&artwork=help#craft');
  assert.equal(withArtwork('/configure/?artwork=help&material=cotton', 'ready', current), '/configure/?artwork=ready&material=cotton');
});

check('Only local configuration destinations can be selected', () => {
  for (const href of ['https://other.example/configure/', '//other.example/configure/', 'javascript:alert(1)', '/design/', '#configure', '/configure/../design/']) {
    assert.equal(configurationDestination(href, current), null, href);
    assert.equal(withArtwork(href, 'ready', current), null, href);
  }
  assert.equal(configurationDestination('/configure/?return=https://other.example/', current)?.origin, 'https://lacquera.com');
  assert.equal(withArtwork('/configure/', 'arbitrary', current), null);
});

check('Sample requests and explicit artwork decisions skip the question', () => {
  for (const href of ['/configure/?request=samples', '/configure/?request=samples&artwork=help', '/configure/?artwork=ready', '/configure/?artwork=help']) {
    assert.equal(needsArtworkDecision(configurationDestination(href, current)), false, href);
  }
  assert.equal(needsArtworkDecision(configurationDestination('/configure/?artwork=unknown', current)), true);
  assert.equal(needsArtworkDecision(configurationDestination('/configure/', current), { sampleMode: true }), false);
  assert.equal(needsArtworkDecision(configurationDestination('/configure/?material=cotton', current)), true);
});

check('Modified clicks, middle clicks and new-tab links keep normal browser behavior', () => {
  assert.equal(isOrdinaryPrimaryClick({ button: 0 }), true);
  for (const event of [{ button: 1 }, { button: 0, ctrlKey: true }, { button: 0, metaKey: true }, { button: 0, shiftKey: true }, { button: 0, altKey: true }, { button: 0, defaultPrevented: true }]) {
    assert.equal(isOrdinaryPrimaryClick(event), false);
  }
  assert.equal(isOrdinaryPrimaryClick({ button: 0 }, { target: '_blank' }), false);
  assert.equal(isOrdinaryPrimaryClick({ button: 0 }, { download: true }), false);
  assert.equal(isOrdinaryPrimaryClick({ button: 0 }, { target: '_self' }), true);
});

const fields = { name: '  Avery Chen  ', email: ' avery@example.com ', country: ' United States ', city: ' Portland ', postal: ' 97201 ', interest: ' Cotton and letterpress ', message: ' Please show deep impressions. ' };
check('Free kit requests carry a destination and leave shipping pending', () => {
  const result = prepareKitSubmission(fields, null, () => 'request-1');
  assert.equal(result.valid, true);
  assert.equal(result.payload.name, 'Avery Chen');
  assert.equal(result.payload.email, 'avery@example.com');
  assert.equal(result.payload.subject, 'Free Sample Kit request');
  assert.match(result.payload.context, /Kit price: Free/);
  assert.match(result.payload.context, /Shipping: To be confirmed based on the delivery destination/);
  assert.match(result.payload.context, /Country \/ region: United States/);
  assert.match(result.payload.context, /City: Portland/);
  assert.match(result.payload.context, /Postal code: 97201/);
  assert.match(result.payload.context, /Cotton and letterpress/);
  assert.match(result.payload.message, /Please show deep impressions\./);
  assert.equal(result.payload.clientId, 'request-1');
});

check('Request retries reuse their identifier, including normalized form values', () => {
  const first = prepareKitSubmission(fields, null, () => 'request-1');
  const retry = prepareKitSubmission({ ...fields, name: 'Avery Chen' }, first, () => 'request-2');
  assert.equal(retry.clientId, 'request-1');
  const changed = prepareKitSubmission({ ...fields, country: 'Canada' }, first, () => 'request-3');
  assert.equal(changed.clientId, 'request-3');
});

check('Missing contact and destination details prevent a saved request', () => {
  for (const [field, value] of [['name', ' '], ['email', ''], ['email', 'not-an-email'], ['country', '']]) {
    const result = prepareKitSubmission({ ...fields, [field]: value }, null, () => { throw Error('Invalid request must not allocate an identifier'); });
    assert.equal(result.valid, false, field);
    assert.ok(result.errors[field], field);
  }
  assert.equal(prepareKitSubmission({ ...fields, city: '', postal: '', interest: '', message: '' }, null, () => 'request-4').valid, true);
});

console.log(`Project flow verification: ${checks.length} checks passed.`);
for (const name of checks) console.log(`✓ ${name}`);
