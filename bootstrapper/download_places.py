#!/usr/bin/env python3
"""Download .rbxl places from URLs into places/.

Usage:
    python download_places.py urls.txt
    python download_places.py "https://example.com/game.rbxl" "https://example.com/game2.rbxl"
"""
import os
import sys
import urllib.request
from pathlib import Path

OUT = Path(__file__).parent / "places"
OUT.mkdir(exist_ok=True)

urls = []
if len(sys.argv) > 1 and sys.argv[1].endswith(".txt"):
    with open(sys.argv[1]) as f:
        urls = [l.strip() for l in f if l.strip() and not l.startswith("#")]
else:
    urls = sys.argv[1:]

for u in urls:
    name = u.split("/")[-1].split("?")[0]
    if not name:
        name = "place.rbxl"
    dest = OUT / name
    print(f"downloading {name} ...")
    try:
        urllib.request.urlretrieve(u, dest)
        print(f"  -> {dest} ({dest.stat().st_size} bytes)")
    except Exception as e:
        print(f"  FAILED: {e}")

print("Done. Drop files into places/ and run bootstrapper.py")
