// Local stream double. No Codex process, real connector or account is used.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import childProcess from 'node:child_process'
import { withYnab } from './codex.mjs'

function fixture(t, { server = 'codex_apps', prefix = 'ynab.', starting = false, respond } = {}) {
  const packets = []
  const signals = []
  const responses = {
    list_plans: { plans: [] },
    list_current_month: { categories: [] },
    list_accounts: {
      accounts: [{ id: 'test-account', name: 'Test', balance: '₺0,00', closed: false, type: 'checking' }],
    },
    list_transactions: { transactions: [], has_more: false },
    list_scheduled_transactions: { scheduled_transactions: [] },
  }
  const tools = Object.fromEntries(
    Object.keys(responses).map((tool) => [prefix + tool, { name: prefix + tool }]),
  )
  t.mock.method(childProcess, 'spawn', (executable, args, options) => {
    assert.equal(executable, 'codex')
    assert.deepEqual(args, ['app-server', '--stdio'])
    assert.deepEqual(options, { stdio: ['pipe', 'pipe', 'ignore'] })
    const child = new EventEmitter()
    child.stdin = new PassThrough()
    child.stdout = new PassThrough()
    const emit = (packet) => child.stdout.write(JSON.stringify(packet) + '\n')
    child.kill = (signal) => {
      signals.push(signal)
      child.stdout.end()
      child.emit('close', 0)
    }
    child.stdin.on('data', (bytes) => {
      const packet = JSON.parse(bytes.toString())
      const { id, method, params } = packet
      packets.push(packet)
      if (!method || method === 'initialized') return
      const override = respond?.(packet)
      if (override === null) return
      if (override) return emit(override)
      if (method === 'initialize') return emit({ id, result: {} })
      if (method === 'thread/start') {
        emit({ method: 'thread/started' })
        return emit({ id, result: { thread: { id: 'thread-1' } } })
      }
      if (method === 'mcpServerStatus/list') {
        const entry = starting
          ? { name: server, runtimeStatus: 'starting' }
          : { name: server, runtimeStatus: 'connected', tools }
        starting = false
        return emit({ id, result: { data: [entry] } })
      }
      assert.equal(method, 'mcpServer/tool/call')
      const structuredContent = responses[params.tool.slice(prefix.length)]
      emit({ id, result: { structuredContent, content: [{ type: 'text', text: 'PRIVATE_TEXT' }] } })
    })
    return child
  })
  return {
    packets,
    signals,
    calls: () => packets.filter((p) => p.method === 'mcpServer/tool/call').map((p) => p.params),
  }
}

test('Starts an ephemeral read-only thread and pins the account for both tools', async (t) => {
  const { packets, signals, calls } = fixture(t, { starting: true })
  const args = { plan_id: 'fixture', since_date: '2026-02-01', until_date: '2026-02-28' }
  const value = await withYnab('configured', async (call) => {
    assert.deepEqual(await call('list_plans'), { plans: [] })
    return call('list_transactions', args)
  })
  assert.deepEqual(value, { transactions: [], has_more: false })
  assert.deepEqual(
    packets.map((p) => p.method),
    [
      'initialize',
      'initialized',
      'thread/start',
      'mcpServerStatus/list',
      'mcpServerStatus/list',
      'mcpServer/tool/call',
      'mcpServer/tool/call',
    ],
  )
  assert.deepEqual(packets[2].params, { ephemeral: true, sandbox: 'read-only' })
  assert.equal(packets[3].params.serverName, 'codex_apps')
  const target = { threadId: 'thread-1', server: 'codex_apps' }
  assert.deepEqual(calls(), [
    { ...target, tool: 'ynab.list_plans', arguments: { link_id: 'configured' } },
    { ...target, tool: 'ynab.list_transactions', arguments: { ...args, link_id: 'configured' } },
  ])
  assert.deepEqual(signals, ['SIGTERM'])
})

test('Without a link the dedicated server receives no account override', async (t) => {
  const { calls } = fixture(t, { server: 'ynab', prefix: '' })
  await withYnab(undefined, (call) => call('list_plans', {}))
  assert.deepEqual(calls(), [{ server: 'ynab', threadId: 'thread-1', tool: 'list_plans', arguments: {} }])
})

test('Never falls back to codex_apps without a link', async (t) => {
  const { calls, signals } = fixture(t)
  await assert.rejects(
    withYnab('', (call) => call('list_plans')),
    { code: 'YNAB_MCP_UNAVAILABLE' },
  )
  assert.equal(calls().length, 0)
  assert.deepEqual(signals, ['SIGTERM'])
})

test('Rejects unsupported operations and argument injection before the MCP call', async (t) => {
  const { calls } = fixture(t)
  let stale
  await withYnab('bound', async (call) => {
    stale = call
    for (const tool of ['delete_transaction', 'list_plans.extra', 'ynab.list_plans', '__proto__']) {
      await assert.rejects(call(tool), { code: 'YNAB_TOOL_DENIED' })
    }
    for (const params of [
      { link_id: 'other' },
      { server: 'other' },
      { toJSON: () => ({}) },
      { plan_id: { link_id: 'other' } },
      null,
    ]) {
      await assert.rejects(call('list_transactions', params), { code: 'YNAB_ARGUMENT_DENIED' })
    }
  })
  await assert.rejects(stale('list_plans'), { code: 'CODEX_UNAVAILABLE' })
  assert.equal(calls().length, 0)
})

test('Server requests are declined and cause shutdown', async (t) => {
  const { packets, signals, calls } = fixture(t, {
    respond: (p) =>
      p.method === 'thread/start'
        ? { id: 901, method: 'item/permissions/requestApproval', params: {} }
        : undefined,
  })
  await assert.rejects(
    withYnab('bound', (call) => call('list_plans')),
    { code: 'CODEX_REQUEST_DENIED' },
  )
  assert.equal(packets.at(-1).error.code, -32601)
  assert.equal(calls().length, 0)
  assert.deepEqual(signals, ['SIGTERM'])
})

for (const [code, response] of [
  ['CODEX_RPC_FAILED', { error: { code: 99, message: 'PRIVATE_TEXT' } }],
  ['YNAB_TOOL_FAILED', { result: { isError: true, content: [{ text: 'PRIVATE_TEXT' }] } }],
  ['YNAB_INVALID_RESPONSE', { result: { content: [{ text: 'PRIVATE_TEXT' }] } }],
])
  test(code + ' returns no server text and closes the child', async (t) => {
    const { signals } = fixture(t, {
      respond: (p) => (p.method === 'mcpServer/tool/call' ? { id: p.id, ...response } : undefined),
    })
    await assert.rejects(
      withYnab('bound', (call) => call('list_plans')),
      { code, message: code },
    )
    assert.deepEqual(signals, ['SIGTERM'])
  })

test('A stalled child times out and is closed', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { signals } = fixture(t, { respond: () => null })
  const result = withYnab('bound', (call) => call('list_plans'))
  t.mock.timers.tick(45000)
  await assert.rejects(result, { code: 'CODEX_TIMEOUT' })
  assert.deepEqual(signals, ['SIGTERM'])
})
test('Planlı işlemler sadece seçili bağlantıdan, plan kimliği ile okunur', async (t) => {
  const { calls } = fixture(t)
  await withYnab('bound', async (call) => {
    await assert.rejects(call('list_scheduled_transactions', { link_id: 'another' }), {
      code: 'YNAB_ARGUMENT_DENIED',
    })
    await assert.rejects(call('list_scheduled_transactions', { limit: 20 }), { code: 'YNAB_ARGUMENT_DENIED' })
    assert.deepEqual(await call('list_scheduled_transactions', { plan_id: 'fixture' }), {
      scheduled_transactions: [],
    })
  })
  assert.deepEqual(
    calls().map((c) => [c.tool, c.arguments]),
    [['ynab.list_scheduled_transactions', { plan_id: 'fixture', link_id: 'bound' }]],
  )
})

test('Hesaplar yalnız boş olmayan plan kimliğiyle seçili bağlantıdan okunur', async (t) => {
  const { calls } = fixture(t)
  await withYnab('bound', async (call) => {
    for (const args of [
      undefined,
      {},
      { plan_id: '' },
      { plan_id: '   ' },
      { plan_id: 1 },
      { plan_id: null },
      { plan_id: 'fixture', include_closed: 'true' },
      { include_closed: true },
      { plan_id: 'fixture', account_id: 'other' },
      { plan_id: 'fixture', link_id: 'other' },
      { plan_id: 'fixture', limit: 10 },
    ]) {
      await assert.rejects(call('list_accounts', args), { code: 'YNAB_ARGUMENT_DENIED' })
    }
    const result = await call('list_accounts', { plan_id: 'fixture', include_closed: true })
    assert.deepEqual(result, {
      accounts: [{ id: 'test-account', name: 'Test', balance: '₺0,00', closed: false, type: 'checking' }],
    })
  })
  assert.deepEqual(calls(), [
    {
      server: 'codex_apps',
      threadId: 'thread-1',
      tool: 'ynab.list_accounts',
      arguments: { plan_id: 'fixture', link_id: 'bound', include_closed: true },
    },
  ])
})

test('Hesap listesi dizi değilse yanıt reddedilir ve özel metin gösterilmez', async (t) => {
  const { calls, signals } = fixture(t, {
    server: 'ynab',
    prefix: '',
    respond: (p) =>
      p.method === 'mcpServer/tool/call'
        ? { id: p.id, result: { structuredContent: { accounts: 'PRIVATE_TEXT' } } }
        : undefined,
  })
  await assert.rejects(
    withYnab(undefined, (call) => call('list_accounts', { plan_id: 'fixture' })),
    { code: 'YNAB_INVALID_RESPONSE', message: 'YNAB_INVALID_RESPONSE' },
  )
  assert.deepEqual(calls(), [
    {
      server: 'ynab',
      threadId: 'thread-1',
      tool: 'list_accounts',
      arguments: { plan_id: 'fixture' },
    },
  ])
  assert.deepEqual(signals, ['SIGTERM'])
})
