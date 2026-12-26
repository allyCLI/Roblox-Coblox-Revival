#!/usr/bin/env python3
"""Coblox client bootstrapper (2026).

Launches the local Roblox client build against the revival server.
Usage:
    python bootstrapper.py            # interactive
    python bootstrapper.py --place 1  # join place id 1
    python bootstrapper.py --list     # list places on server
"""
import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

CONFIG_PATH = Path(__file__).parent / "config.json"
DEFAULT_CONFIG = {
    "buildPath": "",
    "serverUrl": "http://localhost:4000",
    "placesDir": "places",
    "placeId": None,
    "patchHosts": True,
}

HOSTS_ENTRIES = [
    "127.0.0.1 roblox.com",
    "127.0.0.1 www.roblox.com",
    "127.0.0.1 api.roblox.com",
    "127.0.0.1 clientsettings.roblox.com",
    "127.0.0.1 assetdelivery.roblox.com",
    "127.0.0.1 coblox.com",
    "127.0.0.1 www.coblox.com",
    "127.0.0.1 api.coblox.com",
    "127.0.0.1 clientsettings.coblox.com",
    "127.0.0.1 assetdelivery.coblox.com",
]


def load_config():
    if CONFIG_PATH.exists():
        with open(CONFIG_PATH) as f:
            cfg = json.load(f)
        for k, v in DEFAULT_CONFIG.items():
            cfg.setdefault(k, v)
        return cfg
    with open(CONFIG_PATH, "w") as f:
        json.dump(DEFAULT_CONFIG, f, indent=2)
    return dict(DEFAULT_CONFIG)


def save_config(cfg):
    with open(CONFIG_PATH, "w") as f:
        json.dump(cfg, f, indent=2)


def find_client_exe(build_path):
    if not build_path:
        raise ValueError("buildPath is not configured; pass --build <version folder> or edit bootstrapper/config.json")
    p = Path(build_path) / "RobloxPlayerBeta.exe"
    if not p.exists():
        raise FileNotFoundError(f"RobloxPlayerBeta.exe not found in {build_path}")
    return p


def patch_hosts(cfg):
    if not cfg.get("patchHosts"):
        return
    hosts = Path(r"C:\Windows\System32\drivers\etc\hosts")
    try:
        text = hosts.read_text()
    except PermissionError:
        print("[!] Need admin rights to edit hosts. Run hostspatch.bat as admin.")
        return
    changed = False
    for entry in HOSTS_ENTRIES:
        if entry not in text:
            text += "\n" + entry
            changed = True
    if changed:
        try:
            hosts.write_text(text)
            print("[+] hosts patched -> 127.0.0.1")
        except PermissionError:
            print("[!] Cannot write hosts (admin required). Run hostspatch.bat as admin.")
    else:
        print("[=] hosts already patched")


def list_places(cfg):
    places_dir = Path(cfg["placesDir"])
    if not places_dir.is_absolute():
        places_dir = Path(__file__).parent / places_dir
    if not places_dir.exists():
        places_dir.mkdir(parents=True, exist_ok=True)
    files = sorted(places_dir.glob("*.rbxl")) + sorted(places_dir.glob("*.rbxlx"))
    print("Local places:")
    for i, f in enumerate(files, 1):
        print(f"  [{i}] {f.name}  ({f.stat().st_size // 1024} KB)")
    if not files:
        print("  (none - drop .rbxl files into places/)")
    return files


def fetch_places_list(server_url):
    import urllib.request
    try:
        with urllib.request.urlopen(server_url + "/api/games") as r:
            data = json.loads(r.read())
        return data.get("games", [])
    except Exception as e:
        print(f"[!] cannot reach server: {e}")
        return []


def launch(cfg, place_id=None):
    exe = find_client_exe(cfg["buildPath"])
    args = [str(exe)]
    # Roblox client launch flags for a revival: point at local server.
    args += ["-play"]
    if place_id is not None:
        args += ["-placeId", str(place_id)]
    args += ["-serverAddress", "127.0.0.1", "-serverPort", "53640"]
    # Point client settings at revival server via env (best-effort).
    env = dict(os.environ)
    env["RBX_SERVER_URL"] = cfg["serverUrl"]
    print(f"[*] launching: {' '.join(args)}")
    subprocess.Popen(args, env=env, cwd=str(Path(cfg["buildPath"])))
    print("[+] client started")


def main():
    cfg = load_config()
    # Handle protocol URL like coblox://join/1
    if len(sys.argv) > 1 and sys.argv[1].startswith('coblox://'):
        url = sys.argv[1]
        # coblox://join/<id>
        parts = url.replace('coblox://', '').split('/')
        if len(parts) >= 2 and parts[1].isdigit():
            sys.argv = [sys.argv[0], '--place', parts[1]]

    ap = argparse.ArgumentParser()
    ap.add_argument("--place", type=int, help="place id to join")
    ap.add_argument("--list", action="store_true", help="list places on server")
    ap.add_argument("--no-hosts", action="store_true", help="skip hosts patch")
    ap.add_argument("--build", help="override build path")
    ap.add_argument("--server", help="override server url")
    args = ap.parse_args()

    if args.build:
        cfg["buildPath"] = args.build
    if args.server:
        cfg["serverUrl"] = args.server
    if args.no_hosts:
        cfg["patchHosts"] = False

    if args.list:
        print("== Server places ==")
        for g in fetch_places_list(cfg["serverUrl"]):
            print(f"  id={g['id']}  {g['name']}  (by {g['owner']}, {g['visits']} visits)")
        print("== Local places ==")
        list_places(cfg)
        return

    patch_hosts(cfg)

    place_id = args.place if args.place is not None else cfg.get("placeId")
    if place_id is None:
        srv_places = fetch_places_list(cfg["serverUrl"])
        if srv_places:
            print("Server places:")
            for g in srv_places:
                print(f"  [{g['id']}] {g['name']}")
        print()
        choice = input("Enter place id to join (or blank for none): ").strip()
        if choice:
            place_id = int(choice)

    launch(cfg, place_id)
    save_config(cfg)


if __name__ == "__main__":
    main()
