"""Build every CardSweep icon asset from the approved icon artwork.

Usage (from the repo root):
    python scripts/build_icons.py

Reads brand/icon/source/cardsweep-icon-approved.png and writes:
  - brand/icon/                         master, store, preview and video assets
  - mobile/android/app/src/main/res/    adaptive and legacy launcher icons
  - mobile/ios/.../AppIcon.appiconset/  the iOS app icon
  - mobile/assets/store/                Play Store icons
  - mobile/assets/brand/                the in-app logo mark

The artwork is a rounded square on a white page. The script keeps the card and
sweep exactly as drawn: it rebuilds the violet background as the same diagonal
gradient, then separates the card and sweep from it as a transparent layer.
Nothing is redrawn or approximated, so the icon can be rebuilt any time the
approved artwork changes.

Needs Pillow, numpy and scipy.
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'brand/icon/source/cardsweep-icon-approved.png'
BRAND = ROOT / 'brand/icon'
RES = ROOT / 'mobile/android/app/src/main/res'
IOS_ICON = ROOT / 'mobile/ios/SubTrack/Images.xcassets/AppIcon.appiconset/icon-1024.png'
STORE = ROOT / 'mobile/assets/store'
APP_ASSETS = ROOT / 'mobile/assets/brand'

# Share of the icon's side used for the corner radius of the rounded square.
CORNER = 0.23
# Android adaptive icon: 108dp canvas, 72dp visible, 66dp safe circle.
ADAPTIVE_DP, VISIBLE_DP, SAFE_DP = 108, 72, 66
DENSITIES = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
# Gap cut between the card and the sweep in the one-colour themed icon,
# in source pixels (about 1dp at launcher size).
MONO_GAP = 14


def load_source():
    rgb = np.asarray(Image.open(SOURCE).convert('RGB')).astype(np.float64)
    ys, xs = np.where(rgb.min(axis=2) < 200)
    left, right, top, bottom = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    box = dict(left=left, right=right, top=top, bottom=bottom,
               cx=(left + right) / 2, cy=(top + bottom) / 2,
               side=((right - left) + (bottom - top)) / 2)
    return rgb, box


def fit_background(rgb, box):
    """Fit the violet background as a linear gradient: colour = a + b*x + c*y."""
    radius = CORNER * box['side']
    xs, ys = [], []
    inner_x = np.arange(int(box['left'] + radius + 20), int(box['right'] - radius - 20))
    inner_y = np.arange(int(box['top'] + radius + 20), int(box['bottom'] - radius - 20))
    for inset in range(45, 110, 4):
        for y in (box['top'] + inset, box['bottom'] - inset):
            xs.extend(inner_x)
            ys.extend([int(y)] * len(inner_x))
        for x in (box['left'] + inset, box['right'] - inset):
            xs.extend([int(x)] * len(inner_y))
            ys.extend(inner_y)
    xs, ys = np.array(xs), np.array(ys)
    samples = rgb[ys, xs]
    keep = samples.max(axis=1) < 140  # drop the sweep where it nears the edge
    design = np.column_stack([np.ones(keep.sum()), xs[keep], ys[keep]])
    coef, *_ = np.linalg.lstsq(design, samples[keep], rcond=None)
    residual = np.abs(design @ coef - samples[keep]).mean()
    print(f'background gradient fitted, mean error {residual:.1f}/255')
    return coef


def background_at(coef, xs, ys):
    return coef[0] + xs[..., None] * coef[1] + ys[..., None] * coef[2]


def extract_artwork(rgb, box, coef):
    """Separate the card and sweep from the background as straight RGBA."""
    h, w, _ = rgb.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float64)
    bg = background_at(coef, xx, yy)
    distance = np.linalg.norm(rgb - bg, axis=2)
    alpha = np.clip((distance - 22) / (200 - 22), 0, 1)

    # Only look inside the rounded square, kept clear of its white page.
    # The artwork never comes this close to the icon's edge.
    inset = 40
    page = Image.new('L', (w, h), 0)
    ImageDraw.Draw(page).rounded_rectangle(
        (box['left'] + inset, box['top'] + inset, box['right'] - inset, box['bottom'] - inset),
        radius=CORNER * box['side'] - inset, fill=255)
    alpha[np.asarray(page) == 0] = 0

    solid = ndimage.binary_fill_holes(alpha > 0.5)
    solid = keep_large_parts(solid)
    alpha[ndimage.binary_erosion(solid, iterations=3)] = 1  # card details stay opaque
    alpha[~ndimage.binary_dilation(solid, iterations=4)] = 0  # drop background grain

    safe = np.maximum(alpha, 1e-6)[..., None]
    colour = np.clip(bg + (rgb - bg) / safe, 0, 255)
    rgba = np.dstack([colour, alpha * 255]).round().astype(np.uint8)
    return rgba, solid


def keep_large_parts(mask, min_pixels=2000):
    labels, count = ndimage.label(mask)
    sizes = ndimage.sum(mask, labels, range(1, count + 1))
    return np.isin(labels, [i + 1 for i, s in enumerate(sizes) if s >= min_pixels])


def monochrome_alpha(rgba, solid):
    """One-colour silhouette: card with its details cut out, sweep set apart."""
    rgb = rgba[..., :3].astype(np.float64)
    alpha = rgba[..., 3] / 255
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    sweep = solid & (r > 150) & (r - b > 60)
    sweep = keep_large_parts(ndimage.binary_opening(sweep, iterations=2))
    luminance = 0.299 * r + 0.587 * g + 0.114 * b
    details = solid & ~sweep & (luminance < 125)
    details = ndimage.binary_erosion(solid, iterations=6) & details
    gap = ndimage.binary_dilation(sweep, iterations=MONO_GAP) & ~sweep
    shape = alpha.copy()
    shape[details | gap] = 0
    return shape


def crop_square(image, box, scale_of_icon):
    """Crop a square around the icon centre, `scale_of_icon` times the icon side."""
    half = box['side'] * scale_of_icon / 2
    region = (box['cx'] - half, box['cy'] - half, box['cx'] + half, box['cy'] + half)
    size = round(half * 2)
    canvas = Image.new(image.mode, (size, size), (0, 0, 0, 0) if image.mode == 'RGBA' else 0)
    left, top = round(region[0]), round(region[1])
    canvas.paste(image, (-left, -top))
    return canvas


def render_background(coef, box, size, scale_of_icon):
    """The background gradient over a square `scale_of_icon` times the icon side."""
    span = box['side'] * scale_of_icon
    steps = (np.arange(size) + 0.5) / size - 0.5
    xs = box['cx'] + steps[None, :] * span
    ys = box['cy'] + steps[:, None] * span
    xs, ys = np.broadcast_arrays(xs, ys)
    colour = np.clip(background_at(coef, xs, ys), 0, 255).round().astype(np.uint8)
    return Image.fromarray(colour).convert('RGBA')


def artwork_layer(art, box, size, scale_of_icon):
    return crop_square(art, box, scale_of_icon).resize((size, size), Image.LANCZOS)


def full_bleed(coef, art, box, size):
    image = render_background(coef, box, size, 1)
    image.alpha_composite(artwork_layer(art, box, size, 1))
    return image.convert('RGB')


def shape_mask(size, shape):
    """Anti-aliased rounded-square or circle mask, drawn at 4x and reduced."""
    big = size * 4
    mask = Image.new('L', (big, big), 0)
    draw = ImageDraw.Draw(mask)
    if shape == 'circle':
        draw.ellipse((0, 0, big - 1, big - 1), fill=255)
    else:
        draw.rounded_rectangle((0, 0, big - 1, big - 1), radius=round(CORNER * big), fill=255)
    return mask.resize((size, size), Image.LANCZOS)


def shaped(image, shape):
    result = image.convert('RGBA')
    result.putalpha(shape_mask(image.width, shape))
    return result


def max_radius(art, box):
    """Farthest artwork pixel from the icon centre, as a share of half the side."""
    alpha = np.asarray(art)[..., 3]
    ys, xs = np.where(alpha > 64)
    return np.hypot(xs - box['cx'], ys - box['cy']).max() / (box['side'] / 2)


def save(image, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, optimize=True)
    print('wrote', path.relative_to(ROOT))


def main():
    rgb, box = load_source()
    coef = fit_background(rgb, box)
    rgba, solid = extract_artwork(rgb, box, coef)
    art = Image.fromarray(rgba)
    mono = np.zeros_like(rgba)
    mono[..., :3] = 255
    mono[..., 3] = (monochrome_alpha(rgba, solid) * 255).round().astype(np.uint8)
    mono = Image.fromarray(mono)

    reach = max_radius(art, box)
    print(f'artwork reaches {reach:.3f} of the half side from the centre')

    # Adaptive icon: the approved icon square fills the 72dp visible area, unless
    # the artwork would leave the 66dp safe circle, then it shrinks to fit.
    safe_share = (SAFE_DP / VISIBLE_DP) * 0.98
    icon_in_visible = min(1, safe_share / reach)
    adaptive_scale = (ADAPTIVE_DP / VISIBLE_DP) / icon_in_visible
    print(f'adaptive artwork scale {icon_in_visible:.3f} of the visible area')

    # Brand folder: masters, previews and the layers the video needs.
    master = full_bleed(coef, art, box, 1024)
    save(master, BRAND / 'cardsweep-icon-1024.png')
    for size in (512, 192, 48):
        save(master.resize((size, size), Image.LANCZOS), BRAND / f'cardsweep-icon-{size}.png')
    rounded = shaped(master, 'rounded')
    save(rounded, BRAND / 'cardsweep-icon-rounded-1024.png')
    save(artwork_layer(art, box, 1024, 1), BRAND / 'cardsweep-mark-transparent-1024.png')
    save(render_background(coef, box, 1024, 1).convert('RGB'), BRAND / 'cardsweep-background-1024.png')

    circle_source = Image.new('RGBA', (512, 512))
    circle_source.alpha_composite(render_background(coef, box, 512, adaptive_scale * VISIBLE_DP / ADAPTIVE_DP))
    circle_source.alpha_composite(artwork_layer(art, box, 512, adaptive_scale * VISIBLE_DP / ADAPTIVE_DP))
    save(shaped(circle_source, 'circle'), BRAND / 'cardsweep-icon-circle-512.png')

    themed = Image.new('RGBA', (512, 512), (0xF3, 0xEE, 0xFF, 255))
    ink = Image.new('RGBA', (512, 512), (0x1E, 0x17, 0x45, 255))
    ink.putalpha(artwork_layer(mono, box, 512, adaptive_scale * VISIBLE_DP / ADAPTIVE_DP).getchannel('A'))
    themed.alpha_composite(ink)
    save(shaped(themed, 'circle'), BRAND / 'cardsweep-icon-themed-preview-512.png')

    for name, layer in (('foreground', art), ('monochrome', mono)):
        save(artwork_layer(layer, box, 432, adaptive_scale), BRAND / f'android/ic_launcher_{name}-432.png')
    save(render_background(coef, box, 432, adaptive_scale), BRAND / 'android/ic_launcher_background-432.png')

    # Android launcher resources.
    for density, factor in DENSITIES.items():
        layer_size = round(ADAPTIVE_DP * factor)
        folder = RES / f'drawable-{density}'
        save(artwork_layer(art, box, layer_size, adaptive_scale), folder / 'ic_launcher_foreground.png')
        save(artwork_layer(mono, box, layer_size, adaptive_scale), folder / 'ic_launcher_monochrome.png')
        save(render_background(coef, box, layer_size, adaptive_scale), folder / 'ic_launcher_background.png')
        legacy = master.resize((round(48 * factor),) * 2, Image.LANCZOS)
        save(shaped(legacy, 'rounded'), RES / f'mipmap-{density}/ic_launcher.png')
        legacy_round = circle_source.resize((round(48 * factor),) * 2, Image.LANCZOS)
        save(shaped(legacy_round, 'circle'), RES / f'mipmap-{density}/ic_launcher_round.png')

    # iOS, Play Store and the in-app logo.
    save(master, IOS_ICON)
    save(master, STORE / 'icon-preview-1024.png')
    save(master.resize((512, 512), Image.LANCZOS), STORE / 'play-icon-512.png')
    save(rounded.resize((192, 192), Image.LANCZOS), APP_ASSETS / 'cardsweep-icon.png')

    mid = np.clip(background_at(coef, np.array(box['cx']), np.array(box['cy'])), 0, 255)
    print('background centre colour #%02X%02X%02X' % tuple(int(round(v)) for v in mid))


if __name__ == '__main__':
    main()
