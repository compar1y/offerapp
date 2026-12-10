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
<title>Skaevvn · Painel de vendas</title>
<meta name="description" content="Painel de vendas da Skaevvn: faturamento, lucro, CPA, funil e anúncios em um lugar só.">
<meta name="application-name" content="Skaevvn">
<meta name="apple-mobile-web-app-title" content="Skaevvn">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Skaevvn">
<meta property="og:title" content="Skaevvn · Painel de vendas">
<meta property="og:description" content="Faturamento, lucro, CPA, funil e anúncios em um lugar só.">
<meta property="og:image" content="https://skaevvn-painel.vercel.app/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png">
<link rel="icon" type="image/png" sizes="48x48" href="favicon-48.png">
<link rel="icon" type="image/png" sizes="512x512" href="icon-512.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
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
