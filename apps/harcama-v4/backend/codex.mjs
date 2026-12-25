// Local sync only. Codex owns the MCP session and account authentication.
// Never forward child diagnostics, server errors, tool catalogs or plan data to logs.
import childProcess from 'node:child_process'
import { createInterface } from 'node:readline'
import { setTimeout as delay } from 'node:timers/promises'

const fault = (code) => Object.assign(new Error(code), { code })
const reads = new Map([
  ['list_plans', 'plans'],
  ['list_accounts', 'accounts'],
  ['list_current_month', 'categories'],
  ['list_transactions', 'transactions'],
  ['list_scheduled_transactions', 'scheduled_transactions'],
])
const transactionKeys = new Set([
  'plan_id',
  'since_date',
  'until_date',
  'account_id',
  'category_id',
  'payee_id',
  'status',
  'limit',
])

function argumentsFor(tool, args, linkId) {
  if (!reads.has(tool)) throw fault('YNAB_TOOL_DENIED')
  if (!args || Object.getPrototypeOf(args) !== Object.prototype) throw fault('YNAB_ARGUMENT_DENIED')
  const params = linkId ? { link_id: linkId } : {}
  for (const [key, value] of Object.entries(args)) {
    // Only the account directory needs closed names to disambiguate historical rows.
    if (tool === 'list_accounts' && key === 'include_closed' && typeof value === 'boolean') {
      params.include_closed = value
      continue
    }
    if (tool === 'list_current_month' && key === 'include_hidden' && typeof value === 'boolean') {
      params.include_hidden = value
      continue
    }
    const valid = key === 'limit' ? Number.isSafeInteger(value) && value > 0 : typeof value === 'string'
    const allowed =
      tool === 'list_transactions'
        ? transactionKeys.has(key)
        : ['list_accounts', 'list_current_month', 'list_scheduled_transactions'].includes(tool) &&
          key === 'plan_id'
    if (!allowed || !valid) throw fault('YNAB_ARGUMENT_DENIED')
    params[key] = value
  }
  if (['list_accounts', 'list_current_month'].includes(tool) && !params.plan_id?.trim())
    throw fault('YNAB_ARGUMENT_DENIED')
  return params
}

function connect() {
  const child = childProcess.spawn('codex', ['app-server', '--stdio'], { stdio: ['pipe', 'pipe', 'ignore'] })
  const closed = new Promise((resolve) => child.once('close', resolve))
  const lines = createInterface({ input: child.stdout, crlfDelay: Infinity })
  let next = 0,
    failure
  const pending = new Map()

  function fail(code) {
    failure ??= fault(code)
    for (const request of pending.values()) {
      clearTimeout(request.timer)
      request.reject(failure)
    }
    pending.clear()
  }
  const disconnected = () => fail('CODEX_UNAVAILABLE')
  child.on('error', disconnected)
  child.stdin.on('error', disconnected)
  lines.on('error', disconnected)
  lines.on('close', disconnected)
  function send(packet) {
    if (failure) throw failure
    child.stdin.write(JSON.stringify(packet) + '\n')
  }
  lines.on('line', (line) => {
    if (failure) return
    let packet
    try {
      packet = JSON.parse(line)
    } catch {
      return fail('CODEX_INVALID_RESPONSE')
    }
    if (packet?.id == null) return // notification
    // Never authorize an approval, elicitation or server-initiated operation.
    if (packet.method) {
      send({ id: packet.id, error: { code: -32601, message: 'Unsupported request' } })
      return fail('CODEX_REQUEST_DENIED')
    }
    const request = pending.get(packet.id)
    if (!request) return
    if (packet.error || !packet.result) return fail('CODEX_RPC_FAILED')
    pending.delete(packet.id)
    clearTimeout(request.timer)
    request.resolve(packet.result)
  })
  function request(method, params, ms = 45000) {
    return new Promise((resolve, reject) => {
      if (failure) return reject(failure)
      const id = ++next
      const timer = setTimeout(() => fail('CODEX_TIMEOUT'), ms)
      pending.set(id, { timer, resolve, reject })
      send({ id, method, params })
    })
  }
  async function close() {
    disconnected()
    lines.close()
    child.stdin.end()
    const stop = setTimeout(() => child.kill('SIGKILL'), 1800)
    child.kill('SIGTERM')
    await closed
    clearTimeout(stop)
  }
  return { request, send, close }
}

async function start(rpc, server) {
  await rpc.request('initialize', {
    clientInfo: { name: 'ht4_ynab_sync', title: 'HarcamaTakip', version: '4.0.0' },
    capabilities: { experimentalApi: true, requestAttestation: false },
  })
  rpc.send({ method: 'initialized' })
  const { thread } = await rpc.request('thread/start', { ephemeral: true, sandbox: 'read-only' })
  const threadId = thread?.id
  if (!threadId) throw fault('CODEX_INVALID_RESPONSE')
  const deadline = Date.now() + 30000
  while (deadline > Date.now()) {
    const status = await rpc.request(
      'mcpServerStatus/list',
      { threadId, serverName: server, detail: 'toolsAndAuthOnly' },
      deadline - Date.now(),
    )
    const entry = status.data?.find((s) => s.name === server)
    if (!entry || entry.toolsError) throw fault('YNAB_MCP_UNAVAILABLE')
    if (!['starting', 'notStarted'].includes(entry.runtimeStatus)) {
      // The app server uses dotted MCP names. Some versions expose normalized aliases.
      const names = new Set(Object.values(entry.tools || {}).map((t) => t.name))
      const prefixes = server === 'ynab' ? [''] : ['ynab.', 'ynab_']
      const prefix = prefixes.find((p) => [...reads.keys()].every((name) => names.has(p + name)))
      if (prefix === undefined || (entry.runtimeStatus && entry.runtimeStatus !== 'connected')) {
        throw fault('YNAB_MCP_UNAVAILABLE')
      }
      return { threadId, prefix }
    }
    await delay(300)
  }
  throw fault('CODEX_TIMEOUT')
}

export async function withYnab(linkId, callback) {
  const dedicated = linkId == null || linkId === ''
  if (!dedicated && (typeof linkId !== 'string' || !linkId.trim())) throw fault('YNAB_LINK_INVALID')
  const server = dedicated ? 'ynab' : 'codex_apps'
  const rpc = connect()
  try {
    const { threadId, prefix } = await start(rpc, server)
    return await callback(async (tool, args = {}) => {
      const params = argumentsFor(tool, args, linkId)
      const result = await rpc.request('mcpServer/tool/call', {
        threadId,
        server,
        tool: prefix + tool,
        arguments: params,
      })
      if (result.isError) throw fault('YNAB_TOOL_FAILED')
      const data = result.structuredContent
      if (!Array.isArray(data?.[reads.get(tool)])) throw fault('YNAB_INVALID_RESPONSE')
      return data
    })
  } finally {
    await rpc.close()
  }
}
