// SkyMap - Copyright (C) 2026 Suzhou UMa Technology Co., Ltd
//
// This program is licensed under the terms of the GNU AGPL v3.
// The terms of the AGPL v3 license can be found in the main directory of this
// repository.

// 星空文化的数据是手写的，错了引擎不会在构建时报：id 与目录名不等会撞断言，图或共用的
// 星座写错则是静默少一幅、点了不亮。
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '../../../skydata/skycultures')
const load = (key) => JSON.parse(readFileSync(join(root, key, 'index.json'), 'utf8'))
const keys = readdirSync(root).filter((k) => existsSync(join(root, k, 'index.json')))

describe('skycultures', () => {
  it.each(keys)('%s：id 等于目录名，图都在，共用的星座存在且自己没有图', (key) => {
    const data = load(key)
    expect(data.id).toBe(key)
    const byId = new Map(data.constellations.map((c) => [c.id, c]))
    for (const { id, image } of data.constellations) {
      if (!image) continue
      expect(existsSync(join(root, key, image.file)), `${id} ${image.file}`).toBe(true)
      expect(image.anchors).toHaveLength(3)
      const shared = image.shared_with || []
      expect(shared.length).toBeLessThanOrEqual(8)
      for (const other of shared) {
        expect(byId.has(other), `${id} -> ${other}`).toBe(true)
        expect(byId.get(other).image, other).toBeUndefined()
      }
    }
  })

  it('chinese 与 chinese-new 只有 id 不同，图各是各的', () => {
    const a = load('chinese')
    const b = load('chinese-new')
    expect({ ...b, id: a.id }).toEqual(a)
    expect(a.constellations.filter((c) => c.image)).toHaveLength(18)
  })
})
