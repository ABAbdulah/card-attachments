"""Download a logo for every merchant in the catalog and bundle it in the app.

Usage (from the repo root):
    python -I scripts/fetch_logos.py <download-dir> [slug ...]

For each merchant below the script takes, in order:
  1. a fixed URL from DIRECT, when one is set, or
  2. its App Store app icon (512 px), found with the iTunes Search API and
     accepted only when the seller matches, or
  3. the largest icon the merchant's own website declares, or
  4. Google's favicon service for that website.

Every logo is written to mobile/assets/logos/<slug>.png as a 192 px square:
app icons fill the square, website logos sit centred on white. A contact
sheet of all of them is written to <download-dir>/sheet.png for review, and
mobile/src/components/logos.ts is regenerated to require each file.
Pass slugs after the directory to fetch only those merchants again.

Logos are trademarks of their owners. The app shows them only to name the
service a user pays for. Re-run before a store release and look at the sheet:
brands change their icons.
"""

import io
import json
import re
import sys
import time
import urllib.parse
from pathlib import Path

import requests
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'mobile/assets/logos'
MAP_FILE = ROOT / 'mobile/src/components/logos.ts'
SIZE = 192
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

# slug: (website, App Store search term or None, seller must contain, store country)
# Slugs match backend/src/modules/merchants/catalog.ts. Extra entries cover
# well-known services that are not in the catalog but that users add by hand.
SOURCES: dict[str, tuple[str, str | None, str | None, str]] = {
    # AI tools
    'chatgpt': ('chatgpt.com', 'ChatGPT', 'OpenAI', 'us'),
    'openai-api': ('openai.com', None, None, 'us'),
    'claude': ('claude.ai', 'Claude by Anthropic', 'Anthropic', 'us'),
    'higgsfield': ('higgsfield.ai', 'Higgsfield', 'Higgsfield', 'us'),
    'midjourney': ('midjourney.com', None, None, 'us'),
    'perplexity': ('perplexity.ai', 'Perplexity', 'Perplexity', 'us'),
    'cursor': ('cursor.com', None, None, 'us'),
    'github-copilot': ('github.com', 'GitHub Copilot', 'GitHub', 'us'),
    'elevenlabs': ('elevenlabs.io', 'ElevenLabs', 'Eleven', 'us'),
    'runway': ('runwayml.com', 'Runway', 'Runway', 'us'),
    'suno': ('suno.com', 'Suno', 'Suno', 'us'),
    'grok': ('x.com', 'X', 'X Corp', 'us'),
    'character-ai': ('character.ai', 'Character AI', 'Character', 'us'),
    'poe': ('poe.com', 'Poe', 'Quora', 'us'),
    'replit': ('replit.com', 'Replit', 'Replit', 'us'),
    'lovable': ('lovable.dev', None, None, 'us'),
    'windsurf': ('windsurf.com', None, None, 'us'),
    'grammarly': ('grammarly.com', 'Grammarly', 'Superhuman', 'us'),
    # Google
    'youtube-premium': ('youtube.com', 'YouTube', 'Google', 'us'),
    'google-one': ('one.google.com', 'Google One', 'Google', 'us'),
    'google-workspace': ('workspace.google.com', 'Google', 'Google', 'us'),
    'google-cloud': ('cloud.google.com', 'Google Cloud', 'Google', 'us'),
    # Music
    'spotify': ('spotify.com', 'Spotify', 'Spotify', 'us'),
    'apple-music': ('music.apple.com', 'Apple Music', 'Apple', 'us'),
    'deezer': ('deezer.com', 'Deezer', 'Deezer', 'us'),
    'tidal': ('tidal.com', 'TIDAL', 'TIDAL', 'us'),
    'soundcloud': ('soundcloud.com', 'SoundCloud', 'SoundCloud', 'us'),
    # Video
    'netflix': ('netflix.com', 'Netflix', 'Netflix', 'us'),
    'disney-plus': ('disneyplus.com', 'Disney+', 'Disney', 'us'),
    'prime-video': ('primevideo.com', 'Amazon Prime Video', 'AMZN', 'us'),
    'apple-tv': ('tv.apple.com', 'Apple TV', 'Apple', 'us'),
    'hbo-max': ('hbomax.com', 'HBO Max', 'Warner', 'us'),
    'crunchyroll': ('crunchyroll.com', 'Crunchyroll', 'Crunchyroll', 'us'),
    'shahid': ('shahid.mbc.net', 'Shahid', 'MBC', 'ae'),
    'osn-plus': ('osnplus.com', 'OSN+', 'Anghami', 'ae'),
    'tapmad': ('tapmad.com', 'tapmad', 'Pi Pakistan', 'pk'),
    'twitch': ('twitch.tv', 'Twitch', 'Twitch', 'us'),
    # Apple and Microsoft
    'apple': ('apple.com', None, None, 'us'),
    'microsoft-365': ('microsoft.com', None, None, 'us'),
    'xbox': ('xbox.com', 'Xbox', 'Microsoft', 'us'),
    # Productivity
    'notion': ('notion.so', 'Notion', 'Notion', 'us'),
    'canva': ('canva.com', 'Canva', 'Canva', 'us'),
    'adobe': ('adobe.com', None, None, 'us'),
    'figma': ('figma.com', 'Figma', 'Figma', 'us'),
    'zoom': ('zoom.us', 'Zoom Workplace', 'Zoom', 'us'),
    'slack': ('slack.com', 'Slack', 'Slack', 'us'),
    'dropbox': ('dropbox.com', 'Dropbox', 'Dropbox', 'us'),
    'linear': ('linear.app', 'Linear Mobile', 'Linear', 'us'),
    'linkedin': ('linkedin.com', 'LinkedIn', 'LinkedIn', 'us'),
    'medium': ('medium.com', 'Medium', 'Medium', 'us'),
    # Developer and hosting
    'github': ('github.com', 'GitHub', 'GitHub', 'us'),
    'vercel': ('vercel.com', None, None, 'us'),
    'railway': ('railway.com', None, None, 'us'),
    'hostinger': ('hostinger.com', None, None, 'us'),
    'netlify': ('netlify.com', None, None, 'us'),
    'render': ('render.com', None, None, 'us'),
    'supabase': ('supabase.com', None, None, 'us'),
    'digitalocean': ('digitalocean.com', None, None, 'us'),
    'aws': ('aws.amazon.com', None, None, 'us'),
    'cloudflare': ('cloudflare.com', None, None, 'us'),
    'namecheap': ('namecheap.com', None, None, 'us'),
    'godaddy': ('godaddy.com', None, None, 'us'),
    'heroku': ('heroku.com', None, None, 'us'),
    'jetbrains': ('jetbrains.com', None, None, 'us'),
    # Learning
    'duolingo': ('duolingo.com', 'Duolingo', 'Duolingo', 'us'),
    'coursera': ('coursera.org', 'Coursera', 'Coursera', 'us'),
    'udemy': ('udemy.com', 'Udemy', 'Udemy', 'us'),
    'skillshare': ('skillshare.com', 'Skillshare', 'Skillshare', 'us'),
    # Gaming
    'playstation-plus': ('playstation.com', 'PlayStation App', 'PlayStation', 'us'),
    'steam': ('store.steampowered.com', 'Steam Mobile', 'Valve', 'us'),
    'nintendo': ('nintendo.com', 'Nintendo Switch App', 'Nintendo', 'us'),
    'discord': ('discord.com', 'Discord', 'Discord', 'us'),
    # Social and dating
    'tinder': ('tinder.com', 'Tinder', 'Tinder', 'us'),
    'bumble': ('bumble.com', 'Bumble', 'Bumble', 'us'),
    'snapchat': ('snapchat.com', 'Snapchat', 'Snap', 'us'),
    'telegram': ('telegram.org', 'Telegram Messenger', 'Telegram', 'us'),
    'patreon': ('patreon.com', 'Patreon', 'Patreon', 'us'),
    'meta-verified': ('meta.com', None, None, 'us'),
    'meta-ads': ('facebook.com', 'Meta Ads Manager', 'Meta', 'us'),
    # Security and VPN
    'nordvpn': ('nordvpn.com', 'NordVPN', 'nord', 'us'),
    'expressvpn': ('expressvpn.com', 'ExpressVPN', 'Express', 'us'),
    'surfshark': ('surfshark.com', 'Surfshark', 'Surfshark', 'us'),
    '1password': ('1password.com', '1Password', 'AgileBits', 'us'),
    'proton': ('proton.me', None, None, 'us'),
    # Health and reading
    'calm': ('calm.com', 'Calm', 'Calm', 'us'),
    'headspace': ('headspace.com', 'Headspace', 'Headspace', 'us'),
    'strava': ('strava.com', 'Strava', 'Strava', 'us'),
    'kindle-unlimited': ('amazon.com', 'Amazon Kindle', 'AMZN', 'us'),
    'audible': ('audible.com', 'Audible', 'Audible', 'us'),
    'scribd': ('scribd.com', 'Scribd', 'Scribd', 'us'),
    # Shopping and services
    'upwork': ('upwork.com', 'Upwork for Freelancers', 'Upwork', 'us'),
    'fiverr': ('fiverr.com', 'Fiverr', 'Fiverr', 'us'),
    # Both store icons are a seasonal sale badge; the website icon is the logo.
    'daraz': ('daraz.pk', None, None, 'pk'),
    'foodpanda': ('foodpanda.pk', 'foodpanda', 'Internet Services', 'pk'),
    'careem': ('careem.com', 'Careem', 'Careem', 'pk'),
    'uber': ('uber.com', 'Uber', 'Uber', 'us'),
    'amazon': ('amazon.com', 'Amazon Shopping', 'AMZN', 'us'),
    'aliexpress': ('aliexpress.com', 'AliExpress', 'Alibaba', 'us'),
    # Not in the catalog: matched by name when a user adds them by hand
    'google-drive': ('drive.google.com', 'Google Drive', 'Google', 'us'),
    'icloud': ('icloud.com', None, None, 'us'),
    'paypal': ('paypal.com', 'PayPal', 'PayPal', 'us'),
    'stripe': ('stripe.com', None, None, 'us'),
    'tiktok': ('tiktok.com', 'TikTok', 'TikTok', 'us'),
    'instagram': ('instagram.com', 'Instagram', 'Instagram', 'us'),
    'facebook': ('facebook.com', 'Facebook', 'Meta', 'us'),
    'whatsapp': ('whatsapp.com', 'WhatsApp Messenger', 'WhatsApp', 'us'),
    'squarespace': ('squarespace.com', None, None, 'us'),
    'wix': ('wix.com', None, None, 'us'),
    'shopify': ('shopify.com', 'Shopify', 'Shopify', 'us'),
    'peacock': ('peacocktv.com', 'Peacock TV', 'Peacock', 'us'),
    'hulu': ('hulu.com', 'Hulu', 'Hulu', 'us'),
    'paramount-plus': ('paramountplus.com', 'Paramount+', 'CBS', 'us'),
    'evernote': ('evernote.com', 'Evernote', 'Evernote', 'us'),
    'todoist': ('todoist.com', 'Todoist', 'Doist', 'us'),
    'zapier': ('zapier.com', None, None, 'us'),
    'mailchimp': ('mailchimp.com', None, None, 'us'),
    'gemini': ('gemini.google.com', 'Google Gemini', 'Google', 'us'),
    'copilot': ('copilot.microsoft.com', 'Microsoft Copilot', 'Microsoft', 'us'),
}

# Tried first, for merchants whose App Store icon or website icon is wrong or
# blurry. "play:<package>" takes the icon from the app's Google Play listing.
DIRECT = {
    'apple': 'https://www.apple.com/apple-touch-icon.png',
    'microsoft-365': 'https://www.microsoft.com/favicon.ico',
    'render': 'https://github.com/render-oss.png?size=256',
}

# Logos drawn edge to edge that need white space around them.
PADDED = {'microsoft-365'}

session = requests.Session()
session.headers['User-Agent'] = UA


def get(url: str, **kw) -> requests.Response | None:
    try:
        r = session.get(url, timeout=20, **kw)
        return r if r.ok else None
    except requests.RequestException:
        return None


def direct_icon(url: str) -> tuple[bytes, str] | None:
    if url.startswith('play:'):
        page = get(f'https://play.google.com/store/apps/details?id={url[5:]}&hl=en')
        found = page and re.search(r'<meta property="og:image" content="([^"]+)"', page.text)
        if not found:
            return None
        url = found.group(1).split('=')[0] + '=s512'
    img = get(url)
    return (img.content, f'direct: {url}') if img and loads(img.content) else None


def app_store_icon(term: str, seller: str, country: str) -> tuple[bytes, str] | None:
    q = urllib.parse.urlencode({'term': term, 'entity': 'software', 'country': country, 'limit': 15})
    r = get(f'https://itunes.apple.com/search?{q}')
    if not r:
        return None
    results = r.json().get('results', [])
    want = term.lower()
    # Prefer an exact name match from the right seller, then any app from that seller.
    ranked = sorted(
        (a for a in results if seller.lower() in (a.get('sellerName', '') + a.get('artistName', '')).lower()),
        key=lambda a: (a.get('trackName', '').lower() != want, not a.get('trackName', '').lower().startswith(want)),
    )
    if not ranked:
        return None
    app = ranked[0]
    art = app.get('artworkUrl512') or app.get('artworkUrl100').replace('100x100bb', '512x512bb')
    img = get(art)
    if not img:
        return None
    return img.content, f"app store: {app['trackName']} ({app.get('sellerName')})"


def site_icon(domain: str) -> tuple[bytes, str] | None:
    page = get(f'https://{domain}/')
    if page and 'html' in page.headers.get('content-type', ''):
        best: tuple[int, str] | None = None
        for tag in re.findall(r'<link\b[^>]*>', page.text[:300_000], flags=re.I):
            rel = re.search(r'rel=["\']([^"\']+)', tag, re.I)
            href = re.search(r'href=["\']([^"\']+)', tag, re.I)
            if not rel or not href or 'icon' not in rel.group(1).lower():
                continue
            url = urllib.parse.urljoin(page.url, href.group(1).replace('&amp;', '&'))
            if url.lower().split('?')[0].endswith('.svg') or 'mask-icon' in rel.group(1).lower():
                continue
            sizes = re.search(r'sizes=["\'](\d+)x', tag, re.I)
            score = int(sizes.group(1)) if sizes else (180 if 'apple-touch' in rel.group(1).lower() else 32)
            if not best or score > best[0]:
                best = (score, url)
        if best and best[0] >= 96:
            img = get(best[1])
            if img and img.content and loads(img.content):
                return img.content, f'site: {best[1]}'
    q = urllib.parse.urlencode({
        'client': 'SOCIAL', 'type': 'FAVICON', 'fallback_opts': 'TYPE,SIZE,URL',
        'url': f'https://{domain}', 'size': 256,
    })
    img = get(f'https://t1.gstatic.com/faviconV2?{q}')
    if img and loads(img.content):
        return img.content, f'google favicon: {domain}'
    return None


def loads(data: bytes) -> Image.Image | None:
    try:
        im = Image.open(io.BytesIO(data))
        if im.format == 'ICO':
            im.size = max(im.ico.sizes())
        im.load()
        return im.convert('RGBA')
    except Exception:
        return None


def normalise(im: Image.Image, pad: bool = False) -> Image.Image:
    w, h = im.size
    side = min(w, h)
    im = im.crop(((w - side) // 2, (h - side) // 2, (w + side) // 2, (h + side) // 2))
    alpha = im.getchannel('A')
    border = [alpha.getpixel((x, y)) for x in range(0, side, max(1, side // 32)) for y in (0, side - 1)]
    border += [alpha.getpixel((x, y)) for y in range(0, side, max(1, side // 32)) for x in (0, side - 1)]
    full_bleed = not pad and sum(a > 250 for a in border) / len(border) > 0.9
    if full_bleed:
        return im.convert('RGB').resize((SIZE, SIZE), Image.LANCZOS)
    box = alpha.getbbox() or (0, 0, side, side)
    logo = im.crop(box)
    scale = SIZE * (0.56 if pad else 0.66) / max(logo.size)
    logo = logo.resize((max(1, round(logo.width * scale)), max(1, round(logo.height * scale))), Image.LANCZOS)
    page = Image.new('RGB', (SIZE, SIZE), '#FFFFFF')
    page.paste(logo, ((SIZE - logo.width) // 2, (SIZE - logo.height) // 2), logo)
    return page


def save(im: Image.Image, path: Path) -> None:
    """256 colours halve the bundle size with no visible change at avatar size."""
    im.quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(path, optimize=True)


def sheet(slugs: list[str], path: Path) -> None:
    cell, cols = 150, 10
    rows = (len(slugs) + cols - 1) // cols
    board = Image.new('RGB', (cols * cell, rows * cell), '#E8E6F0')
    draw = ImageDraw.Draw(board)
    font = ImageFont.load_default(13)
    for i, slug in enumerate(slugs):
        x, y = (i % cols) * cell, (i // cols) * cell
        file = OUT / f'{slug}.png'
        if file.exists():
            tile = Image.open(file).resize((100, 100), Image.LANCZOS)
            mask = Image.new('L', (100, 100), 0)
            ImageDraw.Draw(mask).rounded_rectangle((0, 0, 99, 99), 30, fill=255)
            board.paste(tile, (x + 25, y + 12), mask)
        draw.text((x + cell / 2, y + 130), slug[:20], fill='#1E1745', anchor='mm', font=font)
    board.save(path)


def write_map() -> None:
    files = sorted(p.stem for p in OUT.glob('*.png'))
    lines = [
        '/**',
        ' * Bundled merchant logos, keyed by catalog slug. Generated by',
        ' * scripts/fetch_logos.py: run it again rather than editing this file.',
        ' */',
        'export const logos: Record<string, number> = {',
        *[f"  '{slug}': require('../../assets/logos/{slug}.png')," for slug in files],
        '};',
        '',
    ]
    MAP_FILE.write_text('\n'.join(lines), encoding='utf-8', newline='\n')


def main() -> None:
    sys.stdout.reconfigure(encoding='utf-8')
    raw = Path(sys.argv[1]).resolve()
    raw.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    only = set(sys.argv[2:])
    log = {}
    for slug, (domain, term, seller, country) in SOURCES.items():
        if only and slug not in only:
            continue
        got = direct_icon(DIRECT[slug]) if slug in DIRECT else None
        if not got and term:
            got = app_store_icon(term, seller, country)
            time.sleep(3)  # the iTunes Search API allows about 20 calls a minute
        got = got or site_icon(domain)
        if not got:
            log[slug] = 'MISSING'
            print(f'{slug:18} MISSING')
            continue
        data, source = got
        (raw / f'{slug}.bin').write_bytes(data)
        im = loads(data)
        if not im:
            log[slug] = 'UNREADABLE ' + source
            print(f'{slug:18} UNREADABLE {source}')
            continue
        save(normalise(im, slug in PADDED), OUT / f'{slug}.png')
        log[slug] = f'{source} [{im.size[0]}px]'
        print(f'{slug:18} {log[slug]}')
    (raw / 'sources.json').write_text(json.dumps(log, indent=2), encoding='utf-8')
    sheet(list(SOURCES), raw / 'sheet.png')
    write_map()


if __name__ == '__main__':
    main()
