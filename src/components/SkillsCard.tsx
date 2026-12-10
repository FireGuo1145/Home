import { useState } from 'react'

interface SkillItem {
  name: string
  bg: string
  iconUrl: string
}

const skills: SkillItem[] = [
  { name: 'TypeScript', bg: '#3178C6', iconUrl: 'https://cdn.simpleicons.org/typescript/white' },
  { name: 'JavaScript', bg: '#F7DF1E', iconUrl: 'https://cdn.simpleicons.org/javascript/18181b' },
  { name: 'Go', bg: '#00ADD8', iconUrl: 'https://cdn.simpleicons.org/go/white' },
  { name: 'Linux', bg: '#FCC624', iconUrl: 'https://cdn.simpleicons.org/linux/18181b' },
  { name: 'Arch Linux', bg: '#1793D1', iconUrl: 'https://cdn.simpleicons.org/archlinux/white' },
  { name: 'Node.js', bg: '#339933', iconUrl: 'https://cdn.simpleicons.org/nodedotjs/white' },
  { name: 'Git', bg: '#F05032', iconUrl: 'https://cdn.simpleicons.org/git/white' },
  { name: 'React', bg: '#20232A', iconUrl: 'https://cdn.simpleicons.org/react/61DAFB' },
  { name: 'Vite', bg: '#646CFF', iconUrl: 'https://cdn.simpleicons.org/vite/white' },
  { name: 'HTML5', bg: '#E34F26', iconUrl: 'https://cdn.simpleicons.org/html5/white' },
  { name: 'CSS', bg: '#264DE4', iconUrl: 'https://cdn.simpleicons.org/css/white' },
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
