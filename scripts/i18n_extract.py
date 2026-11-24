import re, html, sys, json
ATTR = r'(?:alt|title|aria-label|placeholder|content)'
def strings(s):
    """Visible text nodes and translatable attributes, in document order."""
    s2 = re.sub(r'<script[\s\S]*?</script>|<style[\s\S]*?</style>', lambda m: ' ' * 0 + '<!--x-->', s)
    out = []
    for m in re.finditer(r'>([^<>]+)<', s2):
        t = m.group(1)
        if re.search(r'[A-Za-z]{2}', t): out.append(t)
    for m in re.finditer(r'<(?:img|a|button|input|textarea|meta|section|nav|div|span)\b[^>]*?>', s2):
        tag = m.group(0)
        for a in re.finditer(r'\b(alt|title|aria-label|placeholder)="([^"]+)"', tag): out.append(a.group(2))
        mm = re.search(r'<meta (?:name="description"|property="og:(?:title|description)"|name="twitter:(?:title|description)") content="([^"]*)"', tag)
        if mm: out.append(mm.group(1))
    tm = re.search(r'<title>([^<]*)</title>', s2)
    if tm: out.append(tm.group(1))
    return out
if __name__ == '__main__':
    seen = {}
    for p in sys.argv[1:]:
        for t in strings(open('public/' + p).read()):
            k = html.unescape(t).strip()
            if k and k not in seen: seen[k] = ''
    json.dump(seen, open('/tmp/fr-src.json', 'w'), ensure_ascii=False, indent=0)
    print(len(seen), sum(len(k) for k in seen))
