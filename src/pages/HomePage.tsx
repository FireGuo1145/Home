import { Link } from 'react-router'
import { ArrowUpRightIcon, GithubIcon, MailIcon, XIcon } from '../components/Icons.tsx'
import { GitHubHeatmap } from '../components/GitHubHeatmap.tsx'
import { SkillsCard } from '../components/SkillsCard.tsx'

const infoCards = [
  { icon: '🍥', label: 'IDENTITY', value: 'MtF 小猫娘', sub: '保持热爱与好奇喵' },
  { icon: '🧠', label: 'MBTI', value: 'INTP', sub: '逻辑学家 · 喜欢刨根问底' },
  { icon: '🔧', label: 'BUILDING', value: '工具与框架', sub: '从零构建有趣应用' },
  { icon: '🚀', label: 'COMMUNITY', value: '开源探索者', sub: '积极拥抱开源世界' },
  { icon: '🌱', label: 'MINDSET', value: '持续学习', sub: '探索更多技术可能' },
]

export function HomePage() {
  return (
    <>
      <section className="card card-interactive reveal stagger-1">
        <p className="eyebrow">开发者 · Linux 爱好者 · 开源技术爱好者</p>
        <h1 className="hero-title">Hi there, I&apos;m FireGuo 👋</h1>
        <p className="hero-subtitle">
          一只 MtF 小猫娘，热爱编程与开源技术，喜欢折腾 Linux、研究底层原理，也喜欢从零开始构建有趣的项目喵！
        </p>

        <div className="btn-row">
          <Link to="/projects" className="btn btn-primary">
            <span>查看项目</span>
            <ArrowUpRightIcon />
          </Link>
          <a
            href="https://github.com/FireGuo1145"
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary"
          >
            <GithubIcon />
            <span>GitHub</span>
          </a>
          <a href="mailto:fireguo@flweb.cn" className="btn btn-secondary">
            <MailIcon />
            <span>fireguo@flweb.cn</span>
          </a>
          <a
            href="https://x.com/FireGuo114514"
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary"
          >
            <XIcon />
            <span>X</span>
          </a>
        </div>
      </section>

      {/* 个人信息小卡片 */}
      <section className="mini-card-grid">
        {infoCards.map((item, idx) => (
          <div
            key={item.label}
            className={`mini-card reveal stagger-${Math.min(idx + 1, 4)}`}
          >
            <span className="mini-card-icon">{item.icon}</span>
            <span className="mini-card-label">{item.label}</span>
            <span className="mini-card-value">{item.value}</span>
            <span className="mini-card-sub">{item.sub}</span>
          </div>
        ))}
      </section>

      {/* 技术栈：默认双行滚动图标，悬停/点击展开胶囊列表 */}
      <SkillsCard />

      <section className="card card-interactive reveal stagger-4">
        <p className="eyebrow">CONTRIBUTION GRAPH</p>
        <h2 className="card-title">GitHub 贡献热力图</h2>
        <GitHubHeatmap username="FireGuo1145" />
      </section>

      <section className="card card-interactive reveal stagger-4">
        <p className="eyebrow">GITHUB STATISTICS</p>
        <h2 className="card-title">GitHub 数据概览</h2>
        <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center' }}>
          <img
            src="https://github-readme-stats-one-bice.vercel.app/api?username=FireGuo1145"
            alt="FireGuo1145 GitHub Statistics"
            loading="lazy"
            style={{ maxWidth: '100%', height: 'auto', borderRadius: 12 }}
          />
        </div>
      </section>
    </>
  )
}
