"""Prepare locally hosted, attributed planet maps. Run with Python + Pillow."""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from urllib.request import Request, urlopen

from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / "public" / "textures"
MAPS = {
    "earth": "2k_earth_daymap.jpg",
    "earth-night": "2k_earth_nightmap.jpg",
    "earth-clouds": "2k_earth_clouds.jpg",
    "mercury": "2k_mercury.jpg",
    "venus": "2k_venus_atmosphere.jpg",
    "mars": "2k_mars.jpg",
    "jupiter": "2k_jupiter.jpg",
    "saturn": "2k_saturn.jpg",
    "uranus": "2k_uranus.jpg",
    "neptune": "2k_neptune.jpg",
    "moon": "2k_moon.jpg",
}


def prepare(item):
    name, source = item
    request = Request(
        f"https://www.solarsystemscope.com/textures/download/{source}",
        headers={"User-Agent": "CosmicObservatory/1.0 (attributed texture preparation)"},
    )
    with urlopen(request, timeout=60) as response:
        original = Image.open(BytesIO(response.read())).convert("RGB")
    for width in (512, 1024):
        directory = ROOT / str(width)
        directory.mkdir(parents=True, exist_ok=True)
        path = directory / f"{name}.webp"
        original.resize((width, width // 2), Image.Resampling.LANCZOS).save(
            path, "WEBP", quality=86, method=6
        )
    return name


if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=3) as pool:
        for name in pool.map(prepare, MAPS.items()):
            print(f"Prepared {name}: 512px + 1024px")
    print(f"Total texture payload: {sum(p.stat().st_size for p in ROOT.rglob('*.webp')) / 1024:.0f} KB")
