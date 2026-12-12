// English product concepts. Never use these as actual stock swatches.
export const photos = {
  T16: ['lasernumber','Sequential laser marks 001, 002 and 003 on brushed metal cards.'],
  T17: ['numbering','Black numbers 026, 027 and 028 printed on white PVC cards.'],
  T18: ['screen','Solid blue screen print on brushed steel.'],
  T19: ['inkcoat','Navy ink coating with a narrow exposed metal edge.'],
  F01a: ['flyers','Front and reverse of a red and cream Print Fair flyer.'],
  F01b: ['flyers','A stack of blue and yellow Jazz Night flyers.'],
  F02: ['real-estate-flyers','Open house flyer with interior and exterior photographs and a floor plan.'],
  F03: ['rack-cards','Tall coastal rack cards in a desktop holder with the reverse map beside it.'],
  F04: ['bi-fold-brochures','A blue architectural brochure with a single centre fold, open and closed.'],
  F05: ['tri-fold-brochures','A garden guide unfolded to show three panels beside a folded copy.'],
  F06: ['menu-printing','An open three-panel restaurant menu with illustrated dishes.'],
  F07: ['wedding-programs','A wedding program and its open two-page ceremony spread.'],
  FX1: ['fine-paper-flyers','A poppy illustration on an uncoated gallery event flyer.'],
  FX2: ['brochures','An illustrated mountain panorama on a four-panel accordion brochure.'],
  C01a: ['postcards','San Francisco postcard with the address lines on the reverse.'],
  C01b: ['postcards','A stack of Big Sur coastal postcards.'],
  C02a: ['thank-you-cards','Flat thank-you card framed by coral poppies.'],
  C02b: ['thank-you-cards','A thank-you insert with a blue bow inside a parcel.'],
  C03a: ['invitations','A flat garden party invitation with blue hydrangeas.'],
  E01a: ['card-sleeves','An ivory business card fitted inside a navy notched sleeve.'],
  E01b: ['card-sleeves','An empty green sleeve showing its semicircular thumb notch.'],
  E04: ['custom-envelopes','Open envelope with a fitted blue floral liner.'],
  E05: ['pocket-folders','An open burgundy two-pocket folder with a portfolio sheet.'],
  M04: ['laminated','A comparison of diffuse matte and reflective gloss lamination.'],
  M06: ['pvc','Rounded PVC cards with gloss, matte and frosted surfaces.'],
  M08: ['metal','Brushed, matte, mirror and sandblasted metal surfaces.'],
};
const groups={T:'finishes', F:'flyers-and-brochures', E:'sleeves-envelopes-invitations', C:'cards-and-postcards', M:'materials'};
export const paths = {};
for(const [id,[slug]] of Object.entries(photos)) (paths['/'+groups[id[0]]+'/'+slug+'/']??=[]).push(id);
export const indexes = ['/cards-and-postcards/','/flyers-and-brochures/','/sleeves-envelopes-invitations/'];
export const paperSleeves='/print/paper-sleeves/';
export const imgPath = (id,small=false)=>'/shop/img/print-examples/dec12/'+id.toLowerCase()+(small?'-small':'')+'.webp';


