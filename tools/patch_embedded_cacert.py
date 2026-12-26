from __future__ import annotations

import argparse
import hashlib
import re
from pathlib import Path


BEGIN = b"-----BEGIN CERTIFICATE-----"
END = b"-----END CERTIFICATE-----"


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def cert_blocks(data: bytes) -> list[tuple[int, int, bytes]]:
    result: list[tuple[int, int, bytes]] = []
    cursor = 0
    while True:
        begin = data.find(BEGIN, cursor)
        if begin < 0:
            return result
        end_marker = data.find(END, begin)
        if end_marker < 0:
            raise ValueError(f"unterminated certificate at file offset 0x{begin:x}")
        end = end_marker + len(END)
        result.append((begin, end, data[begin:end]))
        cursor = end


def main() -> int:
    parser = argparse.ArgumentParser(description="Replace one equal-sized embedded PEM certificate in RobloxPlayerBeta.exe.")
    parser.add_argument("input_exe", type=Path)
    parser.add_argument("certificate", type=Path)
    parser.add_argument("output_exe", type=Path)
    args = parser.parse_args()

    original = args.input_exe.read_bytes()
    custom_file = args.certificate.read_bytes()
    custom_match = re.search(rb"-----BEGIN CERTIFICATE-----.*?-----END CERTIFICATE-----", custom_file, re.S)
    if not custom_match:
        raise ValueError(f"no PEM certificate found in {args.certificate}")
    custom = custom_match.group(0)

    # The curl bundle is identified by its own header, not by an arbitrary PEM block.
    bundle_header = b"##\n## Bundle of CA Root Certificates\n"
    bundle_start = original.find(bundle_header)
    if bundle_start < 0:
        raise ValueError("embedded curl CA bundle header not found")

    blocks = [block for block in cert_blocks(original[bundle_start:])]
    if len(blocks) < 100:
        raise ValueError(f"embedded bundle candidate is too small: {len(blocks)} certificates")

    # Keep the file layout and every code/data RVA unchanged. This build has one
    # public-root block with exactly the custom certificate's byte length.
    exact = [block for block in blocks if len(block[2]) == len(custom)]
    if len(exact) != 1:
        raise ValueError(f"expected one equal-sized slot, found {len(exact)}")

    rel_start, rel_end, old_block = exact[0]
    file_start = bundle_start + rel_start
    file_end = bundle_start + rel_end
    patched = original[:file_start] + custom + original[file_end:]
    if len(patched) != len(original):
        raise AssertionError("patch changed executable size")

    args.output_exe.parent.mkdir(parents=True, exist_ok=True)
    args.output_exe.write_bytes(patched)
    print(f"input_sha256={sha256(original)}")
    print(f"output_sha256={sha256(patched)}")
    print(f"bundle_cert_count={len(blocks)}")
    print(f"replaced_file_offset=0x{file_start:x}")
    print(f"replaced_block_sha256={sha256(old_block)}")
    print(f"inserted_block_sha256={sha256(custom)}")
    print(f"output_size={len(patched)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
