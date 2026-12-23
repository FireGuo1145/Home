import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type Lang = 'zh' | 'en' | 'ja'

export const LANG_LABELS: Record<Lang, string> = {
  zh: '中',
  en: 'EN',
  ja: '日',
}

export const LANG_ORDER: Lang[] = ['zh', 'en', 'ja']

const translations = {
  zh: {
    siteName: 'FireGuoの小窝',
    siteDesc: '沧海桑田，人也是',
    navOverview: '概览',
    navProjects: '项目',
    navStatus: '状态',
    navLinks: '朋友',
    statusPill: '探索开源世界中',
    searchPlaceholder: '搜索博客与仓库...',
    themeToLight: '切换浅色模式',
    themeToDark: '切换深色模式',
    switchLang: '切换语言',

    // Home
    heroEyebrow: '开发者 · Linux 爱好者 · 开源技术爱好者',
    heroSubtitle:
      '热爱编程与开源技术，喜欢折腾 Linux、研究底层原理，也喜欢从零开始构建有趣的项目喵！',
    btnViewProjects: '查看项目',
    btnArticles: '文章',
    cardIdentityVal: 'MtF 小猫娘',
    cardIdentitySub: '保持热爱与好奇喵',
    cardMbtiSub: '逻辑学家 · 喜欢刨根问底',
    cardBuildVal: '工具与框架',
    cardBuildSub: '从零构建有趣应用',
    cardCommVal: '开源探索者',
    cardCommSub: '积极拥抱开源世界',
    cardMindVal: '持续学习',
    cardMindSub: '探索更多技术可能',
    hrtDay: '第 {days} 天',
    hrtCounting: '计时中...',
    hrtSince: '自 2026/09/18',
    skillsEyebrow: '技能',
    skillsTitle: '擅长的或会的',
    bioEyebrow: 'ABOUT ME · 碎碎念',
    personaEyebrow: 'PERSONA · 羽奈设定图（点击放大）',
    personaAlt: '羽奈设定图',

    // Projects
    projectsTitle: '项目',
    projectsDesc: '我的开源仓库、个人网站与博客文章。',
    tabRepos: '我的项目',
    tabSites: '我的网站',
    tabArticles: '文章列表',
    heatmapTitle: 'GitHub 贡献热力图',
    otherReposTitle: '其他 GitHub 仓库',
    allReposBtn: '全部仓库',
    loadingRepos: '正在拉取其他仓库列表...',
    noOtherRepos: '暂无其他公开仓库',
    siteBlogTitle: '博客',
    siteBlogDesc: '记录技术笔记、折腾经历与日常思考。',
    siteStatusTitle: '服务状态检测',
    siteStatusDesc: '实时监控各个个人站点与在线服务的运行状态。',
    siteFireTeaDesc: '自建 Git 代码托管与项目仓库。',
    siteAlgoTitle: '算法演示 · Algo Lab',
    siteAlgoDesc: '交互式算法可视化与演示实验室。',
    featuredTitle: '精选文章',
    allArticlesBtn: '全部文章',
    articlesListTitle: '文章列表',
    tagsBtn: '标签',
    allTagsBtn: '全部标签',
    categoriesBtn: '分类',
    prevPage: '上一页',
    nextPage: '下一页',
    pinned: '置顶',

    // Status
    statusTitle: '网站状态检测',
    updatedAt: '更新于 {time}',
    refresh: '刷新',
    refreshing: '刷新中...',
    originSite: '原站',
    loadingStatus: '正在获取监测数据...',
    statusErrorTitle: '暂时无法获取监测数据',
    statusAllUp: '所有服务运行正常',
    statusDownCount: '有 {n} 项服务异常',
    statusMaintCount: '有 {n} 项服务维护中',
    statusMaintActive: '计划维护进行中',
    statusTotalMonitors: '共监测 {n} 项服务',
    statusUp: '正常',
    statusDown: '离线',
    statusPending: '检测中',
    statusMaint: '维护中',
    statusUnknown: '未知',

    // Links
    linksTitle: '朋友',
    tabLinks: '友链',
    tabMoments: '朋友圈',
    tabGuestbook: '留言板',
    guestbookDesc: '欢迎在这里留下你的想法与足迹。',
    momentsDesc: '聚合朋友们的博客订阅，看看他们最近写了什么。',
    momentsLoading: '正在聚合朋友们的文章...',
    momentsEmpty: '暂时没有可以显示的文章',
    momentsRefresh: '刷新',
    momentsRefreshing: '刷新中...',
    momentsFailed: '{count} 个订阅读取失败',
    momentsUpdated: '更新于 {time}',
    linksDesc: '一些有趣的朋友与常逛的站点。',
    linkOnline: '站点可访问',
    linkOffline: '站点暂时无法访问',
    linkChecking: '正在检测可访问性...',
    siteInfoTitle: '本站信息',
    infoName: '站点名称',
    infoDesc: '站点描述',
    infoUrl: '站点地址',
    infoAvatar: '站点头像',
    applyTitle: '申请友链',
    applyDesc: '欢迎交换友链！请在 GitHub 仓库提交 Issue，附上你的站点名称、描述、地址与头像链接。',
    applyBtn: '提交 Issue 申请友链',
    applyCommentHint: '或者也可以直接在下面评论',

    // Post & Taxonomy
    postNotFound: '文章未找到',
    backArchives: '返回文章归档',
    prevPost: '上一篇',
    nextPost: '下一篇',
    commentsTitle: '评论',
    commentsIdle: '滚动到此处自动加载评论区...',
    commentsLoading: '正在加载评论区...',
    commentsError: '评论区加载失败，请稍后刷新重试。',
    allArchiveBtn: '全部归档',
    viewTags: '查看标签',
    viewCategories: '查看分类',
    all: '全部',
    totalPostsCount: '共 {n} 篇文章',
    totalTagsCount: '共 {n} 个标签，点击筛选对应文章。',
    totalCatsCount: '共 {n} 个分类，点击筛选对应文章。',

    // Search
    searchModalPlaceholder: '搜索博客文章、GitHub 项目、FireTea 仓库...',
    searchLoading: '正在加载数据...',
    searchError: '暂时无法获取搜索数据，请稍后再试。',
    searchEmpty: '没有找到与 “{q}” 相关的内容',
    searchGroupBlog: '博客',
    searchGroupGitHub: 'GitHub 项目',
    searchGroupFireTea: 'FireTea 仓库',
    searchNavHint: '导航',
    searchSelectHint: '选择',

    // Context Menu
    ctxCopySelected: '复制选中文本',
    ctxCut: '剪切',
    ctxCopy: '复制',
    ctxPaste: '粘贴',
    ctxSelectAll: '全选',
    ctxOpenNewTab: '新标签页打开',
    ctxCopyLink: '复制链接地址',
    ctxViewImage: '新标签页看原图',
    ctxCopyImage: '复制图片地址',
    ctxSaveImage: '保存图片',
    ctxSearch: '聚合搜索',
    ctxCopyPageUrl: '复制当前链接',
    ctxNativeTip: 'Shift + 右键打开原生菜单',
  },
  en: {
    siteName: "FireGuo's Space",
    siteDesc: 'Time changes everything, people too',
    navOverview: 'Overview',
    navProjects: 'Projects',
    navStatus: 'Status',
    navLinks: 'Friends',
    statusPill: 'Exploring Open Source',
    searchPlaceholder: 'Search posts & repos...',
    themeToLight: 'Switch to Light Mode',
    themeToDark: 'Switch to Dark Mode',
    switchLang: 'Switch Language',

    heroEyebrow: 'Developer · Linux Enthusiast · Open Source',
    heroSubtitle:
      'Loves coding & open source, tinkering with Linux, exploring low-level internals, and building fun projects from scratch!',
    btnViewProjects: 'Projects',
    btnArticles: 'Articles',
    cardIdentityVal: 'MtF Catgirl',
    cardIdentitySub: 'Stay curious & passionate',
    cardMbtiSub: 'Logician · Loves deep dives',
    cardBuildVal: 'Tools & Frameworks',
    cardBuildSub: 'Building fun apps from scratch',
    cardCommVal: 'Open Source',
    cardCommSub: 'Exploring the OSS world',
    cardMindVal: 'Always Learning',
    cardMindSub: 'Exploring new possibilities',
    hrtDay: 'Day {days}',
    hrtCounting: 'Counting...',
    hrtSince: 'Since 2026/09/18',
    skillsEyebrow: 'SKILLS',
    skillsTitle: 'What I Use',
    bioEyebrow: 'ABOUT ME · NOTES',
    personaEyebrow: 'PERSONA · Hana Character Sheet (Click to zoom)',
    personaAlt: 'Hana character sheet',

    projectsTitle: 'Projects',
    projectsDesc: 'My open-source repositories, websites, and blog articles.',
    tabRepos: 'Repositories',
    tabSites: 'Websites',
    tabArticles: 'Articles',
    heatmapTitle: 'GitHub Contributions',
    otherReposTitle: 'Other GitHub Repos',
    allReposBtn: 'All Repos',
    loadingRepos: 'Loading repositories...',
    noOtherRepos: 'No other public repositories',
    siteBlogTitle: 'Blog',
    siteBlogDesc: 'Technical notes, tinkering logs, and daily thoughts.',
    siteStatusTitle: 'Status Monitor',
    siteStatusDesc: 'Real-time uptime monitoring for personal services.',
    siteFireTeaDesc: 'Self-hosted Git code hosting & repositories.',
    siteAlgoTitle: 'Algo Lab',
    siteAlgoDesc: 'Interactive algorithm visualization laboratory.',
    featuredTitle: 'Featured Posts',
    allArticlesBtn: 'All Posts',
    articlesListTitle: 'Articles',
    tagsBtn: 'Tags',
    allTagsBtn: 'All Tags',
    categoriesBtn: 'Categories',
    prevPage: 'Prev',
    nextPage: 'Next',
    pinned: 'Pinned',

    statusTitle: 'Service Status',
    updatedAt: 'Updated at {time}',
    refresh: 'Refresh',
    refreshing: 'Refreshing...',
    originSite: 'Origin',
    loadingStatus: 'Fetching status data...',
    statusErrorTitle: 'Unable to fetch status data',
    statusAllUp: 'All systems operational',
    statusDownCount: '{n} service(s) down',
    statusMaintCount: '{n} service(s) under maintenance',
    statusMaintActive: 'Scheduled maintenance in progress',
    statusTotalMonitors: 'Monitoring {n} services',
    statusUp: 'Up',
    statusDown: 'Down',
    statusPending: 'Pending',
    statusMaint: 'Maintenance',
    statusUnknown: 'Unknown',

    linksTitle: 'Friends',
    tabLinks: 'Links',
    tabMoments: 'Moments',
    tabGuestbook: 'Guestbook',
    guestbookDesc: 'Leave a message or say hi.',
    momentsDesc: "Posts from my friends' blogs, aggregated in one place.",
    momentsLoading: 'Aggregating posts from friends...',
    momentsEmpty: 'No posts to show yet',
    momentsRefresh: 'Refresh',
    momentsRefreshing: 'Refreshing...',
    momentsFailed: '{count} feed(s) failed to load',
    momentsUpdated: 'Updated {time}',
    linksDesc: 'Awesome friends and sites I frequently visit.',
    linkOnline: 'Online',
    linkOffline: 'Unreachable',
    linkChecking: 'Checking...',
    siteInfoTitle: 'Site Info',
    infoName: 'Name',
    infoDesc: 'Description',
    infoUrl: 'URL',
    infoAvatar: 'Avatar',
    applyTitle: 'Exchange Links',
    applyDesc:
      'Want to exchange friend links? Open an Issue on GitHub with your site name, description, URL, and avatar.',
    applyBtn: 'Open GitHub Issue',
    applyCommentHint: 'Or leave a comment below.',

    postNotFound: 'Post Not Found',
    backArchives: 'Back to Archives',
    prevPost: 'Previous',
    nextPost: 'Next',
    commentsTitle: 'Comments',
    commentsIdle: 'Scroll here to load comments...',
    commentsLoading: 'Loading comments...',
    commentsError: 'Failed to load comments. Please refresh later.',
    allArchiveBtn: 'All Archives',
    viewTags: 'View Tags',
    viewCategories: 'View Categories',
    all: 'All',
    totalPostsCount: '{n} posts',
    totalTagsCount: '{n} tags in total. Click to filter.',
    totalCatsCount: '{n} categories in total. Click to filter.',

    searchModalPlaceholder: 'Search posts, GitHub repos, FireTea...',
    searchLoading: 'Loading...',
    searchError: 'Failed to load search data.',
    searchEmpty: 'No results for "{q}"',
    searchGroupBlog: 'Blog',
    searchGroupGitHub: 'GitHub Projects',
    searchGroupFireTea: 'FireTea Repos',
    searchNavHint: 'Navigate',
    searchSelectHint: 'Select',

    ctxCopySelected: 'Copy selection',
    ctxCut: 'Cut',
    ctxCopy: 'Copy',
    ctxPaste: 'Paste',
    ctxSelectAll: 'Select all',
    ctxOpenNewTab: 'Open in new tab',
    ctxCopyLink: 'Copy link address',
    ctxViewImage: 'Open image in new tab',
    ctxCopyImage: 'Copy image URL',
    ctxSaveImage: 'Save image',
    ctxSearch: 'Search',
    ctxCopyPageUrl: 'Copy page URL',
    ctxNativeTip: 'Shift + Right-click for native menu',
  },
  ja: {
    siteName: 'FireGuoの小屋',
    siteDesc: '滄海桑田、人もまた同じ',
    navOverview: '概要',
    navProjects: 'プロジェクト',
    navStatus: 'ステータス',
    navLinks: '友達',
    statusPill: 'オープンソース探索中',
    searchPlaceholder: '記事やリポジトリを検索...',
    themeToLight: 'ライトモードに切替',
    themeToDark: 'ダークモードに切替',
    switchLang: '言語を切替',

    heroEyebrow: '開発者 · Linux 愛好家 · オープンソース',
    heroSubtitle:
      'プログラミングとオープンソースが大好きで、Linux をいじったり、低レイヤーの仕組みを調べたり、ゼロから面白いプロジェクトを作るのが好きですにゃ！',
    btnViewProjects: 'プロジェクトを見る',
    btnArticles: '記事',
    cardIdentityVal: 'MtF 猫娘',
    cardIdentitySub: '好奇心と情熱を大切に',
    cardMbtiSub: '論理学者 · 深く調べるのが好き',
    cardBuildVal: 'ツール・フレームワーク',
    cardBuildSub: 'ゼロから面白いアプリを開発',
    cardCommVal: 'OSS 探索者',
    cardCommSub: 'オープンソースの世界へ',
    cardMindVal: '継続学習',
    cardMindSub: '新しい可能性を探索中',
    hrtDay: '{days} 日目',
    hrtCounting: '計測中...',
    hrtSince: '2026/09/18 より',
    skillsEyebrow: 'スキル',
    skillsTitle: '得意・使える技術',
    bioEyebrow: 'ABOUT ME · ひとりごと',
    personaEyebrow: 'PERSONA · Hana 設定画（クリックで拡大）',
    personaAlt: 'Hana 設定画',

    projectsTitle: 'プロジェクト',
    projectsDesc: 'オープンソースリポジトリ、個人サイト、ブログ記事。',
    tabRepos: 'プロジェクト',
    tabSites: 'ウェブサイト',
    tabArticles: '記事一覧',
    heatmapTitle: 'GitHub コントリビューション',
    otherReposTitle: 'その他の GitHub リポジトリ',
    allReposBtn: 'すべて見る',
    loadingRepos: 'リポジトリを読み込み中...',
    noOtherRepos: '他の公開リポジトリはありません',
    siteBlogTitle: 'ブログ',
    siteBlogDesc: '技術メモ、試行錯誤の記録、日々の思考。',
    siteStatusTitle: 'サービス稼働監視',
    siteStatusDesc: '個人サイトやサービスの稼働状況をリアルタイム監視。',
    siteFireTeaDesc: 'セルフホスト Git コードホスティング。',
    siteAlgoTitle: 'アルゴリズム可視化 · Algo Lab',
    siteAlgoDesc: 'インタラクティブなアルゴリズム可視化ラボ。',
    featuredTitle: 'おすすめ記事',
    allArticlesBtn: 'すべての記事',
    articlesListTitle: '記事一覧',
    tagsBtn: 'タグ',
    allTagsBtn: 'すべてのタグ',
    categoriesBtn: 'カテゴリー',
    prevPage: '前へ',
    nextPage: '次へ',
    pinned: '固定',

    statusTitle: 'サイト稼働状況',
    updatedAt: '{time} 更新',
    refresh: '更新',
    refreshing: '更新中...',
    originSite: '元サイト',
    loadingStatus: 'ステータスを取得中...',
    statusErrorTitle: 'ステータスを取得できませんでした',
    statusAllUp: 'すべてのサービスは正常稼働中',
    statusDownCount: '{n} 件のサービスに異常があります',
    statusMaintCount: '{n} 件のサービスがメンテナンス中',
    statusMaintActive: 'メンテナンス実施中',
    statusTotalMonitors: '全 {n} 件のサービスを監視中',
    statusUp: '正常',
    statusDown: 'オフライン',
    statusPending: '確認中',
    statusMaint: 'メンテ中',
    statusUnknown: '不明',

    linksTitle: '友達',
    tabLinks: 'リンク',
    tabMoments: 'モーメンツ',
    tabGuestbook: 'ゲストブック',
    guestbookDesc: '気軽にメッセージを残してください。',
    momentsDesc: '友達のブログ記事をまとめて表示しています。',
    momentsLoading: '友達の記事を読み込み中...',
    momentsEmpty: '表示できる記事がありません',
    momentsRefresh: '更新',
    momentsRefreshing: '更新中...',
    momentsFailed: '{count} 件のフィードを読み込めませんでした',
    momentsUpdated: '{time} に更新',
    linksDesc: '素敵な友達とよく訪れるサイト集。',
    linkOnline: 'アクセス可能',
    linkOffline: 'アクセス不可',
    linkChecking: '確認中...',
    siteInfoTitle: 'このサイトの情報',
    infoName: 'サイト名',
    infoDesc: '説明',
    infoUrl: 'URL',
    infoAvatar: 'アバター',
    applyTitle: '相互リンク申請',
    applyDesc:
      '相互リンク大歓迎！GitHub リポジトリで Issue を作成し、サイト名・説明・URL・アバターを添えてください。',
    applyBtn: 'GitHub Issue で申請',
    applyCommentHint: 'または下にコメントしてください。',

    postNotFound: '記事が見つかりません',
    backArchives: '記事一覧へ戻る',
    prevPost: '前の記事',
    nextPost: '次の記事',
    commentsTitle: 'コメント',
    commentsIdle: 'ここまでスクロールするとコメントを読み込みます...',
    commentsLoading: 'コメントを読み込み中...',
    commentsError: 'コメントの読み込みに失敗しました。',
    allArchiveBtn: 'すべての記事',
    viewTags: 'タグを見る',
    viewCategories: 'カテゴリーを見る',
    all: 'すべて',
    totalPostsCount: '全 {n} 件の記事',
    totalTagsCount: '全 {n} 件のタグ。クリックして絞り込み。',
    totalCatsCount: '全 {n} 件のカテゴリー。クリックして絞り込み。',

    searchModalPlaceholder: '記事、GitHub、FireTea を検索...',
    searchLoading: '読み込み中...',
    searchError: '検索データの取得に失敗しました。',
    searchEmpty: '「{q}」に一致する結果はありません',
    searchGroupBlog: 'ブログ',
    searchGroupGitHub: 'GitHub プロジェクト',
    searchGroupFireTea: 'FireTea リポジトリ',
    searchNavHint: '移動',
    searchSelectHint: '選択',

    ctxCopySelected: '選択テキストをコピー',
    ctxCut: '切り取り',
    ctxCopy: 'コピー',
    ctxPaste: '貼り付け',
    ctxSelectAll: 'すべて選択',
    ctxOpenNewTab: '新しいタブで開く',
    ctxCopyLink: 'リンクをコピー',
    ctxViewImage: '画像を新しいタブで開く',
    ctxCopyImage: '画像URLをコピー',
    ctxSaveImage: '画像を保存',
    ctxSearch: '統合検索',
    ctxCopyPageUrl: '現在のURLをコピー',
    ctxNativeTip: 'Shift + 右クリックで標準メニュー',
  },
} as const

export type TranslationKey = keyof typeof translations.zh

interface I18nContextValue {
  lang: Lang
  setLang: (lang: Lang) => void
  cycleLang: () => void
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'zh',
  setLang: () => {},
  cycleLang: () => {},
  t: (key) => translations.zh[key],
})

function detectInitialLang(): Lang {
  if (typeof window === 'undefined') return 'zh'
  const saved = localStorage.getItem('lang')
  if (saved === 'zh' || saved === 'en' || saved === 'ja') return saved
  const nav = navigator.language.toLowerCase()
  if (nav.startsWith('ja')) return 'ja'
  if (nav.startsWith('en')) return 'en'
  return 'zh'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('zh')

  useEffect(() => {
    setLangState(detectInitialLang())
  }, [])

  useEffect(() => {
    const htmlLang = lang === 'zh' ? 'zh-CN' : lang
    document.documentElement.lang = htmlLang
  }, [lang])

  const setLang = (next: Lang) => {
    setLangState(next)
    try {
      localStorage.setItem('lang', next)
    } catch {
      // ignore
    }
  }

  const cycleLang = () => {
    const idx = LANG_ORDER.indexOf(lang)
    setLang(LANG_ORDER[(idx + 1) % LANG_ORDER.length])
  }

  const t = (key: TranslationKey, vars?: Record<string, string | number>): string => {
    let text: string = translations[lang][key] ?? translations.zh[key]
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        text = text.replaceAll(`{${k}}`, String(v))
      }
    }
    return text
  }

  return (
    <I18nContext.Provider value={{ lang, setLang, cycleLang, t }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  return useContext(I18nContext)
}
