// src/components/game/Logo.tsx - 首页品牌 Logo（扁平几何向日葵）
//   · 纯 SVG：双层渐变花瓣 + 籽纹圆心 + 双叶，奶油渐变圆角徽章底
//   · 明确非毛绒风（无绒毛/缝线/纽扣眼），与扁平徽章图标同体系
//   · 同款设计同步在 src/app/icon.svg（favicon）

const PETALS_OUTER = Array.from({ length: 12 }, (_, i) => i * 30)
const PETALS_INNER = Array.from({ length: 12 }, (_, i) => 15 + i * 30)
const SEEDS = Array.from({ length: 19 }, (_, i) => {
  const r = 3.2 + (i % 3) * 4.6
  const a = i * 2.39996
  return { cx: 60 + Math.cos(a) * r, cy: 58 + Math.sin(a) * r }
})

export default function Logo({ size = 132, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label="单词农场"
    >
      <defs>
        <linearGradient id="wf-logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF8DC" />
          <stop offset="0.55" stopColor="#FFEFB8" />
          <stop offset="1" stopColor="#DFF2C4" />
        </linearGradient>
        <linearGradient id="wf-logo-petal" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#F59E0B" />
          <stop offset="1" stopColor="#FFD54F" />
        </linearGradient>
        <linearGradient id="wf-logo-petal2" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FBBF24" />
          <stop offset="1" stopColor="#FFE082" />
        </linearGradient>
        <radialGradient id="wf-logo-core" cx="0.38" cy="0.35" r="0.9">
          <stop offset="0" stopColor="#A9713B" />
          <stop offset="1" stopColor="#6D421F" />
        </radialGradient>
        <linearGradient id="wf-logo-leaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8FD27A" />
          <stop offset="1" stopColor="#4E9E3F" />
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="114" height="114" rx="32" fill="url(#wf-logo-bg)" />
      <rect x="3" y="3" width="114" height="114" rx="32" fill="none" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.9" />
      <path d="M60 92 C46 96 34 92 28 80 C40 76 54 80 60 92Z" fill="url(#wf-logo-leaf)" />
      <path d="M60 92 C74 96 86 92 92 80 C80 76 66 80 60 92Z" fill="url(#wf-logo-leaf)" opacity="0.85" />
      {PETALS_OUTER.map((a) => (
        <ellipse key={`o${a}`} cx="60" cy="33" rx="8.5" ry="21" fill="url(#wf-logo-petal)" transform={`rotate(${a} 60 60)`} />
      ))}
      {PETALS_INNER.map((a) => (
        <ellipse key={`i${a}`} cx="60" cy="37" rx="7" ry="16.5" fill="url(#wf-logo-petal2)" transform={`rotate(${a} 60 60)`} />
      ))}
      <circle cx="60" cy="58" r="17.5" fill="url(#wf-logo-core)" />
      <circle cx="60" cy="58" r="17.5" fill="none" stroke="#8A5A28" strokeWidth="1.6" opacity="0.5" />
      {SEEDS.map((s, i) => (
        <circle key={i} cx={s.cx.toFixed(1)} cy={s.cy.toFixed(1)} r="1.5" fill="#5D3A1A" opacity="0.55" />
      ))}
    </svg>
  )
}
