import baseline from './sticker-entry.mjs';
import {stickerHandler} from './sticker-routing.mjs';
import {withPrintExamples,exampleAssets} from './print-examples.mjs';
export * from './sticker-entry.mjs';
export default withPrintExamples(stickerHandler(baseline,exampleAssets));
