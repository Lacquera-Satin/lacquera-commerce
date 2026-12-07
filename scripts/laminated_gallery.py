"""Shared markup and scoped refresh logic for laminated-card sample images."""
import re


GALLERY_START = '<!-- laminated-gallery:start -->'
GALLERY_END = '<!-- laminated-gallery:end -->'
STYLESHEET = '<link rel="stylesheet" href="/shop/laminated-gallery.css?v=1">'
SAMPLES = (
    ('bc-laminated-example-01.webp', 'A red-brown printed business card with FORMA LIVING branding.'),
    ('bc-laminated-example-02.webp', 'A hand holding a red printed business card with white lettering.'),
    ('bc-laminated-example-03.webp', 'Two blue-and-white printed business cards shown together.'),
    ('bc-laminated-example-04.webp', 'A hand holding a blue-and-white printed business card.'),
)
REGIONS = ('', 'en-us', 'en-gb', 'en-au', 'en-ca')
ROUTE = '/business-cards/laminated-paper/'


def gallery_markup():
    images = ''.join(
        f'<img src="/shop/img/{filename}" alt="{alt}" loading="lazy" width="480" height="360">'
        for filename, alt in SAMPLES
    )
    return f'{GALLERY_START}<div class="lqx-gallery-samples" role="group" aria-label="Printed business card examples">{images}</div>{GALLERY_END}'


def apply_gallery(page):
    """Insert or refresh the samples and stylesheet without changing other page content."""
    markup = gallery_markup()
    marked = re.compile(re.escape(GALLERY_START) + r'.*?' + re.escape(GALLERY_END), re.DOTALL)
    if marked.search(page):
        page = marked.sub(lambda _: markup, page, count=1)
    else:
        hero = re.compile(
            r'(<div class="lqx-gallery"><img src="/shop/img/bc-laminated\.webp"[^>]*>)(</div>)'
        )
        page, count = hero.subn(lambda match: match.group(1) + markup + match.group(2), page, count=1)
        if count != 1:
            raise ValueError('Could not find the laminated-card hero gallery to extend.')

    if STYLESHEET not in page:
        if '</head>' not in page:
            raise ValueError('Could not find the document head for the laminated gallery stylesheet.')
        page = page.replace('</head>', STYLESHEET + '</head>', 1)
    return page
