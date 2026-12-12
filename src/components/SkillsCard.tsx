import { useState } from 'react'

interface SkillItem {
  name: string
  bg: string
  iconUrl: string
}

const skills: SkillItem[] = [
  { name: 'TypeScript', bg: '#3178C6', iconUrl: '/skills/typescript.svg' },
  { name: 'JavaScript', bg: '#F7DF1E', iconUrl: '/skills/javascript.svg' },
  { name: 'Go', bg: '#00ADD8', iconUrl: '/skills/go.svg' },
  { name: 'Linux', bg: '#FCC624', iconUrl: '/skills/linux.svg' },
  { name: 'Arch Linux', bg: '#1793D1', iconUrl: '/skills/archlinux.svg' },
  { name: 'Node.js', bg: '#339933', iconUrl: '/skills/nodedotjs.svg' },
  { name: 'Git', bg: '#F05032', iconUrl: '/skills/git.svg' },
  { name: 'React', bg: '#20232A', iconUrl: new URL('../assets/react.svg', import.meta.url).href },
  { name: 'Vite', bg: '#646CFF', iconUrl: '/skills/vite.svg' },
  { name: 'HTML5', bg: '#E34F26', iconUrl: '/skills/html5.svg' },
  { name: 'CSS', bg: '#264DE4', iconUrl: '/skills/css.svg' },
]

const row1 = skills.slice(0, 6)
const row2 = skills.slice(5)

export function SkillsCard() {
  const [expanded, setExpanded] = useState(false)

  return (
    <section
      className={`card card-interactive skills-card reveal stagger-3${expanded ? ' is-expanded' : ''}`}
      onClick={() => setExpanded((v) => !v)}
    >
      <div className="skills-head">
        <p className="eyebrow" style={{ marginBottom: 4 }}>
          技能
        </p>
        <h2 className="skills-title">擅长的或会的</h2>
      </div>

      <div className="skills-stage">
        {/* 默认状态：双行大图标滚动 */}
        <div className="skills-marquee-layer" aria-hidden={expanded}>
          <div className="skills-track">
            {[...row1, ...row1].map((item, idx) => (
              <div
                key={`r1-${item.name}-${idx}`}
                className="skill-tile"
                style={{ backgroundColor: item.bg }}
                title={item.name}
              >
                <img src={item.iconUrl} alt={item.name} loading="lazy" />
              </div>
            ))}
          </div>

          <div className="skills-track skills-track-reverse">
            {[...row2, ...row2].map((item, idx) => (
              <div
                key={`r2-${item.name}-${idx}`}
                className="skill-tile"
                style={{ backgroundColor: item.bg }}
                title={item.name}
              >
                <img src={item.iconUrl} alt={item.name} loading="lazy" />
              </div>
            ))}
          </div>
        </div>

        {/* 悬停 / 点击展开状态：胶囊标签列表 */}
        <div className="skills-pills-layer">
          {skills.map((item) => (
            <div key={item.name} className="skill-pill">
              <span className="skill-pill-icon" style={{ backgroundColor: item.bg }}>
                <img src={item.iconUrl} alt="" loading="lazy" />
              </span>
              <span>{item.name}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
