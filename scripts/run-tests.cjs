/*
 * Minimal Vitest-compatible runner for environments without network access.
 */
const fs = require('fs');
const path = require('path');
// TypeScript 7 has no compiler API; use Microsoft's supported compatibility package.
const ts = require('@typescript/typescript6');
let runAllTests;

process.env.NODE_PATH = [process.env.NODE_PATH, path.join(process.cwd(), 'scripts')]
  .filter(Boolean)
  .join(path.delimiter);
require('module').Module._initPaths();

function createLocalStorage() {
  const store = new Map();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
  };
}

function createWindowShim() {
  const listeners = new Map();
  const localStorage = createLocalStorage();

  class BasicEvent {
    constructor(type) {
      this.type = type;
    }
  }

  const crypto = {
    subtle: {
      digest: async () => new TextEncoder().encode('hash').buffer,
    },
  };

  return {
    localStorage,
    crypto,
    CustomEvent: class CustomEvent extends BasicEvent {
      constructor(type, init) {
        super(type);
        this.detail = init?.detail;
      }
    },
    addEventListener(type, handler) {
      const handlers = listeners.get(type) ?? [];
      handlers.push(handler);
      listeners.set(type, handlers);
    },
    removeEventListener(type, handler) {
      const handlers = listeners.get(type) ?? [];
      listeners.set(
        type,
        handlers.filter((fn) => fn !== handler)
      );
    },
    dispatchEvent(event) {
      const handlers = listeners.get(event.type) ?? [];
      handlers.forEach((fn) => {
        try {
          fn(event);
        } catch (error) {
          // eslint-disable-next-line no-console
          console.error('Event handler failed', error);
        }
      });
      return true;
    },
    alert() {},
  };
}

function ensureEnvironment() {
  if (!globalThis.window) {
    globalThis.window = createWindowShim();
  }
  if (!globalThis.localStorage) {
    globalThis.localStorage = globalThis.window.localStorage;
  }
  if (!globalThis.CustomEvent) {
    globalThis.CustomEvent = globalThis.window.CustomEvent;
  }
  if (typeof globalThis.btoa === 'undefined') {
    globalThis.btoa = (value) => Buffer.from(value, 'binary').toString('base64');
  }
  try {
    Object.defineProperty(globalThis, 'crypto', {
      configurable: true,
      get() {
        return globalThis.window.crypto;
      },
      set(value) {
        globalThis.window.crypto = value;
      },
    });
  } catch (error) {
    globalThis.crypto = globalThis.window.crypto;
  }
}

function compileTests(outDir) {
  // Never compile agent/editor worktrees. They can contain duplicated test
  // files whose relative imports resolve outside the clean test output tree.
  const EXCLUDED_DIRS = new Set([
    'node_modules',
    'dist',
    '.git',
    '.vitest-dist',
    '.claude',
    '.agents',
    '.codex',
  ]);
  const testFiles = [];
  const sharedJsFiles = [];

  const walk = (dirPath) => {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    entries.forEach((entry) => {
      const entryPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        if (EXCLUDED_DIRS.has(entry.name)) {
          return;
        }
        walk(entryPath);
        return;
      }
      if (entry.isFile() && entry.name.endsWith('.test.ts')) {
        testFiles.push(entryPath);
      } else if (entry.isFile() && entry.name.endsWith('.js') && fs.existsSync(entryPath.replace(/\.js$/, '.d.ts'))) {
        // Explicitly include implementations whose declaration files otherwise hide them from emit.
        sharedJsFiles.push(entryPath);
      }
    });
  };

  walk(process.cwd());
  testFiles.sort();

  if (testFiles.length === 0) {
    throw new Error('No test files found');
  }

  const localTypeFiles = fs.existsSync(path.join(process.cwd(), 'types'))
    ? fs.readdirSync(path.join(process.cwd(), 'types'))
      .filter((file) => file.endsWith('.d.ts'))
      .map((file) => path.join(process.cwd(), 'types', file))
    : [];

  const program = ts.createProgram([...testFiles, ...sharedJsFiles, ...localTypeFiles], {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    esModuleInterop: true,
    outDir,
    rootDir: process.cwd(),
    moduleResolution: ts.ModuleResolutionKind.NodeJs,
    ignoreDeprecations: '6.0',
    allowJs: true,
    resolveJsonModule: true,
    allowSyntheticDefaultImports: true,
    typeRoots: [path.join(process.cwd(), 'types'), path.join(process.cwd(), 'node_modules/@types')],
    types: ['node'],
  });

  const emitResult = program.emit();
  const diagnostics = ts.getPreEmitDiagnostics(program).concat(emitResult.diagnostics);

  if (diagnostics.length) {
    diagnostics.forEach((diag) => {
      // eslint-disable-next-line no-console
      console.error('TypeScript error:', diag.messageText);
    });
  }

  fs.writeFileSync(path.join(outDir, 'package.json'), JSON.stringify({ type: 'commonjs' }, null, 2));

  return testFiles.map((file) => {
    const relative = path.relative(process.cwd(), file).replace(/\.ts$/, '.js');
    const nested = path.join(outDir, relative);
    const flat = path.join(outDir, path.basename(relative));
    return fs.existsSync(nested) ? nested : flat;
  });
}

async function run() {
  ensureEnvironment();

  const outDir = path.join(process.cwd(), '.vitest-dist');
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const scriptsOutDir = path.join(outDir, 'scripts');
  fs.mkdirSync(scriptsOutDir, { recursive: true });
  fs.copyFileSync(
    path.join(process.cwd(), 'scripts', 'vitest-lite.cjs'),
    path.join(scriptsOutDir, 'vitest-lite.cjs')
  );
  ({ runAllTests } = require(path.join(scriptsOutDir, 'vitest-lite.cjs')));

  const compiledTests = compileTests(outDir);

  compiledTests.forEach((file) => {
    // eslint-disable-next-line global-require, import/no-dynamic-require
    require(file);
  });

  const results = await runAllTests();
  const failed = results.filter((result) => result.status === 'failed');

  results.forEach((result) => {
    if (result.status === 'passed') {
      // eslint-disable-next-line no-console
      console.log(`✓ ${result.name}`);
    } else {
      // eslint-disable-next-line no-console
      console.error(`✗ ${result.name}`);
      // eslint-disable-next-line no-console
      console.error(result.error);
    }
  });

  if (failed.length) {
    // eslint-disable-next-line no-console
    console.error(`Failed: ${failed.length} test(s)`);
    process.exitCode = 1;
  } else {
    // eslint-disable-next-line no-console
    console.log(`All tests passed (${results.length})`);
  }
}

run();
