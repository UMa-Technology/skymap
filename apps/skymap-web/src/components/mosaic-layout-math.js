// SkyMap - Copyright (C) 2026 Suzhou UMa Technology Co., Ltd
//
// This program is licensed under the terms of the GNU AGPL v3.
// The terms of the AGPL v3 license can be found in the main directory of this
// repository.

// 可编辑马赛克（showMosaicLayout）的纯函数：格坐标、屏幕投影正反算、手势判别。
// 网格钉在天上：锚点（网格中心）是一个天球坐标，格位在以锚点为切点的平面上按网格坐标排，
// 与 mosaic-math.js 的刚性网格同一模型（mosaicSkyOffset + tangentPlaneToRaDec）。

// 位移不超过它（CSS px）松手算点击；超过就是拖动
export const TAP_MAX_MOVE = 10
// 按住不动这么久进入单格微调（宿主开 tileEdit 才生效）
export const LONG_PRESS_MS = 400
// 格子短边小于它就不接手手势（手势回给星图），宿主提示放大后再编辑
export const MIN_HIT_PX = 44

// 格在网格坐标里的位置（单位 = 一格步距），原点是网格中心。dx / dy 是单格微调
export function gridCoord (tile, cols, rows) {
  return {
    gx: tile.col - (cols - 1) / 2 + (tile.dx || 0),
    gy: tile.row - (rows - 1) / 2 + (tile.dy || 0)
  }
}

// 引擎的屏幕投影（立体投影，同 framing-overlay.vue viewToScreen）：焦距 f = 视口高 / (4·tan(视场/4))。
// VIEW 系 -z 朝屏幕里；视线背后（z/|v| > 0.95）返回 null
export function screenFromView (v, width, height, fovYRad) {
  const n = Math.hypot(v[0], v[1], v[2])
  if (!(n > 0) || v[2] / n > 0.95) return null
  const f = height / (4 * Math.tan(fovYRad / 4))
  const k = 2 * f / (1 - v[2] / n)
  return [width / 2 + k * v[0] / n, height / 2 - k * v[1] / n]
}

// screenFromView 的反算：屏幕点 → VIEW 系单位向量。拖网格时用它把手指位置换回天球
export function viewFromScreen (sx, sy, width, height, fovYRad) {
  const f = height / (4 * Math.tan(fovYRad / 4))
  const x = (sx - width / 2) / (2 * f)
  const y = -(sy - height / 2) / (2 * f)
  const r2 = x * x + y * y
  return [2 * x / (1 + r2), 2 * y / (1 + r2), -(1 - r2) / (1 + r2)]
}

// 屏幕上的位移 → 网格坐标位移（单位 = 一格步距）。rotationDeg 是网格的屏幕角（CSS 顺时针为正）
export function screenDeltaToGrid (ddx, ddy, rotationDeg, stepXPx, stepYPx) {
  const r = rotationDeg * Math.PI / 180
  const c = Math.cos(r)
  const s = Math.sin(r)
  return {
    gx: (ddx * c + ddy * s) / stepXPx,
    gy: (-ddx * s + ddy * c) / stepYPx
  }
}

// 一个按压当前该算什么：还在判断（pending）/ 拖动（drag）
export function pressMode (moved) {
  return moved > TAP_MAX_MOVE ? 'drag' : 'pending'
}

// 格子够不够大、接不接手手势（易达性：短边 < 44 pt 点不准）
export function tileHittable (widthPx, heightPx) {
  return Math.min(widthPx, heightPx) >= MIN_HIT_PX
}

// 外接框占屏比例超过 maxFraction 时要放大视场的倍数（≤ 1 不用缩）
export function fitScale (bboxW, bboxH, width, height, maxFraction = 0.7) {
  if (!(width > 0) || !(height > 0)) return 1
  return Math.max(bboxW / (width * maxFraction), bboxH / (height * maxFraction))
}

// 单个格配置的规整：缺省字段补齐，非法值丢掉。宿主传错一格不该拖垮整个网格
export function normalizeTile (t) {
  if (!t || typeof t !== 'object' || t.key === undefined || t.key === null) return null
  const col = Number(t.col)
  const row = Number(t.row)
  if (!Number.isFinite(col) || !Number.isFinite(row)) return null
  const state = ['normal', 'selected', 'warn', 'slot'].includes(t.state) ? t.state : 'normal'
  return {
    key: String(t.key),
    col,
    row,
    dx: Number.isFinite(Number(t.dx)) ? Number(t.dx) : 0,
    dy: Number.isFinite(Number(t.dy)) ? Number(t.dy) : 0,
    enabled: state === 'slot' ? false : t.enabled !== false,
    label: t.label === undefined || t.label === null ? '' : String(t.label),
    state
  }
}

// 不对齐画法（无旋转器）：每格框相对网格的屏幕旋转 = 该格本地北向屏幕角 − 锚点北向屏幕角，归一到 (−180, 180]
export function tileGridRotation (tileNorthDeg, anchorNorthDeg) {
  let d = (tileNorthDeg - anchorNorthDeg) % 360
  if (d > 180) d -= 360
  if (d <= -180) d += 360
  return d === 0 ? 0 : d
}

// 被一组旋转矩形的并集完全盖住的最大轴对齐矩形（裁剪范围）。rects: [{cx, cy, w, h, rot}]，
// 网格坐标系像素、rot 为相对网格轴的度数；返回 {x, y, w, h}（左上角 + 宽高，同一坐标系），空输入返回 null。
// 做法：并集外接框按长边 cells 格栅格化，格心落在任一矩形内记 1，再用「直方图最大矩形」求最大全 1 矩形。
// 精度是半格，画示意范围够用
export function largestCoveredRect (rects, cells = 160) {
  if (!Array.isArray(rects) || rects.length === 0) return null
  const pre = rects.map(r => {
    const a = (r.rot || 0) * Math.PI / 180
    return { cx: r.cx, cy: r.cy, hw: r.w / 2, hh: r.h / 2, c: Math.cos(a), s: Math.sin(a) }
  })
  let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity
  for (const r of pre) {
    const ex = Math.abs(r.hw * r.c) + Math.abs(r.hh * r.s)
    const ey = Math.abs(r.hw * r.s) + Math.abs(r.hh * r.c)
    minX = Math.min(minX, r.cx - ex); maxX = Math.max(maxX, r.cx + ex)
    minY = Math.min(minY, r.cy - ey); maxY = Math.max(maxY, r.cy + ey)
  }
  const size = Math.max(maxX - minX, maxY - minY) / cells
  if (!(size > 0)) return null
  const nx = Math.max(1, Math.ceil((maxX - minX) / size))
  const ny = Math.max(1, Math.ceil((maxY - minY) / size))
  const heights = new Array(nx).fill(0)
  let best = null
  for (let j = 0; j < ny; j++) {
    const y = minY + (j + 0.5) * size
    for (let i = 0; i < nx; i++) {
      const x = minX + (i + 0.5) * size
      let hit = false
      for (const r of pre) {
        const dx = x - r.cx
        const dy = y - r.cy
        if (Math.abs(dx * r.c + dy * r.s) <= r.hw && Math.abs(-dx * r.s + dy * r.c) <= r.hh) { hit = true; break }
      }
      heights[i] = hit ? heights[i] + 1 : 0
    }
    // 这一行为底的直方图最大矩形（单调栈）
    const stack = []
    for (let i = 0; i <= nx; i++) {
      const h = i < nx ? heights[i] : 0
      let start = i
      while (stack.length && stack[stack.length - 1][1] >= h) {
        const [s0, h0] = stack.pop()
        const area = h0 * (i - s0)
        if (area > 0 && (!best || area > best.area)) best = { area, i0: s0, i1: i, j0: j - h0 + 1, j1: j + 1 }
        start = s0
      }
      stack.push([start, h])
    }
  }
  if (!best) return null
  return { x: minX + best.i0 * size, y: minY + best.j0 * size, w: (best.i1 - best.i0) * size, h: (best.j1 - best.j0) * size }
}
