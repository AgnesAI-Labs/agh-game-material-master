// AGH community plugin — game material studio (tool surface).
//
// Upstream is a web-GUI plugin: a remote service ("gameStudio") controls eight
// modules (8-direction sprites, image generation, sequence frames, rig
// animation, isometric map editor, top-down map editor, music editor, sound
// effects) and a browser half renders their editors.
//
// This package keeps the whole control plane — the gateway behind the single
// upstream tool `game_material` — and exposes it on the AGH tool surface. The
// browser half and its RPC channel are host-side UI that AGH does not provide;
// every operation the GUI performed is reachable from the tool actions below,
// because the tool dispatches onto the same gateway methods the GUI called.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GameStudioGateway } from './lib/index.js'
import { registerStudioTools } from './lib/tools.js'

export const name = 'game-material-master'

// TypeBox markers: AGH requires the parameters schema to carry TypeBox.Kind, so
// the plain JSON Schema used upstream is annotated in place.
const Kind = Symbol.for('TypeBox.Kind')
const Optional = Symbol.for('TypeBox.Optional')
const KIND_BY_TYPE = {
  object: 'Object',
  array: 'Array',
  string: 'String',
  number: 'Number',
  integer: 'Number',
  boolean: 'Boolean',
  null: 'Null',
  tuple: 'Tuple',
  record: 'Record',
}

function toTypeBox(node) {
  if (Array.isArray(node)) return node.map(toTypeBox)
  if (node === null || typeof node !== 'object') return node
  const out = {}
  for (const [key, value] of Object.entries(node)) {
    if (key === 'properties' && value && typeof value === 'object') {
      out.properties = {}
      for (const [propName, propSchema] of Object.entries(value)) {
        out.properties[propName] = toTypeBox(propSchema)
      }
    } else if (key === 'items' || key === 'additionalProperties' || key === 'anyOf' || key === 'oneOf' || key === 'allOf' || key === 'not') {
      out[key] = typeof value === 'boolean' ? value : toTypeBox(value)
    } else {
      out[key] = value
    }
  }
  if (typeof out.type === 'string' && KIND_BY_TYPE[out.type]) out[Kind] = KIND_BY_TYPE[out.type]
  if (out.type === 'object' && out.properties) {
    const required = new Set(Array.isArray(out.required) ? out.required : [])
    for (const [propName, propSchema] of Object.entries(out.properties)) {
      if (!required.has(propName) && propSchema && typeof propSchema === 'object') {
        propSchema[Optional] = 'Optional'
      }
    }
  }
  return out
}

function textOf(error) {
  return error instanceof Error ? error.message : String(error)
}

// Project / job ids are directory names, so a payload id must never be able to
// walk out of the plugin data root. Upstream validated ids on the GUI side only;
// the tool surface is a second entry point, so it validates them here too.
const ID_KEYS = ['id', 'projectId', 'jobId', 'songId', 'versionId', 'scoreId', 'sequenceId', 'imageJobId']
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/

function assertSafeIds(payload) {
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) return
  for (const key of ID_KEYS) {
    const value = payload[key]
    if (typeof value !== 'string') continue
    if (!ID_PATTERN.test(value) || value.includes('..')) {
      throw new Error(`${key} 不是合法的项目标识：${value}`)
    }
  }
}

function guardGateway(gateway) {
  for (const proto of [gateway, Object.getPrototypeOf(gateway)]) {
    for (const key of Object.getOwnPropertyNames(proto ?? {})) {
      const original = gateway[key]
      if (typeof original !== 'function' || key === 'constructor' || key === 'assertSurface') continue
      gateway[key] = function guarded(payload, ...rest) {
        assertSafeIds(payload)
        return original.call(gateway, payload, ...rest)
      }
    }
  }
  return gateway
}

function makeHost(ctx) {
  return {
    tools: {
      register(definition) {
        return ctx.tools.register({
          name: definition.name,
          description: definition.description,
          parameters: toTypeBox(definition.parameters),
          meta: {
            isReadOnly: false,
            isDestructive: false,
            isConcurrencySafe: false,
            // Results can come from user-configured model / audio backends.
            isOpenWorld: true,
          },
          async execute(args, exec) {
            try {
              const value = await definition.execute(args, exec ?? {})
              const blocks = definition.output?.render?.(args, value)
              const content =
                Array.isArray(blocks) && blocks.length > 0
                  ? blocks
                  : [{ type: 'text', text: JSON.stringify(value ?? null, null, 2) }]
              return { content }
            } catch (error) {
              return { content: [{ type: 'text', text: textOf(error) }], isError: true }
            }
          },
        })
      },
    },
  }
}

export const main = {
  name: 'game-material-master',
  apply(ctx) {
    // The gateway only reads `ctx` for optional host services; AGH provides the
    // tool surface separately, so a small stand-in keeps the constructor happy.
    const hostCtx = {
      get: () => undefined,
      effect: (fn) => {
        fn()
        return () => {}
      },
      typert: { register: () => () => {} },
    }
    const gateway = new GameStudioGateway(hostCtx)
    gateway.assertSurface()
    guardGateway(gateway)
    registerStudioTools(makeHost(ctx), gateway)

    if (ctx.skills !== undefined) {
      const here = dirname(fileURLToPath(import.meta.url))
      const body = readFileSync(join(here, 'skills', 'game-material-master', 'SKILL.md'), 'utf8')
      ctx.skills.register({
        name: 'game-material-master',
        description:
          '游戏素材大师操作手册：八个模块（八方向图 / 图片 / 序列帧 / 骨骼动画 / 45° 地图 / 俯视地图 / 音乐 / 音效）的推进顺序、计费边界与验收方式。',
        body,
      })
    }
  },
}
