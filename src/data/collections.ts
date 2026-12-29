import { getPostBySlug, type BlogPost } from './posts.ts'

export type CollectionStatus = 'updating' | 'completed'

export interface CollectionSectionConfig {
  title: string
  slugs: string[]
}

export interface CollectionConfig {
  slug: string
  title: string
  description: string
  status: CollectionStatus
  sections: CollectionSectionConfig[]
}

export interface ResolvedCollectionItem {
  /** 1-based global chapter index across the whole collection */
  index: number
  /** Zero-padded display number, e.g. "01" */
  number: string
  sectionIndex: number
  sectionTitle: string
  post: BlogPost
}

export interface ResolvedCollectionSection {
  index: number
  title: string
  items: ResolvedCollectionItem[]
}

export interface ResolvedCollection {
  slug: string
  title: string
  description: string
  status: CollectionStatus
  sections: ResolvedCollectionSection[]
  items: ResolvedCollectionItem[]
  total: number
  updatedAt: string
}

export interface PostCollectionContext {
  collection: ResolvedCollection
  currentItem: ResolvedCollectionItem
  /** 1-based position */
  currentPosition: number
  total: number
  prevItem: ResolvedCollectionItem | null
  nextItem: ResolvedCollectionItem | null
}

/**
 * 文章集合集中配置：
 * - 新增集合或调整章节顺序只需修改此数组，无需改动各篇 Markdown 文件。
 * - sections 支持按分卷分组；如果不需要分组，只放一个 section 即可。
 */
const COLLECTION_CONFIGS: CollectionConfig[] = [
  {
    slug: 'linux-tinkering',
    title: 'Linux 折腾实录',
    description:
      '从发行版架构、沙箱包格式到日常软件迁移、EasyConnect 踩坑与 Linux 打游戏，记录一路折腾桌面 Linux 的实战经验。',
    status: 'updating',
    sections: [
      {
        title: '系统与架构',
        slugs: [
          'linux-jiagou',
          'linux-package',
          'arch-linux-first-exp',
          'rolling-in-ubuntu',
        ],
      },
      {
        title: '软件兼容与移植',
        slugs: [
          'bottles-linux',
          'ubuntu-deepin',
          'jiang-b-zhan-ke-hu-duan-yi-zhi-dao-linux-xi-tong',
          'linux-easyconnect',
          'easyconnect-on-arch',
        ],
      },
      {
        title: '游戏与娱乐',
        slugs: ['genshin-on-ubuntu', 'linux-vrc'],
      },
    ],
  },
  {
    slug: 'architecture-notes',
    title: '架构与插件系统',
    description:
      '关于模块化框架、真正可逆的插件系统、Node.js 热重载以及 OIDC 应用间接口设计的工程思考。',
    status: 'updating',
    sections: [
      {
        title: '模块化与插件机制',
        slugs: [
          'framework-to-launcher',
          'ru-he-shi-xian-zhen-zheng-ke-ni-xing-de-cha-jian-xi-tong',
          'ru-he-jie-jue-node-js-nei-de-re-bian-yi-he-re-chong-zai',
        ],
      },
      {
        title: '接口与工程实践',
        slugs: [
          'dui-oidcying-yong-jian-xin-xi-fang-wen-de-jie-kou-she-ji',
          'language-format',
        ],
      },
    ],
  },
  {
    slug: 'maimai-notes',
    title: '舞萌 DX 杂谈与折腾',
    description: '音游玩家的碎碎念，加上一点点舞萌协议研究与开源手台服务器项目记录。',
    status: 'updating',
    sections: [
      {
        title: '玩家杂谈',
        slugs: ['za-tan-wo-wei-shi-me-zhong-ai-wu-meng', 'maimai-sterotype'],
      },
      {
        title: '协议研究与开源',
        slugs: [
          'maimai-research',
          'kai-yuan-xiang-mu-gua-yong-yu-maimai-dxhe-chunithmde-shou-tai-fu-wu-qi-cheng-xu',
        ],
      },
    ],
  },
  {
    slug: 'algorithm-notes',
    title: '算法笔记与模板',
    description: '基础算法模板整理、可视化演示项目 AlgoLab 以及竞赛实战感想。',
    status: 'updating',
    sections: [
      {
        title: '模板与实践',
        slugs: ['template-code-1', 'template-code-lca', 'algolab', 'csp44'],
      },
    ],
  },
]

function resolveCollections(): ResolvedCollection[] {
  return COLLECTION_CONFIGS.map((cfg) => {
    let globalIndex = 0
    const allItems: ResolvedCollectionItem[] = []
    const sections: ResolvedCollectionSection[] = []

    cfg.sections.forEach((sec, secIdx) => {
      const items: ResolvedCollectionItem[] = []
      for (const slug of sec.slugs) {
        const post = getPostBySlug(slug)
        if (!post) continue
        globalIndex += 1
        const item: ResolvedCollectionItem = {
          index: globalIndex,
          number: String(globalIndex).padStart(2, '0'),
          sectionIndex: secIdx,
          sectionTitle: sec.title,
          post,
        }
        items.push(item)
        allItems.push(item)
      }
      if (items.length > 0) {
        sections.push({
          index: secIdx,
          title: sec.title,
          items,
        })
      }
    })

    const latestDate = allItems
      .map((item) => item.post.date || '')
      .filter(Boolean)
      .sort((a, b) => b.localeCompare(a))[0] ?? ''

    return {
      slug: cfg.slug,
      title: cfg.title,
      description: cfg.description,
      status: cfg.status,
      sections,
      items: allItems,
      total: allItems.length,
      updatedAt: latestDate,
    }
  }).filter((c) => c.total > 0)
}

export const allCollections: ResolvedCollection[] = resolveCollections()

const collectionBySlug = new Map<string, ResolvedCollection>(
  allCollections.map((c) => [c.slug, c]),
)

const postContextMap = new Map<string, PostCollectionContext>()
for (const collection of allCollections) {
  collection.items.forEach((item, idx) => {
    if (!postContextMap.has(item.post.slug)) {
      postContextMap.set(item.post.slug, {
        collection,
        currentItem: item,
        currentPosition: item.index,
        total: collection.total,
        prevItem: idx > 0 ? collection.items[idx - 1] : null,
        nextItem: idx < collection.items.length - 1 ? collection.items[idx + 1] : null,
      })
    }
  })
}

export function getCollectionBySlug(slug: string): ResolvedCollection | undefined {
  return collectionBySlug.get(slug)
}

export function getCollectionContextForPost(postSlug: string): PostCollectionContext | undefined {
  return postContextMap.get(postSlug)
}
