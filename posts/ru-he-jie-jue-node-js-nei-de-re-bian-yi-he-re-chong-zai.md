---
title: "如何解决 Node.js 内的热编译和热重载"
slug: "ru-he-jie-jue-node.js-nei-de-re-bian-yi-he-re-chong-zai"
date: 2026-09-15
categories:
  - "开发"
  - "后端"
tags:
  - "yumeri"
excerpt: "文章介绍了 Yumeri 框架中的热编译与热重载机制：热编译是按需完成代码到可加载结果的编译，热重载则针对变更影响范围重新编译加载。依托插件无副作用的加载与卸载，Yumeri 只监听文件变化并重载相关插件，避免整体框架重复加载。Hirari Loader 通过配置注册插件，接管路径解析和文件编译，支持多语言加载；npm 包可用 dev 字段指定开发入口。针对 Node.js 路径缓存导致 import 无法获取最新代码的问题，Hirari Loader 会在最终文件地址附加时间戳。"
---

<p style="">在程序语境下，热编译指的是按需编译，即在需要加载它的时候按需对其进行编译。从 ts 到 js 也好，从语言到机器码也罢，热编译本质上就是加载的一个不可或缺的部分。热重载指的是在代码发生变化的情况下，对其影响的范围进行重新编译加载。</p><p style="">在我编写 Yumeri 框架的时候，像这种插件化框架，最忌讳的就是在每次改写插件代码的时候对整个框架进行不必要的重载。在已经实现<a href="/archives/ru-he-shi-xian-zhen-zheng-ke-ni-xing-de-cha-jian-xi-tong" target="_blank" rel="">插件无副作用的加载与卸载</a>之后，我们便可以在框架层面附加对文件的监听热重载。</p><p style="">作为一个以 Typescript 为主要语言的框架，Yumeri 需要一个可以实时翻译的 ts 编译器。当然，由于个人确实特别喜欢插件化的架构，所以为了解决多种语言的加载问题，我设计了 Hirari Loader。</p><h2 style="" id="%E5%8A%A0%E8%BD%BD%E5%99%A8-hirari-loader">加载器 Hirari Loader</h2><p style="">Hirari Loader 本质上是一个插件化的加载器，他可以通过 --experimental-loader 和 --import 以及 --require 三种方式注册，通过读取项目根下面的 hirari.json 获取各个插件的配置，然后导入各个包，最后准备接收加载请求。hirari.json 示例文本如下：</p><pre><code class="language-json">{
  "loader": {
    "format": "esm",
    "plugins": [
      "./scripts/hirari-yumeri-dev.cjs",
      "@hirarijs/loader-tsx",
      "@hirarijs/loader-ts"
    ],
    "pluginOptions": {
      "@hirarijs/loader-ts": {
        "ignoreNodeModules": true,
        "continue": true
      },
      "@hirarijs/loader-tsx": {}
    },
    "autoInstall": true,
    "debug": false
  }
}
</code></pre><blockquote><p style="">由于 Hirari Loader 早期架构设计问题，某些配置存在屎山嫌疑</p></blockquote><p style="">开启 autoInstall 之后，加载器会自动安装未安装的加载器插件。但是由于他不太清楚使用的是什么包管理器，所以建议还是自行安装。</p><p style="">上述配置表明，Hirari Loader 可以通过包和 js 文件地址加载插件，由于插件可以接管包含路径解析到文件编译的全部路径，所以这个加载器有很大的灵活性。当然，Yumeri 这个插件化框架本身就依赖 Hirari Loader 这个插件化加载器，所以 Hirari Loader 的开发过程中很显然是<u>不能自己加载自己的</u>。</p><h2 style="" id="%E7%83%AD%E7%BC%96%E8%AF%91%E5%8A%A0%E8%BD%BD%E8%A7%A3%E6%9E%90">热编译加载解析</h2><p style="">对于一个 npm 包来讲，它的标准字段里面只有 main 这个主入口点，并没有针对开发来使用的 ts 入口点。所以我定义了 dev 字段，用于标记开发模式下的热加载入口点，示例：</p><pre><code class="language-json">{
  "name": "@velocelab/adapter-claude",
  "version": "0.1.0",
  "type": "module",
  "main": "dist/index.js",
  "dev": "src/index.ts",
  "types": "dist/index.d.ts",
  "scripts": {
    "build": "../../node_modules/.bin/tsc -p tsconfig.json"
  },
  "dependencies": {
    "@velocelab/adapters": "workspace:*"
  },
  "peerDependencies": {
    "yumeri": "^3.0.0"
  }
}
</code></pre><blockquote><p style="">Tips: dev 指向的源代码可以是任何种类的语言，甚至可以是 Coffee Script，只要保证安装了正确的加载器插件并最终输出有效的 js 即可</p></blockquote><p style="">对于 Yumeri 框架本身，他负责的是 HMR 最核心的监听文件变化然后卸载插件与其他依附插件然后重新加载被卸载的插件。为保证边界明晰，Yumeri 框架本身并不清楚任何与 Hirari Loader 有关的加载器业务逻辑，只会简单的读取 dev 字段并加载，因此你可以放心地将他改为 tsx 等加载器。</p><p style=""><strong>值得注意且容易被忽略的是</strong>，即便真正 import 的是 ts 而非 js 代码，Node.js 还是会通过路径缓存对应文件的内容导致插件无法重载最新版本。对于 require 来讲，可以手动通过清理 require.cache 对应的键值对清理缓存，而对于 import，只能在加载器或者插件加载层面对最终文件地址附加时间戳。Yumeri 选择将它交给 Hirari Loader。</p>