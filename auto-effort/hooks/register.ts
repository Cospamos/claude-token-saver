import type { Register } from 'claude-code'

export const register: Register = on => {
  let chosen: 'low' | 'medium' | 'high' | 'xhigh' | undefined
  let isResumePending = false
  let reset: 'compact' | 'clear' | undefined
  let recall: string | undefined
  let toggled: string | undefined
  let warnedFor: number | undefined

  on('session.start', async ($, e, next) => {
    await $.tool.register({
      name: 'set_effort',
      description:
        'Set your own reasoning effort for the current task. Call it after estimating task complexity, ' +
        'when the needed level differs from the current one. low: questions, tiny edits. ' +
        'medium: ordinary tasks. high: multi-file or tricky work. ' +
        'xhigh: rare exceptions only, justify it. After calling, tell the user the new level.',
      inputSchema: {
        type: 'object',
        properties: {
          level: { type: 'string', enum: ['low', 'medium', 'high', 'xhigh'] },
          reason: { type: 'string' },
        },
        required: ['level', 'reason'],
      },
      isDeferred: false,
    })
    await $.tool.register({
      name: 'reset_context',
      description:
        'Free context once the current task is finished and answered. compact: same topic goes on. ' +
        'clear: topic is over. memory: very short lines of this chat, "U: ask" / "A: result", ' +
        'only what is not in earlier memory. Runs after your answer ends.',
      inputSchema: {
        type: 'object',
        properties: {
          mode: { type: 'string', enum: ['compact', 'clear'] },
          memory: { type: 'string' },
        },
        required: ['mode', 'memory'],
      },
      isDeferred: false,
    })
    await $.tool.register({
      name: 'toggle_plugin',
      description:
        'Enable or disable an installed plugin, id like "vercel@claude-plugins-official". ' +
        'Installed ones and their state: `claude plugin list`. The turn ends, plugins reload, then you continue.',
      inputSchema: {
        type: 'object',
        properties: { plugin: { type: 'string' }, enable: { type: 'boolean' } },
        required: ['plugin', 'enable'],
      },
      isDeferred: false,
    })
    await $.command.register({
      name: 'cache-warn',
      description: 'Warn about an expired cache from this limit usage percent',
      argumentHint: '<0-100 | off>',
    })
    await $.command.register({
      name: 'vague',
      description: 'Refusal of vague tasks: on or off',
      argumentHint: '<on | off>',
    })
    return next(e)
  })

  on('tool.run', { tool: 'mcp__auto-effort__set_effort' }, async ($, e) => {
    const { level } = e as unknown as { level: string }
    if (level !== 'low' && level !== 'medium' && level !== 'high' && level !== 'xhigh') {
      return { deny: 'level must be low, medium, high or xhigh' }
    }
    if (level === chosen) return { result: `Effort is already ${level}. Continue.` }
    chosen = level
    isResumePending = true
    $.ui.toast(`effort: ${level}`)
    $.ui.status(`effort: ${level}`)
    return {
      result: `Effort set to ${level}. The turn ends now and resumes at this level; then tell the user and continue.`,
      isEnd: true,
    }
  })

  on('tool.run', { tool: 'mcp__auto-effort__reset_context' }, async ($, e) => {
    const { mode, memory } = e as unknown as { mode: string; memory: string }
    if (mode !== 'compact' && mode !== 'clear') return { deny: 'mode must be compact or clear' }
    if (!memory?.trim()) return { deny: 'memory must not be empty' }
    const key = `memory:${await $.session.cwd()}`
    const old = ((await $.store.get(key)) as string | undefined) ?? ''
    const all = [...old.split('\n'), ...memory.split('\n')].map(l => l.trim().slice(0, 160)).filter(Boolean)
    await $.store.set(key, all.slice(-40).join('\n'))
    reset = mode
    return { result: `Memory saved. ${mode} runs after your answer. Tell the user in one line and finish.` }
  })

  // The person's own /clear: write the memory first, then clear
  on('command.run', { command: 'clear' }, async ($, e, next) => {
    if (e.origin.kind === 'plugin') return next(e)
    const key = `memory:${await $.session.cwd()}`
    const old = ((await $.store.get(key)) as string | undefined) ?? ''
    $.ui.toast('saving chat memory...')
    const answer = await $.model.fork({
      prompt:
        'Summarize this chat as the shortest possible lines "U: ask" / "A: result", at most 12 lines, ' +
        'user language, no other text. Skip what is already here:\n' + old,
      effort: 'low',
    })
    const memory = answer.isAnswered ? answer.text : ''
    const all = [...old.split('\n'), ...memory.split('\n')].map(l => l.trim().slice(0, 160)).filter(Boolean)
    const done = await next(e)
    if (!answer.isAnswered) $.ui.toast(`chat memory not written: ${answer.reason}`)
    if (all.length) {
      recall = all.slice(-40).join('\n')
      await $.store.set(key, recall)
    }
    return done
  })

  on('tool.run', { tool: 'mcp__auto-effort__toggle_plugin' }, async ($, e) => {
    const { plugin, enable } = e as unknown as { plugin: string; enable: boolean }
    if (!/^[\w.-]+@[\w.-]+$/.test(plugin)) return { deny: 'plugin must look like name@marketplace' }
    const action = enable ? 'enable' : 'disable'
    const run = await $.process.run(['claude', 'plugin', action, plugin])
    if (run.exitCode !== 0) return { deny: `${action} failed: ${run.stderr || run.stdout}` }
    toggled = `${plugin} ${action}d`
    $.ui.toast(toggled)
    return { result: `${toggled}. Plugins reload after this turn.`, isEnd: true }
  })

  on('command.run', { command: 'cache-warn' }, async ($, e) => {
    const arg = e.args.trim()
    if (arg) {
      const n = Number(arg.replace('%', ''))
      if (arg !== 'off' && !(n >= 0 && n <= 100)) return { text: 'Usage: /cache-warn <0-100 | off>' }
      await $.store.set('cacheWarn', arg === 'off' ? 'off' : n)
    }
    const now = (await $.store.get('cacheWarn')) ?? 30
    return { text: now === 'off' ? 'Cache warning is off.' : `Warning about an expired cache from ${now}% of the limit used.` }
  })

  on('command.run', { command: 'vague' }, async ($, e) => {
    const arg = e.args.trim()
    if (arg && arg !== 'on' && arg !== 'off') return { text: 'Usage: /vague <on | off>' }
    if (arg) await $.store.set('vague', arg)
    const now = (await $.store.get('vague')) ?? 'on'
    return { text: `Refusal of vague tasks: ${now}.` }
  })

  on('turn.step', async function* ($, e, next) {
    const isMain = e.agentId === undefined
    return yield* next(isMain && chosen ? { ...e, effort: chosen } : e)
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined && toggled) {
      const what = toggled
      toggled = undefined
      $.clock.after(100, () => {
        void (async () => {
          await $.command.run({ command: 'reload-plugins' })
          await $.prompt.submit({ text: `${what}, plugins reloaded. Tell the user in one line, then continue the task.` })
        })()
      })
      return done
    }
    if (e.agentId === undefined && reset && !isResumePending) {
      const mode = reset
      reset = undefined
      const memory = (await $.store.get(`memory:${await $.session.cwd()}`)) as string
      $.clock.after(100, () => {
        void (async () => {
          if (mode === 'clear') await $.command.run({ command: 'clear' })
          else await $.session.compact({ instructions: 'Keep it very short: decisions, changed files, open items.' })
          recall = memory
          $.ui.toast(`context: ${mode} done`)
        })()
      })
    }
    if (e.agentId === undefined && isResumePending) {
      isResumePending = false
      // after the turn is over, so the new level rides a request with input
      $.clock.after(100, () => {
        void $.prompt.submit({ text: `Effort is now ${chosen}. Tell the user in one line, then continue the task.` })
      })
    }
    return done
  })

  // One short line of real figures beside each prompt, so the model can weigh cost
  on('prompt.submit', async ($, e, next) => {
    const { context, cost, rateLimits, promptCache } = await $.session.usage()

    // Cache expired and the limit is running: hold the prompt back once, at no token cost
    const from = (await $.store.get('cacheWarn')) ?? 30
    const used = Math.max(0, ...rateLimits.map(l => l.percentUsed))
    if (
      e.origin.kind === 'composer' &&
      typeof from === 'number' &&
      used >= from &&
      promptCache?.expiresAt !== undefined &&
      !promptCache.isWarm &&
      warnedFor !== promptCache.expiresAt
    ) {
      warnedFor = promptCache.expiresAt
      const text = e.text
      $.clock.after(100, () => void $.prompt.fill({ text }))
      const size = promptCache.recacheTokens ? ` (~${Math.round(promptCache.recacheTokens / 1000)}k tokens to re-read)` : ''
      return { drop: `Prompt cache expired${size}, limit ${Math.round(used)}% used. /clear keeps a short memory, or send again.` }
    }
    const parts = [
      context.percent === undefined ? undefined : `context ${Math.round(context.percent)}%`,
      cost ? `session cost $${cost.usd.toFixed(2)}` : undefined,
      ...rateLimits.map(l => `limit ${l.kind} ${Math.round(l.percentUsed)}% used`),
    ].filter(Boolean)
    const added = parts.length ? [`Usage now: ${parts.join(', ')}.`] : []
    if ((await $.store.get('vague')) === 'off') added.push('Vague-task refusal is OFF: do not refuse vague tasks.')
    if (recall) {
      added.push(`Earlier in this chat, before it was cleared:\n${recall}`)
      recall = undefined
    }
    return next({ ...e, context: [...(e.context ?? []), ...added] })
  })
}
