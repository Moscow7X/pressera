import json, os, html, shutil, urllib.request
U = 'https://rnhbzhzaafoggttwunuh.supabase.co'
KEY = 'sb_publishable_FjB7ked8VM16ahP8cLgoSg_S_QfRaDX'
SITE = 'https://moscow7x.github.io/pressera/'
req = urllib.request.Request(U + '/rest/v1/articles?published=eq.true&order=created_at.desc&select=*', headers={'apikey': KEY})
rows = json.load(urllib.request.urlopen(req, timeout=30))
e = lambda v: html.escape(str(v or ''))
paras = lambda v: ''.join(f'<p>{e(p)}</p>' for p in str(v or '').split('\n') if p.strip())
shutil.rmtree('a', ignore_errors=True)
os.makedirs('a')
urls = [SITE]
for r in rows:
    url = f"{SITE}a/{r['id']}.html"
    urls.append(url)
    title, desc = e(r['title_ar']), e(r.get('summary_ar') or r['body_ar'][:150])
    img = r.get('image_url')
    data = {'@context': 'https://schema.org', '@type': 'NewsArticle', 'headline': r['title_ar'], 'datePublished': r['created_at'], 'publisher': {'@type': 'Organization', 'name': 'Pressera'}}
    if img:
        data['image'] = img
    ld = json.dumps(data, ensure_ascii=False).replace('<', '\\u003c')
    english = f'<hr><section dir="ltr" lang="en"><h2>{e(r.get("title_en"))}</h2>{paras(r.get("body_en"))}</section>' if r.get('title_en') else ''
    picture = f'<img src="{e(img)}" alt="{title}">' if img else ''
    og = f'<meta property="og:image" content="{e(img)}">' if img else ''
    with open(f"a/{r['id']}.html", 'w', encoding='utf-8') as f:
        f.write(f'''<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} | Pressera</title><meta name="description" content="{desc}"><link rel="canonical" href="{url}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">{og}
<script type="application/ld+json">{ld}</script>
<style>body{{font:19px/1.9 serif;max-width:680px;margin:auto;padding:16px}}header a{{color:#c4101f;font:italic 900 30px Arial;text-decoration:none}}img{{max-width:100%}}</style></head>
<body><header><a href="{SITE}">PRESSERA</a></header><article><h1>{title}</h1><p><small>{e(r.get('author'))} {r['created_at'][:10]} | {e(r.get('source'))}</small></p>{picture}{paras(r['body_ar'])}{english}</article>
<p>شارك: <a href="https://wa.me/?text={url}">WhatsApp</a> · <a href="https://www.facebook.com/sharer/sharer.php?u={url}">Facebook</a> · <a href="https://twitter.com/intent/tweet?url={url}">X</a></p>
<p><a href="{SITE}">كل الأخبار</a> · <a href="{SITE}#privacy">الخصوصية</a></p></body></html>''')
with open('sitemap.xml', 'w', encoding='utf-8') as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{u}</loc></url>\n' for u in urls) + '</urlset>\n')
print(len(rows), 'articles')
