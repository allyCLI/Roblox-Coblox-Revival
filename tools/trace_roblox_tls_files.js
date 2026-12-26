'use strict';

const wanted = /(cacert|cert|\.pem|\.crt|ssl|curl|openssl|schannel|environment|robloxplayerbeta)/i;
const seen = new Set();

function emit(kind, value) {
  if (!value || !wanted.test(value)) return;
  const key = kind + '|' + value;
  if (seen.has(key)) return;
  seen.add(key);
  console.log('[COBLOX-TRACE] ' + kind + ' ' + value);
}

function readUtf16(p) {
  try {
    return p.isNull() ? '' : p.readUtf16String();
  } catch (_) {
    return '';
  }
}

function readAnsi(p) {
  try {
    return p.isNull() ? '' : p.readCString();
  } catch (_) {
    return '';
  }
}

function hookExport(moduleName, exportName, handler) {
  const address = Module.findExportByName(moduleName, exportName);
  if (!address) return;
  try {
    Interceptor.attach(address, handler);
    console.log('[COBLOX-TRACE] hooked ' + moduleName + '!' + exportName);
  } catch (e) {
    console.log('[COBLOX-TRACE] hook-failed ' + moduleName + '!' + exportName + ' ' + e);
  }
}

function hookCreateFile(moduleName, exportName, isWide) {
  hookExport(moduleName, exportName, {
    onEnter(args) {
      const path = isWide ? readUtf16(args[0]) : readAnsi(args[0]);
      emit(exportName, path);
    }
  });
}

function hookEnvironment(moduleName, exportName, isWide) {
  hookExport(moduleName, exportName, {
    onEnter(args) {
      const name = isWide ? readUtf16(args[0]) : readAnsi(args[0]);
      if (/SSL|CURL|CERT|PATH/i.test(name)) emit(exportName, name);
    }
  });
}

function hookNtCreateFile() {
  const address = Module.findExportByName('ntdll.dll', 'NtCreateFile');
  if (!address) return;
  try {
    Interceptor.attach(address, {
      onEnter(args) {
        try {
          // OBJECT_ATTRIBUTES.ObjectName is the fifth pointer-sized field.
          const objectName = args[2].add(Process.pointerSize * 2).readPointer();
          if (objectName.isNull()) return;
          const length = objectName.readU16();
          const buffer = objectName.add(Process.pointerSize).readPointer();
          if (buffer.isNull() || length === 0 || length > 32768) return;
          emit('NtCreateFile', buffer.readUtf16String(length / 2));
        } catch (_) {}
      }
    });
    console.log('[COBLOX-TRACE] hooked ntdll.dll!NtCreateFile');
  } catch (e) {
    console.log('[COBLOX-TRACE] hook-failed ntdll.dll!NtCreateFile ' + e);
  }
}

for (const moduleName of ['kernel32.dll', 'kernelbase.dll']) {
  hookCreateFile(moduleName, 'CreateFileW', true);
  hookCreateFile(moduleName, 'CreateFileA', false);
  hookEnvironment(moduleName, 'GetEnvironmentVariableW', true);
  hookEnvironment(moduleName, 'GetEnvironmentVariableA', false);
  hookExport(moduleName, 'LoadLibraryExW', {
    onEnter(args) { emit('LoadLibraryExW', readUtf16(args[0])); }
  });
}

hookNtCreateFile();
console.log('[COBLOX-TRACE] hooks-installed pid=' + Process.id);
