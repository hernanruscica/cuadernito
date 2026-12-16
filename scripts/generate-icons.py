"""Genera los PNG de Cuadernito a partir del SVG original.

Requiere Inkscape y Pillow. Uso: python3 scripts/generate-icons.py
"""
import re
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE_SVG = ROOT / "src" / "assets" / "cuadernito-512x512.svg"
PUBLIC = ROOT / "public"
IMAGES = PUBLIC / "images"

INK = "#200d0d"
CREAM = "#FAFAEE"
APP_BG = "#EBF4FF"


def render(svg_path: Path, png_path: Path, width: int, height: int | None = None) -> None:
    height = height or width
    subprocess.run(
        [
            "inkscape",
            str(svg_path),
            "--export-type=png",
            f"--export-filename={png_path}",
            "-w",
            str(width),
            "-h",
            str(height),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def full_logo_svg(transparent_page: bool = False) -> str:
    """SVG original sin la imagen raster oculta (el logo es 100% vectorial)."""
    svg = SOURCE_SVG.read_text()
    svg = re.sub(r"<image\b[^>]*?/>", "", svg, flags=re.S)
    if not transparent_page:
        match = re.search(r'<rect\b[^>]*id="rect354"[^>]*/>', svg, flags=re.S)
        if not match:
            raise RuntimeError("No se encontró la tapa del cuaderno en el SVG")
        rect = match.group(0)
        svg = svg.replace(rect, rect.replace("fill:none", f"fill:{CREAM}", 1))
    return svg


def mark_svg(size: int = 64, lines: int = 2, stroke: float = 4.0, rings: int = 3) -> str:
    """Versión simplificada para tamaños chicos: trazos más gruesos y menos anillos."""
    ring_ys = [17, 33, 49] if rings == 3 else [13, 25, 37, 49]
    ring_svg = "".join(
        f'<ellipse cx="10.5" cy="{y}" rx="6.2" ry="4.0" fill="none" '
        f'stroke="{INK}" stroke-width="{stroke * 0.8:.2f}"/>'
        for y in ring_ys
    )
    lines_svg = ""
    if lines >= 2:
        lines_svg = (
            f'<path d="M 24,18 L 51,18 M 24,25.5 L 51,25.5" fill="none" '
            f'stroke="{INK}" stroke-width="{stroke * 0.7:.2f}" stroke-linecap="round"/>'
        )
    elif lines == 1:
        lines_svg = (
            f'<path d="M 24,22 L 51,22" fill="none" '
            f'stroke="{INK}" stroke-width="{stroke * 0.7:.2f}" stroke-linecap="round"/>'
        )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 64 64">
<rect x="13.5" y="7" width="43" height="50" fill="{CREAM}" stroke="{INK}" stroke-width="{stroke}" stroke-linejoin="round"/>
{lines_svg}
{ring_svg}
<ellipse cx="26" cy="40" rx="4.1" ry="7.0" fill="{INK}"/>
<ellipse cx="45.5" cy="38.2" rx="4.3" ry="7.3" fill="{INK}"/>
<path d="M 31.8,46.2 Q 35.8,50.8 39.8,46.2" fill="none" stroke="{INK}" stroke-width="{stroke * 0.75:.2f}" stroke-linecap="round" stroke-linejoin="round"/>
</svg>'''


def favicon16_svg() -> str:
    """Dibujo pensado en la grilla de 16 px: sin renglones, face más despejada."""
    rings = "".join(
        f'<ellipse cx="4.1" cy="{y}" rx="1.9" ry="1.35" fill="none" '
        f'stroke="{INK}" stroke-width="0.85"/>'
        for y in (3.9, 8.0, 12.0)
    )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
<rect x="0" y="0" width="16" height="16" fill="{CREAM}"/>
<rect x="4.3" y="1.6" width="10.2" height="12.8" fill="{CREAM}" stroke="{INK}" stroke-width="1" stroke-linejoin="round"/>
{rings}
<ellipse cx="8.0" cy="8.2" rx="1.05" ry="2.0" fill="{INK}"/>
<ellipse cx="11.9" cy="7.9" rx="1.05" ry="2.0" fill="{INK}"/>
<path d="M 9.4,10.4 Q 10.45,11.7 11.5,10.4" fill="none" stroke="{INK}" stroke-width="0.95" stroke-linecap="round"/>
</svg>'''


def centered_on_canvas(logo: Image.Image, size: int, art_fraction: float, bg: str) -> Image.Image:
    """Recorta el arte, lo centra y lo compone sobre un fondo sólido."""
    alpha = logo.getchannel("A")
    bbox = alpha.getbbox()
    if bbox is None:
        raise RuntimeError("El logo renderizado está vacío")
    art = logo.crop(bbox)
    scale = (size * art_fraction) / max(art.width, art.height)
    resized = art.resize(
        (max(1, round(art.width * scale)), max(1, round(art.height * scale))),
        Image.LANCZOS,
    )
    canvas = Image.new("RGBA", (size, size), bg)
    canvas.alpha_composite(resized, ((size - resized.width) // 2, (size - resized.height) // 2))
    return canvas


def main() -> None:
    with tempfile.TemporaryDirectory(prefix="cuadernito-icons-") as tmp:
        tmp_path = Path(tmp)

        # Logo completo con la hoja rellena en crema (fondo exterior transparente).
        full_svg = tmp_path / "full.svg"
        full_svg.write_text(full_logo_svg())
        full_big = tmp_path / "full-big.png"
        render(full_svg, full_big, 2048)
        full = Image.open(full_big).convert("RGBA")

        # Splash / logo principal: fondo transparente.
        splash = full.resize((512, 512), Image.LANCZOS)
        splash.save(IMAGES / "Cuadernitoapp.png", optimize=True)

        # Iconos de app (PWA "any"): fondo pastel sólido, logo centrado al 80 %.
        for size in (192, 512):
            icon = centered_on_canvas(full, size, 0.80, APP_BG)
            icon.convert("RGB").save(PUBLIC / f"android-chrome-{size}x{size}.png", optimize=True)

        # Maskable: fondo lleno y logo dentro de la zona segura (círculo del 80 %).
        maskable = centered_on_canvas(full, 512, 0.55, APP_BG)
        maskable.convert("RGB").save(PUBLIC / "maskable-icon-512x512.png", optimize=True)

        # Apple touch icon: sin transparencia (iOS pinta negro si hay alfa).
        apple = centered_on_canvas(full, 180, 0.82, CREAM)
        apple.convert("RGB").save(PUBLIC / "apple-touch-icon.png", optimize=True)

        # Logo de la barra inferior: fondo transparente y trazo reforzado para 70 px.
        bar_svg = tmp_path / "bar.svg"
        bar_svg.write_text(mark_svg(256, lines=2, stroke=4.0, rings=4))
        render(bar_svg, IMAGES / "Cuadernito-logo-barra.png", 256)

        # Favicons: versiones simplificadas para que se lean bien en 16/32/48 px.
        fav32_svg = tmp_path / "fav32.svg"
        fav32_svg.write_text(mark_svg(32, lines=2, stroke=4.0, rings=3))
        fav32 = tmp_path / "fav32.png"
        render(fav32_svg, fav32, 32)
        Image.open(fav32).convert("RGB").save(PUBLIC / "favicon-32x32.png", optimize=True)

        fav48_svg = tmp_path / "fav48.svg"
        fav48_svg.write_text(mark_svg(48, lines=2, stroke=4.0, rings=4))
        fav48 = tmp_path / "fav48.png"
        render(fav48_svg, fav48, 48)

        fav16_svg = tmp_path / "fav16.svg"
        fav16_svg.write_text(favicon16_svg())
        fav16 = tmp_path / "fav16.png"
        render(fav16_svg, fav16, 16)
        Image.open(fav16).convert("RGB").save(PUBLIC / "favicon-16x16.png", optimize=True)

        ico_frames = [
            Image.open(fav48).convert("RGBA"),
            Image.open(fav32).convert("RGBA"),
            Image.open(fav16).convert("RGBA"),
        ]
        ico_frames[0].save(
            PUBLIC / "favicon.ico",
            format="ICO",
            sizes=[(48, 48), (32, 32), (16, 16)],
            append_images=ico_frames[1:],
        )


if __name__ == "__main__":
    main()
