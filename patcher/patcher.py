#!/usr/bin/env python3
"""Patch the last Roblox build to point at Coblox (coblox.com) instead of roblox.com.

Replaces the ASCII string "roblox.com" (10 bytes) with "coblox.com" (10 bytes)
in the client binaries. Same length => offsets stay valid.
Output: patched/ copy of the build with patched binaries.
"""
import argparse
import shutil
import sys
from pathlib import Path

DEFAULT_BUILD = None
OLD = b"roblox.com"
NEW = b"coblox.com"

TARGETS = ["RobloxPlayerBeta.exe", "RobloxPlayerBeta.dll", "RobloxCrashHandler.exe"]


def patch_file(src, dst):
    data = src.read_bytes()
    count = data.count(OLD)
    if count == 0:
        print(f"  {src.name}: no occurrences of {OLD!r}")
        shutil.copy2(src, dst)
        return 0
    patched = data.replace(OLD, NEW)
    dst.write_bytes(patched)
    print(f"  {src.name}: patched {count} occurrence(s)")
    return count


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--build", default=DEFAULT_BUILD, help="path to the Roblox build folder (required)")
    ap.add_argument("--out", default=None, help="output folder (default: <repo>/patched)")
    args = ap.parse_args()
    if not args.build:
        ap.error("--build is required (example: --build %LOCALAPPDATA%\\Bloxstrap\\Versions\\version-c1f9d027352b4852)")

    build = Path(args.build)
    if not build.exists():
        print(f"[!] build not found: {build}")
        sys.exit(1)

    out = Path(args.out) if args.out else (Path(__file__).parent.parent / "patched")
    if out.exists():
        print(f"[*] removing existing {out}")
        shutil.rmtree(out)
    out.mkdir(parents=True)

    total = 0
    for item in build.iterdir():
        dst = out / item.name
        if item.is_dir():
            shutil.copytree(item, dst)
        elif item.name in TARGETS:
            total += patch_file(item, dst)
        else:
            shutil.copy2(item, dst)

    # Append Coblox cert to the CA bundle so the client trusts our HTTPS server
    cert_path = Path(__file__).parent.parent / 'server' / 'certs' / 'coblox.crt'
    src_cacert = build / 'ssl' / 'cacert.pem'
    dst_cacert = out / 'ssl' / 'cacert.pem'
    if src_cacert.exists():
        dst_cacert.parent.mkdir(parents=True, exist_ok=True)
        data = src_cacert.read_bytes()
        if cert_path.exists():
            data += b'\n' + cert_path.read_bytes()
        dst_cacert.write_bytes(data)
        print('[*] CA bundle updated with Coblox cert')
    print(f"[*] done. total patches: {total}")
    print(f"[*] patched build: {out}")
    print("[*] run hostspatch.bat (admin) to map coblox.com -> 127.0.0.1")


if __name__ == "__main__":
    main()
