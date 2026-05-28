#!/usr/bin/env python3
"""
Build script: concatena /src/* + /data/data.json en /dist/gestion_mp_hhha.html
autocontenido. Sin dependencias externas.

Uso:
    python3 build.py
"""
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
DATA = ROOT / "data" / "data.json"
OUT_DIR = ROOT / "dist"
OUT = OUT_DIR / "gestion_mp_hhha.html"

MAX_BYTES = 2 * 1024 * 1024  # 2 MB objetivo CLAUDE.md §4


def read_text(p: Path) -> str:
    return p.read_text(encoding="utf-8")


def safe_for_script(js: str) -> str:
    """Evita romper la salida HTML si el JS contiene literalmente </script>."""
    return js.replace("</script>", "<\\/script>")


def safe_json_for_script(json_text: str) -> str:
    """Misma protección, además normaliza espacios externos."""
    # JSON.parse acepta <, > sin escapar. Solo nos protegemos del cierre </script>.
    return json_text.strip().replace("</script>", "<\\/script>")


def main() -> int:
    if not SRC.exists():
        print(f"ERROR: no existe {SRC}", file=sys.stderr)
        return 1
    if not DATA.exists():
        print(f"ERROR: no existe {DATA}", file=sys.stderr)
        return 1

    OUT_DIR.mkdir(parents=True, exist_ok=True)

    html = read_text(SRC / "index.html")
    css = read_text(SRC / "styles.css")
    grabador = safe_for_script(read_text(SRC / "grabador.js"))
    app = safe_for_script(read_text(SRC / "app.js"))
    data = safe_json_for_script(read_text(DATA))

    # 1) Reemplazar <link rel="stylesheet" href="./styles.css"> por <style>...</style>
    html = re.sub(
        r'<link[^>]+href="\./styles\.css"[^>]*>',
        lambda m: f"<style>\n{css}\n</style>",
        html,
        count=1,
    )

    # 2) Reemplazar <script src="./grabador.js"></script>
    html = re.sub(
        r'<script src="\./grabador\.js"></script>',
        lambda m: f"<script>\n{grabador}\n</script>",
        html,
        count=1,
    )

    # 3) Reemplazar <script src="./app.js"></script>
    html = re.sub(
        r'<script src="\./app\.js"></script>',
        lambda m: f"<script>\n{app}\n</script>",
        html,
        count=1,
    )

    # 4) Inyectar datos dentro del <script type="application/json" id="data">
    pattern = re.compile(
        r'(<script type="application/json" id="data">)([\s\S]*?)(</script>)',
        re.MULTILINE,
    )
    if not pattern.search(html):
        print("ERROR: no se encontró el bloque <script id='data'>", file=sys.stderr)
        return 2
    html = pattern.sub(lambda m: f"{m.group(1)}\n{data}\n{m.group(3)}", html, count=1)

    OUT.write_bytes(html.encode("utf-8"))
    size = OUT.stat().st_size
    print(f"✓ build OK · {OUT.relative_to(ROOT)} · {size:,} bytes ({size/1024:.1f} KiB)")
    if size > MAX_BYTES:
        print(f"AVISO: tamaño {size:,} excede objetivo {MAX_BYTES:,} bytes (CLAUDE.md §4)", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
