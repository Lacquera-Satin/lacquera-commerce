# Business card designer, cotton pricing and sticker materials

The v186 release builds on v185. Run build.mjs and then materials.mjs from the production build script. Both releases use designer-entry.mjs. The second build only changes the sticker storefront and adds the material directory module. Keep the production asset binding and the existing image service.

The designer adds 25 original two-sided templates to nine existing templates. The live HTML and script retain the existing order flow. The new template source uses the same editable shapes and text as the earlier designs. Check /design/ at desktop and mobile widths, select either orientation, scroll the two side panels independently, and verify that the preview stays in view. Download a two-page PDF and separate front and back PNGs.

On /configure/?material=cotton&artwork=ready use 100 m530 cards, three front colours and one reverse colour with a one-sided Deboss. The price should be $135.33 before tax and shipping. Check the live preview price, line items, mobile bar and anonymous local cart. Changing the visible option text through browser translation must preserve the posted values.

On /stickers-and-labels/#materials check the 20 materials in four groups. The totals come from the existing production pricing function for a single design. Compare the 50, 100, 200, 500, 1000, 2000, 3000, 4000 and 5000 quantity tiers. Explicit material links override a saved multi-design preset without deleting it. Keep 16 existing product links, gallery samples, collections, guides and footer.

See evidence for deployment metadata, public browser tests and before and after price checks. Browser cart tests do not submit orders, send email or capture payments.
