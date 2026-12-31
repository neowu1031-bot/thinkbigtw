"""Regenerate both editions from seminar/playlist.json."""
import json
from html import escape
from pathlib import Path

videos = json.loads(Path('seminar/playlist.json').read_text())
for lang in ('zh', 'en'):
    en = lang == 'en'
    page = Path('en/seminar/index.html' if en else 'seminar/index.html')
    source = page.read_text()
    heading = 'Online Seminars | Watch Anytime' if en else '線上研討會｜隨時看'
    intro = 'Think BIG explores AI, business and monetization.' if en else 'Think BIG 和你一起談 AI、生意與變現。'
    play = 'Play video' if en else '播放影片'
    contact = 'Contact Think BIG' if en else '聯絡 Think BIG'
    cards, graph = [], []
    for video in videos:
        title = video[lang]['title']
        desc = video[lang]['description']
        key = video['id']
        embed = 'https://www.youtube-nocookie.com/embed/' + key
        cover = '/images/seminar/ai-team-watch.webp'
        graph.append({'@type': 'VideoObject', 'name': title, 'description': desc,
                      'embedUrl': embed, 'thumbnailUrl': 'https://thinkbigtw.com' + cover,
                      'inLanguage': 'zh-Hant'})
        cards.append(f'''<article>
  <button class="seminar-video" type="button" data-id="{key}" aria-label="{play} {escape(title)}">
    <img src="{cover}" alt=""><span>{play}</span>
  </button>
  <div><h2>{escape(title)}</h2><p>{escape(desc)}</p>
    <a href="https://www.youtube.com/watch?v={key}">{'Watch on YouTube (Mandarin)' if en else '在 YouTube 觀看'}</a>
  </div>
</article>''')
    metadata = f'''<title>{heading} | Think BIG</title>
<meta name="description" content="{intro}">
<meta property="og:title" content="{heading}">
<meta property="og:description" content="{intro}">
<meta property="og:type" content="website">
<meta property="og:image" content="https://thinkbigtw.com/images/seminar/ai-team-watch.webp">
<script type="application/ld+json">{json.dumps({'@context':'https://schema.org','@graph':graph},ensure_ascii=False,indent=2)}</script>
'''
    body = f'''<div class="playlist">
<h1>{heading}</h1>
<p>{intro}</p>
{chr(10).join(cards)}
<a href="{'/book/en/' if en else '/book/'}">{contact}</a>
</div>
<script defer src="/seminar/playlist.js"></script>
'''
    head = source.split('<title>')[0] + metadata + source[source.index('<link rel="stylesheet"'):]
    head = head.replace('seminar.css?v=20261231', 'seminar.css?v=20261231b')
    head = head.split('<div class="paper-copy">')[0].replace('1 / 4','1 / 1').replace('第 1 版 / 4','第 1 版 / 1').replace('seminar.css?v=20261224','seminar.css?v=20261231b')
    tail = source[source.index('</div><footer id="tb-footer"'):].split('</main>')[0]
    tail = tail.split('<script src="/assets/tb-intake-outbox.js"')[0]
    page.write_text(head + '<div class="paper-copy">\n' + body + tail + '</main>\n</body>\n</html>\n')
