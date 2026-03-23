from __future__ import annotations

from collections import Counter, deque
from pathlib import Path
import json

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(r'D:\dev\game302')
IMAGE_DIR = ROOT / 'image'
OUT_DIR = ROOT / 'public' / 'assets' / 'imported'
REPORT_PATH = ROOT / 'output' / 'imported-asset-report.json'
CONTACT_PATH = ROOT / 'output' / 'imported-asset-contact-sheet.png'
TS_MANIFEST_PATH = ROOT / 'src' / 'game' / 'data' / 'assetManifest.ts'

ORDERED_TARGETS = [
    'obj_mug_round_ceramic.png',
    'obj_plate_small_glossy.png',
    'obj_bowl_shallow_rim.png',
    'obj_spoon_wood_flat.png',
    'obj_napkin_folded_soft.png',
    'obj_soap_pump_round.png',
    'obj_sponge_dual_layer.png',
    'obj_glass_jar_plain.png',
    'obj_measuring_cup_clear.png',
    'obj_tea_tin_plain.png',
    'obj_notebook_plain_bandless.png',
    'obj_pencil_case_soft.png',
    'obj_scissors_safe.png',
    'alt_scissors_dark_teal.png',
    'alt_scissors_dark_pink.png',
    'obj_keyring_plain.png',
    'obj_coin_pouch_cloth.png',
    'obj_tag_bundle_blank.png',
    'obj_storage_box_small.png',
    'obj_button_card_plain.png',
    'mech_lock_clasp_overlay.png',
    'mech_link_string_pair.png',
    'mech_elastic_band_overlay.png',
    'mech_dust_cover_patch.png',
    'mech_cardboard_divider_panel.png',
    'col_marble_swirl.png',
    'col_leaf_charm.png',
    'col_acorn_charm.png',
    'col_shell_button_round.png',
    'col_folded_note_blank.png',
    'ui_coin_soft_gold.png',
    'ui_hint_bulb_clean.png',
    'ui_unlock_key_simple.png',
    'ui_extra_moves_arrow.png',
    'ui_continue_clock.png',
]

KNOWN_ISSUES = {
    'alt_scissors_dark_teal.png': 'Generated image content does not match tape dispenser prompt. Kept as extra asset and not wired into gameplay.',
    'alt_scissors_dark_pink.png': 'Generated image content does not match charging cable prompt. Kept as extra asset and not wired into gameplay.',
}

OPTIONAL_EXTRA_TARGETS = [
    ('cable', 'obj_charging_cable_soft_loop.png'),
    ('tape', 'obj_tape_dispenser_soft_sage.png'),
]

OBJECT_ASSET_BY_ID = {
    'mug': 'obj_mug_round_ceramic.png',
    'plate': 'obj_plate_small_glossy.png',
    'bowl': 'obj_bowl_shallow_rim.png',
    'spoon': 'obj_spoon_wood_flat.png',
    'napkin': 'obj_napkin_folded_soft.png',
    'jar': 'obj_glass_jar_plain.png',
    'tin': 'obj_tea_tin_plain.png',
    'sponge': 'obj_sponge_dual_layer.png',
    'keyring': 'obj_keyring_plain.png',
    'note': 'col_folded_note_blank.png',
    'notebook': 'obj_notebook_plain_bandless.png',
    'box': 'obj_storage_box_small.png',
    'cable': 'obj_charging_cable_soft_loop.png',
    'tape': 'obj_tape_dispenser_soft_sage.png',
    'tags': 'obj_tag_bundle_blank.png',
    'scissors': 'obj_scissors_safe.png',
    'divider': 'mech_cardboard_divider_panel.png',
    'acorn': 'col_acorn_charm.png',
}

OVERLAY_ASSET_BY_KEY = {
    'lock': 'mech_lock_clasp_overlay.png',
    'link': 'mech_link_string_pair.png',
}

UI_ASSET_BY_KEY = {
    'coin': 'ui_coin_soft_gold.png',
    'hint': 'ui_hint_bulb_clean.png',
}

OBJECT_ASSET_TRANSFORMS = {
    'spoon': {
        'rotation': 1.5707963267948966,
        'widthFactor': 0.9,
        'heightFactor': 0.96,
    },
    'divider': {
        'rotation': 1.5707963267948966,
        'widthFactor': 0.92,
        'heightFactor': 0.96,
    },
    'note': {
        'widthFactor': 0.82,
        'heightFactor': 0.82,
    },
    'acorn': {
        'widthFactor': 0.72,
        'heightFactor': 0.72,
    },
    'keyring': {
        'widthFactor': 0.92,
        'heightFactor': 0.92,
    },
    'cable': {
        'widthFactor': 0.98,
        'heightFactor': 0.9,
    },
}


def dist(a: tuple[int, int, int], b: tuple[int, int, int]) -> float:
    return sum((a[i] - b[i]) ** 2 for i in range(3)) ** 0.5


def palette_from_border(img: Image.Image) -> list[tuple[int, int, int]]:
    w, h = img.size
    px = img.load()
    samples: list[tuple[int, int, int]] = []
    step = max(1, min(w, h) // 128)
    for x in range(0, w, step):
        samples.append(px[x, 0][:3])
        samples.append(px[x, h - 1][:3])
    for y in range(0, h, step):
        samples.append(px[0, y][:3])
        samples.append(px[w - 1, y][:3])

    bins: Counter[tuple[int, int, int]] = Counter()
    bucket_samples: dict[tuple[int, int, int], list[tuple[int, int, int]]] = {}
    for color in samples:
        bucket = tuple((channel // 16) * 16 for channel in color)
        bins[bucket] += 1
        bucket_samples.setdefault(bucket, []).append(color)

    palette: list[tuple[int, int, int]] = []
    for bucket, _ in bins.most_common(8):
        colors = bucket_samples[bucket]
        palette.append(tuple(sum(c[i] for c in colors) // len(colors) for i in range(3)))
    return palette


def remove_background_flood(image: Image.Image) -> Image.Image:
    rgba = image.convert('RGBA')
    w, h = rgba.size
    px = rgba.load()
    palette = palette_from_border(rgba)
    visited = [[False] * w for _ in range(h)]
    bg = [[False] * w for _ in range(h)]
    q: deque[tuple[int, int]] = deque()

    for x in range(w):
        q.append((x, 0))
        q.append((x, h - 1))
    for y in range(h):
        q.append((0, y))
        q.append((w - 1, y))

    while q:
        x, y = q.popleft()
        if visited[y][x]:
            continue
        visited[y][x] = True
        current = px[x, y][:3]
        current_bg_dist = min(dist(current, bgc) for bgc in palette)
        if current_bg_dist > 54:
            continue
        bg[y][x] = True

        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                neighbor = px[nx, ny][:3]
                bg_dist = min(dist(neighbor, bgc) for bgc in palette)
                if bg_dist <= 40 or (bg_dist <= 58 and dist(current, neighbor) <= 18):
                    q.append((nx, ny))

    alpha = Image.new('L', (w, h), 255)
    alpha_px = alpha.load()
    for y in range(h):
        for x in range(w):
            if bg[y][x]:
                alpha_px[x, y] = 0
    alpha = alpha.filter(ImageFilter.GaussianBlur(1.1))

    result = rgba.copy()
    result.putalpha(alpha)
    return result


def remove_background_grabcut(image: Image.Image) -> Image.Image:
    rgba = image.convert('RGBA')
    rgb = np.array(rgba.convert('RGB'))
    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    h, w = bgr.shape[:2]
    border = max(24, int(min(w, h) * 0.08))
    rect = (border, border, max(2, w - border * 2), max(2, h - border * 2))
    mask = np.zeros((h, w), np.uint8)
    bgd_model = np.zeros((1, 65), np.float64)
    fgd_model = np.zeros((1, 65), np.float64)

    cv2.grabCut(bgr, mask, rect, bgd_model, fgd_model, 5, cv2.GC_INIT_WITH_RECT)
    alpha = np.where(
        (mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD),
        255,
        0,
    ).astype('uint8')

    coverage = float((alpha > 16).sum()) / float(w * h)
    if coverage < 0.01 or coverage > 0.65:
        return remove_background_flood(image)

    alpha = cv2.GaussianBlur(alpha, (0, 0), 1.2)
    result = rgba.copy()
    result.putalpha(Image.fromarray(alpha, mode='L'))
    return result


def bbox_from_alpha(image: Image.Image, threshold: int = 16) -> tuple[int, int, int, int] | None:
    alpha = image.getchannel('A')
    mask = alpha.point(lambda value: 255 if value >= threshold else 0)
    return mask.getbbox()


def checkerboard(width: int, height: int, cell: int = 18) -> Image.Image:
    image = Image.new('RGBA', (width, height), (244, 240, 232, 255))
    draw = ImageDraw.Draw(image)
    light = (247, 244, 238, 255)
    dark = (236, 229, 220, 255)
    for y in range(0, height, cell):
        for x in range(0, width, cell):
            draw.rectangle(
                (x, y, x + cell - 1, y + cell - 1),
                fill=light if ((x // cell) + (y // cell)) % 2 == 0 else dark,
            )
    return image


def make_contact_sheet(paths: list[Path]) -> None:
    thumb = 220
    label_h = 30
    cols = 5
    rows = (len(paths) + cols - 1) // cols
    sheet = Image.new('RGBA', (cols * thumb, rows * (thumb + label_h)), (245, 240, 230, 255))

    for index, path in enumerate(paths, start=1):
        tile = Image.open(path).convert('RGBA')
        tile.thumbnail((thumb - 20, thumb - 20))
        col = (index - 1) % cols
        row = (index - 1) // cols
        x = col * thumb
        y = row * (thumb + label_h)
        bg = checkerboard(thumb - 16, thumb - 16)
        sheet.alpha_composite(bg, (x + 8, y + 8))
        dx = x + (thumb - tile.width) // 2
        dy = y + (thumb - tile.height) // 2
        sheet.alpha_composite(tile, (dx, dy))
        ImageDraw.Draw(sheet).text((x + 10, y + thumb + 4), path.stem[:22], fill=(84, 75, 63, 255))

    sheet.save(CONTACT_PATH)


def write_ts_manifest(report: list[dict[str, object]]) -> None:
    manifest_map = {
        item['target']: {
            'url': item['url'],
            'bbox': item['bbox'],
            'wired': item['wired'],
            'issue': item.get('issue'),
        }
        for item in report
    }
    urls = sorted(item['url'] for item in report if item['wired'])
    content = (
        "export interface ImportedAssetMeta {\n"
        "  url: string;\n"
        "  bbox: [number, number, number, number] | null;\n"
        "  wired: boolean;\n"
        "  issue?: string | null;\n"
        "}\n\n"
        "export interface AssetTransformOverride {\n"
        "  rotation?: number;\n"
        "  widthFactor?: number;\n"
        "  heightFactor?: number;\n"
        "}\n\n"
        f"export const importedAssetManifest: Record<string, ImportedAssetMeta> = {json.dumps(manifest_map, indent=2)} as const;\n\n"
        f"export const objectAssetById: Record<string, string> = {json.dumps(OBJECT_ASSET_BY_ID, indent=2)} as const;\n\n"
        f"export const overlayAssetByKey: Record<string, string> = {json.dumps(OVERLAY_ASSET_BY_KEY, indent=2)} as const;\n\n"
        f"export const uiAssetByKey: Record<string, string> = {json.dumps(UI_ASSET_BY_KEY, indent=2)} as const;\n\n"
        f"export const objectAssetTransforms: Record<string, AssetTransformOverride> = {json.dumps(OBJECT_ASSET_TRANSFORMS, indent=2)} as const;\n\n"
        f"export const allImportedAssetUrls: string[] = {json.dumps(urls, indent=2)};\n"
    )
    TS_MANIFEST_PATH.write_text(content, encoding='utf-8')


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    REPORT_PATH.parent.mkdir(parents=True, exist_ok=True)

    source_files = sorted(IMAGE_DIR.glob('*.png'), key=lambda path: (path.stat().st_mtime, path.name))
    extra_count = len(source_files) - len(ORDERED_TARGETS)
    if extra_count < 0 or extra_count > len(OPTIONAL_EXTRA_TARGETS):
        raise SystemExit(
            f'Expected {len(ORDERED_TARGETS)} base input PNGs up to {len(ORDERED_TARGETS) + len(OPTIONAL_EXTRA_TARGETS)} including optional extras, but found {len(source_files)}.'
        )

    ordered_sources = source_files[:len(ORDERED_TARGETS)]
    extra_sources = source_files[len(ORDERED_TARGETS):]

    report: list[dict[str, object]] = []
    output_paths: list[Path] = []

    for index, (source_path, target_name) in enumerate(zip(ordered_sources, ORDERED_TARGETS), start=1):
        cleaned = remove_background_grabcut(Image.open(source_path))
        target_path = OUT_DIR / target_name
        cleaned.save(target_path)
        output_paths.append(target_path)

        bbox = bbox_from_alpha(cleaned)
        report.append({
            'index': index,
            'source': source_path.name,
            'target': target_name,
            'url': f'/assets/imported/{target_name}',
            'size': list(cleaned.size),
            'bbox': list(bbox) if bbox else None,
            'wired': not target_name.startswith('alt_'),
            'issue': KNOWN_ISSUES.get(target_name),
        })

    for (extra_key, target_name), source_path in zip(OPTIONAL_EXTRA_TARGETS, extra_sources):
        cleaned = remove_background_grabcut(Image.open(source_path))
        target_path = OUT_DIR / target_name
        cleaned.save(target_path)
        output_paths.append(target_path)

        bbox = bbox_from_alpha(cleaned)
        report.append({
            'index': len(report) + 1,
            'source': source_path.name,
            'target': target_name,
            'url': f'/assets/imported/{target_name}',
            'size': list(cleaned.size),
            'bbox': list(bbox) if bbox else None,
            'wired': True,
            'issue': None,
        })

    REPORT_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    write_ts_manifest(report)
    make_contact_sheet(output_paths)
    print(f'Processed {len(report)} assets into {OUT_DIR}')
    print(f'Report: {REPORT_PATH}')
    print(f'Manifest: {TS_MANIFEST_PATH}')
    print(f'Contact sheet: {CONTACT_PATH}')


if __name__ == '__main__':
    main()


