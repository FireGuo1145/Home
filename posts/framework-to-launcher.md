---
title: "极致模块化：让框架本身变成启动器"
slug: "framework-to-launcher"
date: 2026-09-22
categories:
  - "开发"
tags:
  - "yumeri"
excerpt: "Yumeri 借鉴 Cordis，以包形式加载插件、通过 yumeri.json 传递配置，卸载时清理副作用。为满足 Veloce Lab 的 Golang+React 一体化需求，作者实现前端动态组件加载：dashboard 提供 React 框架、vite 运行时和 Context，插件用 addEntry 区分生产/开发入口，导出函数接收上下文后注册组件或插入 slot，开发环境支持热重载。框架新增 -c/--config 与 --auto-install，可凭配置文件独立启动并自动安装缺失插件。但配置无法精确锁定版本，npx 全局安装可能污染环境、难以并存多版本；作者建议建立专用插件仓库并在配置中标定版本。"
---

<p style="">前几期说过，我使用插件模块化思想创作了 Yumeri 框架。他通过附着于项目之中，读取项目当中的 yumeri.json 来加载插件和传递插件配置。我这个框架借鉴了 Cordis 的思想，也就是插件以包的形式提供、以及插件与上下文整体类似于一个纯函数形式，在卸载的时候删除所有副作用。</p><p style="">前两个月，我在主导 Veloce Lab 的开发。这是一个 Golang + React 的个人 AI 助理。但是后续为了更好的功能扩展性，我使用了 Yumeri 框架进行重构。</p><h2 style="" id="%E4%B8%80%E3%80%81%E5%89%8D%E7%AB%AF%E7%9A%84%E5%8A%A8%E6%80%81%E6%8F%92%E5%85%A5">一、前端的动态插入</h2><p style="">Yumeri 框架本身非常精髓地解决了插件的加载与卸载。不过，自从 Yumeri 框架诞生以来，它的 console 就一直使用的是 html 暴力拼接的方式来实现控制台的插件自定义。甚至每一个页面还是控制台提供一个 iframe 插入插件的监听 url。对于已经使用 React 做好前端的 Veloce Lab 来说，纯 html 重构不亚于把我炖了。所以我就在思考如何将 React 进行动态渲染。</p><p style="">早在几个月之前，我就在为 Yumeri 实现渲染器之类的功能。当时我使用的是 Vue。但我陷入了一个思维瓶颈，我固执的想让渲染器提供一个空的 html 框架，使用 vite 拿到插件的 Vue 代码，将它塞到 html 骨架里面然后进行水合。这是一种非常笨拙且粗暴的组合方式，因为它既没法享受 Vue 优秀的 Router 路由（因为每一个页面都是自己进行单独渲染的），也拥有极其庞大的体积。所以在那之后，渲染器的设计就停滞了，我一度想着我就应该做一个最纯粹的后端框架。</p><p style="">但是 Veloce Lab 需要的就是前后端一体化的框架。为了让 Yumeri 符合要求，我设计了一种动态组件加载的逻辑。</p><p style="">在 Veloce Lab 里面，dashboard 插件提供最基础的 React 框架以及 vite 运行时。接着，他提供一个被打包好的 Context 类，这和 Yumeri 的 Context 有些许区别，但核心逻辑也是上下文操作注入。不过他不提供副作用的卸载。插件通过在后端获取 Dashboard 的组件，调用其中的 addEntry 方法，为生产环境和开发环境分别制定入口点（一般来讲，生产环境需要指定编译后的 js ，开发环境需要指定编译前的 tsx，因为生产环境由浏览器自己加载，不过开发环境使用 js 也无可厚非，只不过没法享受方便的热重载），该入口点本质和 Yumeri 插件相似，导出一个函数，接收上下文，然后通过这个上下文注册前端组件或者插入组件到某个 slot 当中。在 Dashboard 插件本身里面，开发环境运行一个非自己监听的 vite ，通过它可以方便进行热重载。</p><p style="">如此，以上就是长达半个月的重构得到的经验。</p><h2 style="" id="%E4%BA%8C%E3%80%81%E8%AE%A9%E6%A1%86%E6%9E%B6%E7%9C%9F%E6%AD%A3%E5%8F%98%E6%88%90%E2%80%9C%E5%90%AF%E5%8A%A8%E5%99%A8%E2%80%9D">二、让框架真正变成“启动器”</h2><p style="">上文所述，Yumeri 本质还是依附于项目之中的一个框架，就和 Gin 一样。不过，既然已经实现了插件化的架构，那么本质上就可以让它作为独立的组件，从已安装的插件里面直接抽出来使用。</p><p style="">如此，我定义了 -c、--config 参数。该参数可以通过相对路径和绝对路径指定一个 Yumeri 配置文件，然后进行加载。看似只是一个普普通通的配置文件指定命令，但其实它是让框架变成独立组件的一大步。在现在这样的情况下，框架已经允许使用以下种类的命令来执行：</p><pre><code class="language-bash">npx yumeri@latest -c yumeri.json
// 或：在任一已经安装了 Yumeri 框架的、以 Yarn 作为包管理器的项目中：
yarn yumeri -c yumeri.json
// 或：在已经全局安装 Yumeri 的环境中：
yumeri -c yumeri.json</code></pre><p style="">由此，Yumeri 就基本进化为了独立的个体。</p><p style="">不过，在用户获取到一个配置文件之后，如果想要相对快速地启动一个项目，需要将包的安装纳入自动化环节。目前我采用的方式是，如果配置文件里面存在还没有安装的包，那么就会提示用户进行安装。如果使用<code>--auto-install</code> 参数，那么允许框架在力所能及范围内自动安装。他会使用用户启动 Yumeri 的时候使用的包管理器。特别的，如果是全局安装并运行，它会默认使用 npm，且 npx 方式直接启动的话会使用 npm 安装插件至全局。</p><blockquote><p style="">tips: Yumeri 配置文件和 package.json 与锁文件并不相同，它无法准确标定插件的版本，所以实际使用过程中还是更建议将它与 package.json 一同分发</p></blockquote><p style="">此时我们就能得到最终成果：</p><pre><code class="language-bash">D:\dev\testveloce&gt;yarn yumeri start --config yumeri.json --auto-install
[Manager] Spawning worker: node D:\dev\testveloce\node_modules\yumeri\bin.js --worker --config yumeri.json --auto-install
2026/09/22 16:02:38 [I] core Welcome to use Yumeri ver.3.0.7
2026/09/22 16:02:38 [I] loader Config loaded.
2026/09/22 16:02:38 [I] loader Automatically installing missing plugin packages: @velocelab/cache, @velocelab/sqlite, @velocelab/dashboard, @velocelab/home-redirect, @velocelab/settings, @velocelab/guide, @velocelab/community, @velocelab/update-checker, @velocelab/knowledge, @velocelab/memory, @velocelab/scheduler, @velocelab/user, @velocelab/model-catalog, @velocelab/adapters, @velocelab/adapter-claude, @velocelab/adapter-dashscope, @velocelab/adapter-deepseek, @velocelab/adapter-gemini, @velocelab/adapter-kling
...
2026/09/22 16:02:38 [I] loader Installing missing plugin packages "@velocelab/cache", "@velocelab/sqlite", "@velocelab/dashboard", "@velocelab/home-redirect", "@velocelab/settings", "@velocelab/guide", "@velocelab/community", "@velocelab/update-checker", "@velocelab/knowledge", "@velocelab/memory", "@velocelab/scheduler", "@velocelab/user", "@velocelab/model-catalog", "@velocelab/adapters", "@velocelab/adapter-claude", "@velocelab/adapter-dashscope", "@velocelab/adapter-deepseek", "@velocelab/adapter-gemini"
...
2026/09/22 16:02:39 [I] core There is new version for Yumeri: 3.0.7 -&gt; 3.1.4
2026/09/22 16:03:14 [I] loader Missing plugin packages were installed. A worker restart is required before loading plugins.
Missing plugin packages were installed. Restarting the worker to load them.
[Manager] Restarting.
[Manager] Spawning worker: node D:\dev\testveloce\node_modules\yumeri\bin.js --worker --config yumeri.json --auto-install
2026/09/22 16:03:16 [I] core Welcome to use Yumeri ver.3.0.7
2026/09/22 16:03:16 [I] loader Config loaded.
2026/09/22 16:03:16 [I] core apply plugin @velocelab/cache
2026/09/22 16:03:16 [I] core apply plugin @velocelab/sqlite
2026/09/22 16:03:16 [I] core apply plugin @velocelab/dashboard
2026/09/22 16:03:16 [I] core apply plugin @velocelab/home-redirect
2026/09/22 16:03:16 [I] core apply plugin @velocelab/settings
2026/09/22 16:03:16 [I] core apply plugin @velocelab/guide
2026/09/22 16:03:16 [I] core apply plugin @velocelab/community
2026/09/22 16:03:16 [I] core apply plugin @velocelab/update-checker
...
...
2026/09/22 16:03:16 [I] core apply plugin @velocelab/inner-tools
2026/09/22 16:03:16 [I] core apply plugin @velocelab/chat-fork
2026/09/22 16:03:16 [I] core apply plugin @velocelab/chat-subagent
2026/09/22 16:03:16 [I] core apply plugin @velocelab/memory
2026/09/22 16:03:16 [I] core apply plugin @velocelab/scheduler
2026/09/22 16:03:16 [I] core apply plugin @velocelab/channel
2026/09/22 16:03:16 [I] server Server listening on 0.0.0.0:3000
</code></pre><p style="">此时，我们得到了比拉取整个项目然后进行启动更加简易的启动方式——只需要获取一个启动配置文件，框架将自动获取需要的插件！</p><h2 style="" id="%E4%B8%89%E3%80%81%E5%BC%8A%E7%AB%AF%E4%B8%8E%E5%8F%8D%E6%80%9D">三、弊端与反思</h2><p style="">这种方式虽然简便，但是因为没有准确的版本标定，并且在 npx 模式下启动时安装的插件会污染全局以至于无法得到两个需要不同版本插件的环境，因此这也是一种不太可靠的解决方案。更好的解决方法是，在用户目录下专门开辟用于 Yumeri 自己的插件仓库，在解析的时候从里面获取，并且想办法在 Yumeri 配置文件中标定准确版本。即便似乎有点覆盖 package.json 自己的作用了，但是通过单个配置来启动框架依旧是个可以探索的方向。</p>