import re, json, sys, html
src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
xdc = re.search(r'<x-dc>(.*)</x-dc>', s, re.S).group(1)
helmet = re.search(r'<helmet>(.*?)</helmet>', xdc, re.S).group(1)
body = xdc.replace(re.search(r'<helmet>.*?</helmet>', xdc, re.S).group(0), '')
m = re.search(r"<script type=\"text/x-dc\" data-dc-script data-props='(.*?)'>(.*?)</script>", s, re.S)
props_json = html.unescape(m.group(1)); code = m.group(2)
defaults = {k: v.get('default') for k, v in json.loads(props_json).items() if not k.startswith('$') and isinstance(v, dict) and 'default' in v}
body = re.sub(r'<sc-(if|for)\b', lambda mm: '<template data-k="%s"' % mm.group(1), body)
body = re.sub(r'</sc-(if|for)>', '</template>', body)
body = re.sub(r'/_blob/[0-9a-f]+', 'logo.png', body)
assert '</template>' not in code
runtime = open(sys.argv[3], encoding='utf-8').read()
page = f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0A0A0A">
<title>Skaevvn</title>
<link rel="icon" href="logo.png">
{helmet}
</head>
<body>
<div id="app"></div>
<template id="tpl">{body}</template>
<script>{runtime}</script>
<script>
{code}
__bootDC(Component, {json.dumps(defaults)}, document.getElementById('tpl'), document.getElementById('app'));
</script>
</body>
</html>
'''
open(out, 'w', encoding='utf-8').write(page)
print('ok', len(page), defaults)
