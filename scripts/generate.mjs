#!/usr/bin/env node
// 生成个人首页的全部 SVG：拉取 GitHub 实时数据，输出到 assets/。
// 无依赖，Node 20+。本地运行：GH_TOKEN=$(gh auth token) node scripts/generate.mjs
// STATIC=1 时不带动画，方便用不支持动画的工具预览最终画面。
import { writeFileSync, mkdirSync } from 'node:fs'

const LOGIN = process.env.PROFILE_LOGIN || 'MoYiC6'
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN
const STATIC = process.env.STATIC === '1'
const OUT = new URL('../assets/', import.meta.url)

// 展示的个人项目（按顺序）
const STACK = ['Go', 'TypeScript', 'Rust', 'Swift', 'Python', 'Postgres', 'Redis', 'Docker']
const PROJECTS = ['fanqie-desktop', 'airpods-mouse', 'WristPiano', 'omp-web']

const C = {
  bg0: '#060918', bg1: '#0c1436', line: '#243056',
  text: '#e8ecff', dim: '#8f9ac4', faint: '#56608a',
  gold: '#ffd98a', cyan: '#7dd3fc', violet: '#b4a2ff', green: '#6ee7b7',
}
const MONO = `ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace`
const SANS = `-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei','Noto Sans CJK SC',sans-serif`

// 标题「辰ing」的字形轮廓，取自 Noto Serif SC Black（SIL OFL 1.1），1000 单位/em，y 轴向上。
// GitHub 展示 SVG 时不加载字体，转成轮廓才能在所有设备上长得一样。
const GLYPHS = {
  辰: [1000, 'M725 549 643 446H264L274 418H854C869 418 880 423 884 434C857 459 818 491 786 517L784 518C794 521 801 526 804 534C771 566 725 606 725 606L650 513H301V642H881C896 642 907 647 911 658C867 699 795 754 795 754L728 670H303V676C338 682 350 695 352 712L160 729V452C160 262 148 111 23 -1L32 -14C216 68 277 189 295 334H333V95C297 89 271 85 255 83L315 -89C327 -85 338 -75 344 -62C457 -7 536 35 590 67L587 79C537 69 486 59 438 51V334H477C518 139 621 -5 819 -89C838 -27 885 21 946 30L947 43C847 59 753 86 677 130C744 150 809 173 853 191C875 186 885 189 892 198L770 306C741 268 687 207 635 157C573 203 525 261 496 334H942C958 334 969 339 972 350C927 392 852 449 852 449L784 362H298C300 390 301 419 301 449V485H840C855 485 867 490 869 501C829 539 768 587 768 587Z'],
  i: [358, 'M185 652C243 652 289 695 289 752C289 808 243 851 185 851C126 851 81 808 81 752C81 695 126 652 185 652ZM288 384 293 550 283 557 29 510V494L83 484C97 481 104 474 105 459C107 426 107 388 107 329V247C107 162 105 64 101 15H293C289 64 288 163 288 247Z', 'M27 -12H352V7L286 20H109L27 4Z'],
  n: [697, 'M27 -12V4L109 20H264L330 4V-12ZM99 15C103 65 105 162 105 247V327C105 388 105 419 102 459C101 475 97 482 82 486L27 494V510L273 557L283 550L288 429V247C288 162 290 65 294 15ZM412 15C416 65 419 160 419 247V386C419 437 410 453 381 453C356 453 325 440 282 401H240V445H289L258 419C330 521 390 556 462 556C551 556 601 502 601 385V247C601 160 604 65 608 15ZM377 -12V4L440 20H594L675 4V-12Z'],
  g: [612, 'M266 194C149 194 55 260 55 376C55 493 152 556 267 556C382 556 473 492 473 376C473 258 383 194 266 194ZM120 -148C120 -183 163 -209 265 -209C366 -209 449 -168 449 -117C449 -86 432 -69 371 -69H240C207 -69 181 -66 158 -62L169 -41C138 -79 120 -106 120 -148ZM266 218C297 218 311 245 311 375C311 507 298 532 266 532C234 532 219 506 219 375C219 244 234 218 266 218ZM232 244V205C227 171 194 138 174 111C162 96 153 79 153 58C153 36 167 22 205 22H384C515 22 579 -37 579 -121C579 -211 475 -285 240 -285C68 -285 15 -239 15 -183C15 -142 53 -91 190 -58V-48C114 -29 82 9 82 59C82 116 123 157 232 244ZM413 451 404 523 536 555 574 540V424H441Z'],
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const fmt = (n) => n.toLocaleString('en-US')
const r1 = (n) => Math.round(n * 10) / 10
function prng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
// 动画只定义「起始状态」，不带样式时画面就是最终状态
const anim = (name, dur, delay = 0, extra = 'both') => (STATIC ? '' : ` style="animation:${name} ${dur}s ${r1(delay)}s ${extra}"`)

const KEYFRAMES = `
@keyframes in{from{opacity:0}}
@keyframes out{to{opacity:0}}
@keyframes rise{from{opacity:0;transform:translateY(10px)}}
@keyframes draw{from{stroke-dashoffset:1}}
@keyframes tw{50%{opacity:.2}}
@keyframes blink{50%{opacity:0}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes shoot{0%{transform:translate(0,0);opacity:0}1.5%{opacity:1}9%{transform:translate(-320px,160px);opacity:0}100%{transform:translate(-320px,160px);opacity:0}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`

function svg(w, h, body, extraCss = '', extraDefs = '') {
  const id = `bg${w}x${h}`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">
<defs>
<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.bg1}"/><stop offset="1" stop-color="${C.bg0}"/></linearGradient>
<clipPath id="clip"><rect width="${w}" height="${h}" rx="14"/></clipPath>
${extraDefs}</defs>
${STATIC ? '' : `<style>${KEYFRAMES}${extraCss}</style>`}
<g clip-path="url(#clip)">
<rect width="${w}" height="${h}" fill="url(#${id})"/>
${body}
</g>
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="14" fill="none" stroke="${C.line}"/>
</svg>
`
}

// 背景星点
function starfield(w, h, n, seed) {
  const rnd = prng(seed)
  let s = ''
  for (let i = 0; i < n; i++) {
    const x = r1(rnd() * w), y = r1(rnd() * h), r = r1(0.4 + rnd() ** 3 * 1.1), o = r1(0.2 + rnd() * 0.5)
    const tw = rnd() < 0.4 ? anim('tw', r1(2.5 + rnd() * 4), rnd() * 5, 'ease-in-out infinite') : ''
    s += `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${o}"${tw}/>`
  }
  return s
}

// 等宽网格排版：每段文字用 textLength 钉死宽度，换字体也不会错位
const isWide = (ch) => /[\u2e80-\u9fff\uff00-\uffef\u3000-\u303f]/.test(ch)
const cells = (s) => [...s].reduce((n, ch) => n + (isWide(ch) ? 2 : 1), 0)
function mono(segs, x, y, size = 13.5) {
  const cw = size * 0.6
  let col = 0, s = ''
  for (const [text, fill = C.text, weight = 400] of segs) {
    const n = cells(text)
    if (text.trim()) s += `<text x="${r1(x + col * cw)}" y="${y}" font-family="${MONO}" font-size="${size}" font-weight="${weight}" fill="${fill}" textLength="${r1(n * cw)}" xml:space="preserve">${esc(text)}</text>`
    col += n
  }
  return s
}
// 打字效果：逐字符定位并依次显示，光标按步进移动
function typed(text, x, y, { size = 13.5, fill = C.text, start = 0, cps = 26, weight = 400, stay = true } = {}) {
  const cw = size * 0.6, chars = [...text], dur = r1(chars.length / cps)
  let s = `<text y="${y}" font-family="${MONO}" font-size="${size}" font-weight="${weight}" fill="${fill}">`
  chars.forEach((ch, i) => {
    if (ch !== ' ') s += `<tspan x="${r1(x + i * cw)}"${anim('in', 0.01, start + i / cps)}>${esc(ch)}</tspan>`
  })
  s += '</text>'
  const end = x + chars.length * cw
  if (STATIC) return stay ? s + `<rect x="${r1(end + 2)}" y="${y - size + 2}" width="${r1(cw)}" height="${size + 2}" fill="${fill}"/>` : s
  const kf = `cur${Math.round(x)}_${Math.round(y)}`
  const tail = stay ? `blink 1.1s ${r1(start + dur)}s steps(1) infinite` : `out .01s ${r1(start + dur + 0.4)}s forwards`
  s += `<style>@keyframes ${kf}{to{transform:translateX(${r1(chars.length * cw)}px)}}</style>`
  s += `<rect x="${r1(x + 2)}" y="${y - size + 2}" width="${r1(cw)}" height="${size + 2}" fill="${fill}" style="animation:in .01s ${r1(start)}s both,${kf} ${dur}s ${r1(start)}s steps(${chars.length}) both,${tail}"/>`
  return s
}

// ───────────────────────── 头图：星空 + 猫座 ─────────────────────────
function hero() {
  const W = 840, H = 340
  // 猫座星图：坐着的猫。[x, y, 星等(1 最亮)]
  const P = {
    earL0: [40, 62, 3], earL: [52, 14, 1], earL1: [80, 46, 3], earR1: [120, 46, 3], earR: [148, 14, 1], earR0: [160, 62, 3],
    cheekR: [166, 100, 2], chin: [100, 132, 2], cheekL: [34, 100, 2],
    chest: [70, 190, 3], pawL: [62, 262, 2], pawR: [150, 262, 3], hip: [206, 236, 1], back: [184, 166, 2],
    tail1: [244, 222, 3], tail2: [262, 176, 2], tail3: [240, 140, 1],
  }
  const paths = [
    ['earL0', 'earL', 'earL1', 'earR1', 'earR', 'earR0', 'cheekR', 'chin', 'cheekL', 'earL0'],
    ['chin', 'chest', 'pawL', 'pawR', 'hip', 'back', 'cheekR'],
    ['hip', 'tail1', 'tail2', 'tail3'],
  ]
  const ox = 530, oy = 36, t0 = 0.9, step = 0.2
  let cat = '', t = t0
  const litAt = {}
  for (const path of paths) {
    litAt[path[0]] ??= t
    for (let i = 1; i < path.length; i++) {
      const [x1, y1] = P[path[i - 1]], [x2, y2] = P[path[i]]
      cat += `<path d="M${x1} ${y1}L${x2} ${y2}" pathLength="1" stroke-dasharray="1" stroke="${C.cyan}" stroke-opacity=".5" stroke-width="1"${anim('draw', step, t, 'linear both')}/>`
      t += step
      litAt[path[i]] ??= t
    }
  }
  for (const [k, [x, y, mag]] of Object.entries(P)) {
    const r = [0, 3.2, 2.4, 1.8][mag], fill = mag === 1 ? C.gold : '#fff'
    cat += `<g${anim('in', 0.4, litAt[k] - 0.1)}>${mag < 3 ? `<circle cx="${x}" cy="${y}" r="${r * 3}" fill="${fill}" opacity=".16"/>` : ''}<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/></g>`
  }
  // 眼睛和鼻子：不连线的亮星
  const tEnd = t
  for (const [x, y] of [[76, 86], [124, 86]]) {
    cat += `<g${anim('in', 0.5, tEnd)}><g${anim('tw', 3.2, tEnd + 1, 'ease-in-out infinite')}><circle cx="${x}" cy="${y}" r="8" fill="${C.gold}" opacity=".2"/><circle cx="${x}" cy="${y}" r="3" fill="${C.gold}"/></g></g>`
  }
  cat += `<circle cx="100" cy="106" r="1.6" fill="#fff"${anim('in', 0.5, tEnd)}/>`
  cat += `<g${anim('in', 0.8, tEnd + 0.3)}><text x="232" y="62" font-family="${MONO}" font-size="11" letter-spacing="3" fill="${C.dim}">FELIS</text><text x="232" y="78" font-family="${SANS}" font-size="11" fill="${C.faint}">猫座</text></g>`

  // 星图经纬圈
  const cx = ox + 140, cy = oy + 140
  let chart = ''
  for (const r of [70, 130, 190, 250]) chart += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#fff" stroke-opacity=".05" stroke-dasharray="2 6"/>`
  for (let a = 0; a < 12; a++) {
    const rad = (a * Math.PI) / 6
    chart += `<line x1="${r1(cx + 70 * Math.cos(rad))}" y1="${r1(cy + 70 * Math.sin(rad))}" x2="${r1(cx + 250 * Math.cos(rad))}" y2="${r1(cy + 250 * Math.sin(rad))}" stroke="#fff" stroke-opacity=".035"/>`
  }

  // 标题轮廓
  const size = 118, k = size / 1000, bx = 54, by = 178
  let title = '', pen = 0
  for (const ch of '辰ing') {
    const [adv, ...ds] = GLYPHS[ch]
    title += `<path transform="translate(${r1(bx + pen * k)} ${by}) scale(${k} ${-k})" d="${ds.join('')}" fill="url(#${ch === '辰' ? 'tg' : 'tw'})"/>`
    pen += adv + (ch === '辰' ? 40 : 0)
  }

  const shoot = (x, y, delay, dur) => STATIC ? '' : `<line x1="${x}" y1="${y}" x2="${x + 70}" y2="${y - 35}" stroke="url(#sg${x})" stroke-width="1.6" stroke-linecap="round" opacity="0" style="animation:shoot ${dur}s ${delay}s linear infinite"/>`
  const sgrad = (x, y) => `<linearGradient id="sg${x}" gradientUnits="userSpaceOnUse" x1="${x}" y1="${y}" x2="${x + 70}" y2="${y - 35}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`

  const body = `
<rect width="${W}" height="${H}" fill="url(#neb1)"/><rect width="${W}" height="${H}" fill="url(#neb2)"/>
${starfield(W, H, 130, 711)}
<g${STATIC ? '' : ` style="transform-origin:${cx}px ${cy}px;animation:spin 240s linear infinite"`}>${chart}</g>
${shoot(520, 40, 2.5, 11)}${shoot(330, 20, 7, 17)}
<g transform="translate(${ox} ${oy})" fill="none">${cat}</g>
<text x="56" y="62" font-family="${MONO}" font-size="11" letter-spacing="3" fill="${C.dim}"${anim('in', 1, 0.2)}>WUHAN · 30.59°N 114.31°E</text>
<g${anim('rise', 0.9, 0.3, 'cubic-bezier(.2,.7,.2,1) both')}>${title}</g>
${typed('AI Agent Builder · Open Source Explorer', 56, 232, { size: 16, start: 1.4, fill: C.cyan })}
<text x="56" y="264" font-family="${MONO}" font-size="12.5" fill="${C.dim}"${anim('in', 1.2, 3.2)}>Building agents that act, remember, and grow.</text>`
  const defs = `
<radialGradient id="neb1" cx=".78" cy=".45" r=".6"><stop offset="0" stop-color="#4338ca" stop-opacity=".38"/><stop offset="1" stop-color="#4338ca" stop-opacity="0"/></radialGradient>
<radialGradient id="neb2" cx=".1" cy="1" r=".7"><stop offset="0" stop-color="#0e7490" stop-opacity=".3"/><stop offset="1" stop-color="#0e7490" stop-opacity="0"/></radialGradient>
<linearGradient id="tg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff6dc"/><stop offset="1" stop-color="${C.gold}"/></linearGradient>
<linearGradient id="tw" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#c7d2fe"/></linearGradient>
${sgrad(520, 40)}${sgrad(330, 20)}`
  return svg(W, H, body, '', defs)
}

// ───────────────────────── 终端：智能体自述 ─────────────────────────
function terminal(d) {
  const W = 840, lh = 23, x0 = 30, y0 = 78
  const G = C.gold, D = C.dim
  const stack = STACK.flatMap((name, i) => [[i ? ' · ' : '', C.faint], [name, C.text]])
  const up = d.upstream.repos.slice(0, 3).map((r) => r.name.split('/')[1])
  const calls = [
    [[['Read', C.text, 700], ['(profile)', D]],
      [['辰ing', G, 700], [' · Wuhan, China · AI agent builder, open source explorer', D]]],
    [[['Query', C.text, 700], ['(contributions, last: "1y")', D]],
      [[fmt(d.total), G, 700], [' contributions · ', D], [`${d.longest}`, G, 700], [' day longest streak · ', D], [`${d.prs}`, G, 700], [' pull requests', D]]],
    [[['Search', C.text, 700], ['(pull requests, merged: upstream)', D]],
      [[`${d.upstream.count}`, G, 700], [` merged into ${d.upstream.repos.length} repos · `, D], [up.join(' · '), C.text]]],
    [[['Scan', C.text, 700], ['(stack)', D]], stack],
  ]
  let body = '', row = 0, t = 0.5
  const cmd = 'agent run "who is MoYiC6?"'
  body += mono([['❯ ', C.violet, 700]], x0, y0) + typed(cmd, x0 + 2 * 8.1, y0, { start: t, stay: false })
  t += cmd.length / 26 + 0.5
  row = 2
  for (const [call, result] of calls) {
    body += `<g${anim('in', 0.25, t)}><circle cx="${x0 + 4}" cy="${y0 + row * lh - 4.5}" r="3.6" fill="${C.green}"/>${mono([['  '], ...call], x0, y0 + row * lh)}</g>`
    body += `<g${anim('in', 0.35, t + 0.55)}>${mono([['  └ ', C.faint], ...result], x0, y0 + (row + 1) * lh)}</g>`
    row += 2
    t += 1.05
  }
  row += 1
  body += `<g${anim('in', 0.4, t + 0.2)}>${mono([['✓ ', C.green, 700], ['Done', C.text, 700], [` · ${calls.length} tool calls · verdict: `, D], ['ships things, likes cats', C.cyan]], x0, y0 + row * lh)}</g>`
  row += 1
  body += `<g${anim('in', 0.01, t + 0.9)}>${mono([['❯ ', C.violet, 700]], x0, y0 + row * lh)}<rect x="${x0 + 18}" y="${y0 + row * lh - 11.5}" width="8.1" height="15.5" fill="${C.text}"${anim('blink', 1.1, t + 0.9, 'steps(1) infinite')}/></g>`
  const H = y0 + row * lh + 26
  const chrome = `<rect width="${W}" height="40" fill="#fff" opacity=".035"/><line x1="0" y1="40" x2="${W}" y2="40" stroke="${C.line}"/>
<circle cx="24" cy="20" r="5.5" fill="#ff5f57"/><circle cx="43" cy="20" r="5.5" fill="#febc2e"/><circle cx="62" cy="20" r="5.5" fill="#28c840"/>
<text x="${W / 2}" y="24.5" text-anchor="middle" font-family="${MONO}" font-size="12" fill="${C.dim}">辰ing — agent — 96×24</text>`
  return svg(W, H, chrome + body)
}

// ───────────────────────── 贡献星空 ─────────────────────────
function sky(d) {
  const W = 840, H = 292, gx = 50, gy = 150, cell = 14
  const rnd = prng(1996)
  const stats = [[fmt(d.total), 'contributions · 1y'], [`${d.longest}`, 'day longest streak'], [fmt(d.prs), 'pull requests · 1y'], [fmt(d.upstream.count), 'merged upstream'], [fmt(d.stars), 'stars earned']]
  let body = starfield(W, H, 40, 77)
  body += `<text x="${gx}" y="42" font-family="${MONO}" font-size="11" letter-spacing="3" fill="${C.dim}">CONTRIBUTION SKY</text><text x="${W - gx}" y="42" text-anchor="end" font-family="${SANS}" font-size="11.5" fill="${C.faint}">每颗星是一天，越亮提交越多</text>`
  stats.forEach(([n, label], i) => {
    const x = gx + i * 150
    body += `<g${anim('rise', 0.6, 0.15 + i * 0.12)}><text x="${x}" y="92" font-family="${SANS}" font-size="30" font-weight="700" fill="${i ? C.text : C.gold}">${n}</text><text x="${x}" y="112" font-family="${MONO}" font-size="10.5" fill="${C.dim}">${label}</text></g>`
  })
  // GitHub 自带的分级按最大值划分，少数爆发日会把其余日子全压成最暗；这里按非零天数的四分位重排
  const sorted = d.weeks.flatMap((w) => w.contributionDays).map((x) => x.contributionCount).filter(Boolean).sort((a, b) => a - b)
  const cut = [0.25, 0.5, 0.75].map((q) => sorted[Math.floor(sorted.length * q)] ?? 0)
  const level = (n) => (n ? 1 + cut.filter((c) => n > c).length : 0)
  const weeks = d.weeks.slice(-53)
  let lastMonth = -1
  weeks.forEach((w, wi) => {
    let col = ''
    for (const day of w.contributionDays) {
      const lv = level(day.contributionCount), dow = new Date(day.date + 'T00:00:00Z').getUTCDay()
      const j = lv ? 1.8 : 0.6
      const x = r1(gx + wi * cell + cell / 2 + (rnd() - 0.5) * j * 2), y = r1(gy + dow * cell + cell / 2 + (rnd() - 0.5) * j * 2)
      if (lv === 0) col += `<circle cx="${x}" cy="${y}" r=".8" fill="#fff" opacity=".16"/>`
      else if (lv === 4) col += `<g${rnd() < 0.5 ? anim('tw', r1(2.4 + rnd() * 3), rnd() * 4, 'ease-in-out infinite') : ''}><circle cx="${x}" cy="${y}" r="6" fill="${C.gold}" opacity=".16"/><circle cx="${x}" cy="${y}" r="2.9" fill="${C.gold}"/></g>`
      else col += `<circle cx="${x}" cy="${y}" r="${[0, 1.4, 2, 2.5][lv]}" fill="${lv === 3 ? '#fff' : C.cyan}" opacity="${[0, 0.5, 0.75, 0.95][lv]}"/>`
    }
    body += `<g${anim('in', 0.5, 0.6 + wi * 0.03)}>${col}</g>`
    const first = new Date(w.contributionDays[0].date + 'T00:00:00Z')
    if (first.getUTCMonth() !== lastMonth && w.contributionDays.length === 7) {
      if (lastMonth !== -1 || first.getUTCDate() <= 7) body += `<text x="${gx + wi * cell + 2}" y="${gy + 7 * cell + 18}" font-family="${MONO}" font-size="10" fill="${C.faint}">${first.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })}</text>`
      lastMonth = first.getUTCMonth()
    }
  })
  return svg(W, H, body)
}

// ───────────────────────── 项目卡片 ─────────────────────────
function wrap(text, max, lines) {
  const width = (t) => [...t].reduce((n, ch) => n + (isWide(ch) ? 1 : 0.56), 0)
  const out = ['']
  for (const tok of text.match(/[\u2e80-\u9fff\uff00-\uffef\u3000-\u303f]|[^\s\u2e80-\u9fff\uff00-\uffef\u3000-\u303f]+\s*|\s+/g) || []) {
    if (width(out.at(-1) + tok.trimEnd()) > max) {
      if (out.length === lines) { out[lines - 1] = out[lines - 1].trimEnd().replace(/.$/, '…'); break }
      out.push('')
    }
    out[out.length - 1] += tok
  }
  return out.map((l) => l.trim())
}
function card(repo) {
  const W = 412, H = 132
  const desc = wrap(repo.description || '', 27.5, 2)
  const lang = repo.primaryLanguage
  const body = `${starfield(W, H, 22, repo.name.length * 131 + repo.name.charCodeAt(0))}
<text x="24" y="38" font-family="${MONO}" font-size="16" font-weight="700" fill="${C.cyan}">${esc(repo.name)}</text>
${repo.stargazerCount ? `<text x="${W - 24}" y="38" text-anchor="end" font-family="${MONO}" font-size="12.5" fill="${C.gold}">★ ${fmt(repo.stargazerCount)}</text>` : ''}
${desc.map((l, i) => `<text x="24" y="${64 + i * 19}" font-family="${SANS}" font-size="12.5" fill="${C.dim}">${esc(l)}</text>`).join('')}
${lang ? `<circle cx="29" cy="${H - 22}" r="5" fill="${lang.color || C.dim}"/><text x="41" y="${H - 18}" font-family="${MONO}" font-size="11.5" fill="${C.text}">${esc(lang.name)}</text>` : ''}`
  return svg(W, H, body)
}

// ───────────────────────── 数据 ─────────────────────────
async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${TOKEN}`, 'content-type': 'application/json', 'user-agent': 'profile-readme-generator' },
    body: JSON.stringify({ query, variables }),
  })
  const json = await res.json()
  if (!res.ok || json.errors) throw new Error(`GitHub GraphQL 请求失败：${res.status} ${JSON.stringify(json.errors || json)}`)
  return json.data
}

async function load() {
  const { user, search } = await gql(`query($login:String!,$q:String!){
    user(login:$login){
      contributionsCollection{ totalPullRequestContributions
        contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } } }
      repositories(first:100, ownerAffiliations:OWNER, privacy:PUBLIC, isFork:false){
        nodes{ name description stargazerCount primaryLanguage{name color} } }
    }
    search(query:$q, type:ISSUE, first:100){ issueCount nodes{ ... on PullRequest{ repository{ nameWithOwner stargazerCount } } } }
  }`, { login: LOGIN, q: `author:${LOGIN} type:pr is:merged is:public -user:${LOGIN}` })

  const cal = user.contributionsCollection.contributionCalendar
  const days = cal.weeks.flatMap((w) => w.contributionDays)
  let longest = 0, run = 0
  for (const day of days) { run = day.contributionCount ? run + 1 : 0; longest = Math.max(longest, run) }
  const repos = user.repositories.nodes
  const up = new Map()
  for (const n of search.nodes) if (n.repository) up.set(n.repository.nameWithOwner, n.repository.stargazerCount)
  return {
    total: cal.totalContributions, weeks: cal.weeks, longest,
    prs: user.contributionsCollection.totalPullRequestContributions,
    stars: repos.reduce((n, r) => n + r.stargazerCount, 0),
    upstream: { count: search.issueCount, repos: [...up].map(([name, stars]) => ({ name, stars })).sort((a, b) => b.stars - a.stars) },
    projects: PROJECTS.map((name) => repos.find((r) => r.name === name)).filter(Boolean),
  }
}

if (!TOKEN) throw new Error('缺少 GH_TOKEN 或 GITHUB_TOKEN')
const data = await load()
mkdirSync(OUT, { recursive: true })
const files = { 'hero.svg': hero(), 'terminal.svg': terminal(data), 'sky.svg': sky(data) }
for (const repo of data.projects) files[`card-${repo.name}.svg`] = card(repo)
for (const [name, content] of Object.entries(files)) writeFileSync(new URL(name, OUT), content)
console.log(`已生成 ${Object.keys(files).length} 个文件：${data.total} 次贡献，最长连续 ${data.longest} 天，上游合并 ${data.upstream.count} 个 PR`)
