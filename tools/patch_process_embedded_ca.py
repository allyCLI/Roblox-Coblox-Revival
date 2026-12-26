from __future__ import annotations

import ctypes
import ctypes.wintypes as wt
import hashlib
import re
import sys
from pathlib import Path


TH32CS_SNAPMODULE = 0x00000008
TH32CS_SNAPMODULE32 = 0x00000010
PROCESS_VM_OPERATION = 0x0008
PROCESS_VM_READ = 0x0010
PROCESS_VM_WRITE = 0x0020
PROCESS_QUERY_INFORMATION = 0x0400


class MODULEENTRY32W(ctypes.Structure):
    _fields_ = [
        ("dwSize", wt.DWORD),
        ("th32ModuleID", wt.DWORD),
        ("th32ProcessID", wt.DWORD),
        ("GlblcntUsage", wt.DWORD),
        ("ProccntUsage", wt.DWORD),
        ("modBaseAddr", ctypes.POINTER(ctypes.c_ubyte)),
        ("modBaseSize", wt.DWORD),
        ("hModule", wt.HMODULE),
        ("szModule", wt.WCHAR * 256),
        ("szExePath", wt.WCHAR * 260),
    ]


kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
kernel32.CreateToolhelp32Snapshot.argtypes = [wt.DWORD, wt.DWORD]
kernel32.CreateToolhelp32Snapshot.restype = wt.HANDLE
kernel32.Module32FirstW.argtypes = [wt.HANDLE, ctypes.POINTER(MODULEENTRY32W)]
kernel32.Module32FirstW.restype = wt.BOOL
kernel32.Module32NextW.argtypes = [wt.HANDLE, ctypes.POINTER(MODULEENTRY32W)]
kernel32.Module32NextW.restype = wt.BOOL
kernel32.OpenProcess.argtypes = [wt.DWORD, wt.BOOL, wt.DWORD]
kernel32.OpenProcess.restype = wt.HANDLE
kernel32.ReadProcessMemory.argtypes = [wt.HANDLE, wt.LPCVOID, wt.LPVOID, ctypes.c_size_t, ctypes.POINTER(ctypes.c_size_t)]
kernel32.ReadProcessMemory.restype = wt.BOOL
kernel32.WriteProcessMemory.argtypes = [wt.HANDLE, wt.LPVOID, wt.LPCVOID, ctypes.c_size_t, ctypes.POINTER(ctypes.c_size_t)]
kernel32.WriteProcessMemory.restype = wt.BOOL
kernel32.VirtualProtectEx.argtypes = [wt.HANDLE, wt.LPVOID, ctypes.c_size_t, wt.DWORD, ctypes.POINTER(wt.DWORD)]
kernel32.VirtualProtectEx.restype = wt.BOOL
kernel32.CloseHandle.argtypes = [wt.HANDLE]
ntdll = ctypes.WinDLL("ntdll", use_last_error=True)
ntdll.NtProtectVirtualMemory.argtypes = [wt.HANDLE, ctypes.POINTER(ctypes.c_void_p), ctypes.POINTER(ctypes.c_size_t), wt.DWORD, ctypes.POINTER(wt.DWORD)]
ntdll.NtProtectVirtualMemory.restype = wt.LONG


def fail(message: str) -> None:
    raise OSError(message + f" (winerr={ctypes.get_last_error()})")


def find_module_base(pid: int) -> int:
    snapshot = kernel32.CreateToolhelp32Snapshot(TH32CS_SNAPMODULE | TH32CS_SNAPMODULE32, pid)
    if snapshot == wt.HANDLE(-1).value:
        fail("CreateToolhelp32Snapshot failed")
    try:
        item = MODULEENTRY32W()
        item.dwSize = ctypes.sizeof(item)
        if not kernel32.Module32FirstW(snapshot, ctypes.byref(item)):
            fail("Module32FirstW failed")
        while True:
            if item.szModule.lower() == "robloxplayerbeta.exe":
                return ctypes.cast(item.modBaseAddr, ctypes.c_void_p).value
            if not kernel32.Module32NextW(snapshot, ctypes.byref(item)):
                break
        fail("RobloxPlayerBeta.exe module not found")
    finally:
        kernel32.CloseHandle(snapshot)


def main() -> int:
    if len(sys.argv) != 3:
        raise SystemExit("usage: patch_process_embedded_ca.py PID certificate.crt")
    pid = int(sys.argv[1])
    cert_bytes = Path(sys.argv[2]).read_bytes()
    match = re.search(rb"-----BEGIN CERTIFICATE-----.*?-----END CERTIFICATE-----", cert_bytes, re.S)
    if not match:
        raise ValueError("certificate is not PEM")
    custom = match.group(0)

    # These are measured for version-c1f9d027352b4852, not a generic offset.
    image_rva = 0x7144106
    slot_size = 1342
    if len(custom) != slot_size:
        raise ValueError(f"certificate block size {len(custom)} != expected {slot_size}")

    base = find_module_base(pid)
    address = base + image_rva
    process = kernel32.OpenProcess(
        PROCESS_QUERY_INFORMATION | PROCESS_VM_OPERATION | PROCESS_VM_READ | PROCESS_VM_WRITE,
        False,
        pid,
    )
    if not process:
        fail("OpenProcess failed")
    try:
        original = ctypes.create_string_buffer(slot_size)
        read = ctypes.c_size_t()
        if not kernel32.ReadProcessMemory(process, address, original, slot_size, ctypes.byref(read)):
            fail("ReadProcessMemory failed")
        old = original.raw[:read.value]
        if b"-----BEGIN CERTIFICATE-----" not in old or b"-----END CERTIFICATE-----" not in old:
            raise ValueError("target memory does not contain a PEM block; process/build mismatch")
        page_size = 0x1000
        page_start = address & ~(page_size - 1)
        page_length = ((address + slot_size - page_start + page_size - 1) // page_size) * page_size
        previous_protection = wt.DWORD()
        protection_base = ctypes.c_void_p(page_start)
        protection_size = ctypes.c_size_t(page_length)
        nt_status = ntdll.NtProtectVirtualMemory(
            process,
            ctypes.byref(protection_base),
            ctypes.byref(protection_size),
            0x04,
            ctypes.byref(previous_protection),
        )
        if nt_status != 0:
            fail(f"NtProtectVirtualMemory(PAGE_READWRITE) failed NTSTATUS=0x{nt_status & 0xffffffff:08x}")
        written = ctypes.c_size_t()
        try:
            if not kernel32.WriteProcessMemory(process, address, custom, len(custom), ctypes.byref(written)):
                fail("WriteProcessMemory failed")
            verify = ctypes.create_string_buffer(slot_size)
            if not kernel32.ReadProcessMemory(process, address, verify, slot_size, ctypes.byref(read)):
                fail("verification ReadProcessMemory failed")
            if verify.raw[: len(custom)] != custom:
                raise RuntimeError("runtime CA patch readback mismatch")
        finally:
            restored_protection = wt.DWORD()
            restore_base = ctypes.c_void_p(page_start)
            restore_size = ctypes.c_size_t(page_length)
            ntdll.NtProtectVirtualMemory(
                process,
                ctypes.byref(restore_base),
                ctypes.byref(restore_size),
                previous_protection.value,
                ctypes.byref(restored_protection),
            )
        print(f"pid={pid}")
        print(f"module_base=0x{base:x}")
        print(f"patch_address=0x{address:x}")
        print(f"bytes_written={written.value}")
        print(f"old_sha256={hashlib.sha256(old).hexdigest()}")
        print(f"new_sha256={hashlib.sha256(custom).hexdigest()}")
        return 0
    finally:
        kernel32.CloseHandle(process)


if __name__ == "__main__":
    raise SystemExit(main())
