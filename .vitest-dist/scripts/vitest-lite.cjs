const state = {
  suites: [],
  currentSuite: null,
  mocks: [],
  globalHooks: {
    beforeEach: [],
    afterEach: [],
  },
};

class MockFunction {
  constructor() {
    this.mock = { calls: [] };
    this._impl = null;
  }

  _recordCall(args) {
    this.mock.calls.push(args);
  }

  _setImpl(fn) {
    this._impl = fn;
    return this;
  }

  mockImplementation(fn) {
    return this._setImpl(fn);
  }

  mockResolvedValue(value) {
    return this._setImpl(() => Promise.resolve(value));
  }

  mockRejectedValue(error) {
    return this._setImpl(() => Promise.reject(error));
  }

  mockReturnValue(value) {
    return this._setImpl(() => value);
  }

  get fn() {
    const callable = (...args) => {
      callable.mock.calls.push(args);
      if (callable._impl) {
        return callable._impl(...args);
      }
      return undefined;
    };
    callable._impl = this._impl;
    callable.mock = this.mock;
    callable.mockImplementation = this.mockImplementation.bind(callable);
    callable.mockResolvedValue = this.mockResolvedValue.bind(callable);
    callable.mockRejectedValue = this.mockRejectedValue.bind(callable);
    callable.mockReturnValue = this.mockReturnValue.bind(callable);
    callable._setImpl = this._setImpl.bind(callable);
    return callable;
  }
}

const vi = {
  fn(impl) {
    const mock = new MockFunction();
    if (impl) {
      mock.mockImplementation(impl);
    }
    const callable = mock.fn;
    state.mocks.push(callable);
    return callable;
  },
  restoreAllMocks() {
    state.mocks = [];
  },
};

const describe = (name, fn) => {
  const parent = state.currentSuite;
  const suite = { name, tests: [], beforeEach: [], afterEach: [], parent };
  if (!parent) {
    state.suites.push(suite);
  } else {
    parent.tests.push(suite);
  }

  state.currentSuite = suite;
  fn();
  state.currentSuite = parent;
};

const it = (name, fn) => {
  if (!state.currentSuite) {
    describe('root', () => it(name, fn));
    return;
  }
  state.currentSuite.tests.push({ name, fn });
};

const beforeEach = (fn) => {
  if (state.currentSuite) {
    state.currentSuite.beforeEach.push(fn);
    return;
  }
  state.globalHooks.beforeEach.push(fn);
};

const afterEach = (fn) => {
  if (state.currentSuite) {
    state.currentSuite.afterEach.push(fn);
    return;
  }
  state.globalHooks.afterEach.push(fn);
};

const expect = (received) => ({
  toBe(expected) {
    if (received !== expected) {
      throw new Error(`Expected ${String(received)} to be ${String(expected)}`);
    }
  },
  toBeNull() {
    if (received !== null) {
      throw new Error(`Expected ${String(received)} to be null`);
    }
  },
  toBeTruthy() {
    if (!received) {
      throw new Error(`Expected ${String(received)} to be truthy`);
    }
  },
  toEqual(expected) {
    const left = JSON.stringify(received);
    const right = JSON.stringify(expected);
    if (left !== right) {
      throw new Error(`Expected ${left} to equal ${right}`);
    }
  },
  toHaveBeenCalled() {
    if (!received?.mock || received.mock.calls.length === 0) {
      throw new Error('Expected mock function to have been called');
    }
  },
  toHaveBeenCalledTimes(count) {
    const times = received?.mock?.calls.length || 0;
    if (times !== count) {
      throw new Error(`Expected mock to be called ${count} times, received ${times}`);
    }
  },
});

const runHooks = async (suite, hookName) => {
  if (!suite) {
    for (const hook of state.globalHooks[hookName]) {
      await hook();
    }
    return;
  }
  if (suite.parent) {
    await runHooks(suite.parent, hookName);
  }
  await runHooks(null, hookName);
  for (const hook of suite[hookName]) {
    await hook();
  }
};

const runTest = async (suiteName, test) => {
  await runHooks(test.parent, 'beforeEach');
  await test.fn();
  await runHooks(test.parent, 'afterEach');
};

const collectTests = (suite, parentName = '') => {
  const fullName = parentName ? `${parentName} › ${suite.name}` : suite.name;
  const tests = [];
  for (const entry of suite.tests) {
    if (entry.fn) {
      tests.push({ name: `${fullName} › ${entry.name}`, fn: entry.fn, parent: suite });
    } else {
      tests.push(...collectTests(entry, fullName));
    }
  }
  return tests;
};

async function runAllTests() {
  const tests = state.suites.flatMap((suite) => collectTests(suite));
  const results = [];
  for (const test of tests) {
    try {
      await runTest(test.parent.name, test);
      results.push({ name: test.name, status: 'passed' });
    } catch (error) {
      results.push({ name: test.name, status: 'failed', error });
    }
  }
  return results;
}

module.exports = {
  describe,
  it,
  test: it,
  beforeEach,
  afterEach,
  expect,
  vi,
  runAllTests,
};
