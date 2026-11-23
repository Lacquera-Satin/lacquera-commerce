from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
public = root / 'public'
for path in public.rglob('*.html'):
    text = path.read_text()
    text = text.replace('https://cotton-and-press-studio.lacquera.chatgpt.site', 'https://lacqueras.com')
    text = text.replace('/signin-with-chatgpt?return_to=%2Fadmin%2F', '/admin/login/')
    text = text.replace('/signout-with-chatgpt?return_to=%2Fadmin%2F', '/admin/login/?logout=1')
    text = text.replace('通过 ChatGPT 登录 ↗', '登录工作室 ↗')
    text = text.replace('请使用 wanggan1028@gmail.com 对应的账户。访客聊天不需要登录。', '管理员邮箱：wanggan1028@gmail.com。使用工作室密码登录，访客聊天无需登录。')
    if path == public / 'admin/index.html':
        text = text.replace('/admin/admin.js?v=12', '/admin/admin.js?v=15')
    seen = set()
    def dedupe(match):
        src = match.group(1).lstrip('/').split('?')[0]
        if src in seen: return ''
        seen.add(src)
        return match.group(0)
    text = re.sub(r'<script\s+[^>]*src="([^"]+)"[^>]*>\s*</script>', dedupe, text)
    text = re.sub(r'\n(?:[ \t]*\n)+(?=[ \t]*<link rel="icon")', '\n', text)
    text = re.sub(r'\n(?:[ \t]*\n)+(?=[ \t]*</body>)', '\n', text)
    path.write_text(text)
print('Portable links, login and script loading updated.')
