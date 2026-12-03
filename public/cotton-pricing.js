// Unit prices from "Letterpress 棉纸" in the supplied price workbook, before markup.
(() => {
  const quantities = [50, 100, 200, 500, 1000, 2000, 3000, 4000, 5000];
  const tiers = values => Object.fromEntries(quantities.map((q, i) => [q, values[i]]));
  const light = tiers([0.5542, 0.2916, 0.175, 0.14582, 0.1225, 0.11958, 0.116666666666667, 0.11375, 0.110832]);
  const heavy = tiers([0.6333333333, 0.3333333333, 0.2, 0.1666666667, 0.14, 0.1366666667, 0.1333333333, 0.13, 0.1266666667]);
  const craft = tiers([1, 0.5, 0.25, 0.2, 0.18, 0.175, 0.17, 0.165, 0.16]);
  const foil = tiers([0.3958, 0.2083, 0.125, 0.1042, 0.0875, 0.0854, 0.0833, 0.0813, 0.0792]);
  const flood = tiers([0.475, 0.25, 0.15, 0.125, 0.105, 0.1025, 0.1, 0.0975, 0.095]);
  const spot = tiers([0.3166666667, 0.1666666667, 0.1, 0.0833333333, 0.07, 0.0683333333, 0.0666666667, 0.065, 0.0633333333]);
  const rounded = tiers([0.14, 0.07, 0.035, 0.03, 0.028, 0.026, 0.022, 0.021, 0.02]);
  const papers = {wilde300: light, montericca360: light, wilde450: light, montericca530: heavy, sumi700: heavy};
  const aliases = {w300: 'wilde300', m360: 'montericca360', w450: 'wilde450', m530: 'montericca530', s700: 'sumi700'};
  const finishes = {spot, flood, foil, deboss: foil, emboss: craft, doming: flood, diecut: craft, laser: craft, edge: craft, duplex: craft, rounded};
  const unit = (table, qty) => table?.[qty] ?? null;
  globalThis.LacqueraCottonPricing = {
    markup: 1.12,
    base: (paper, qty) => unit(papers[aliases[paper] || paper], qty),
    finish: (id, qty) => unit(finishes[id], qty),
  };
})();
