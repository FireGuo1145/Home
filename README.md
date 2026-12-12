# FireGuoの小窝

React、TypeScript 与 Vite 构建的纯静态个人网站，适用于 Cloudflare Pages。

## Cloudflare Pages 配置

- Framework preset：Vite
- Build command：`corepack yarn build`
- Build output directory：`dist`
- 不需要配置 Pages Functions、Workers、KV、数据库或运行时 secrets。

`public/_redirects` 保存 8 条从旧路径跳转到博客站的 308 规则。没有配置 Functions 或 Worker；未知页面路由由 Pages 的静态 SPA fallback 处理。

## 浏览器端数据请求

博客文章、GitHub/FireTea 仓库、Uptime Kuma 状态、GitHub 贡献图和友情链接可访问性均由访客浏览器在页面运行时请求对应上游，不在构建阶段抓取，也不由本站服务器代为代理。浏览器本地缓存可减少重复请求。

浏览器跨域请求受上游 CORS 策略约束：如果上游没有允许 `https://fireguo.com`（或当前预览域名）跨域读取，浏览器会拦截响应；需要在对应上游开启 CORS 才能读取 API 数据。GitHub API 的匿名请求也受 GitHub 的速率限制。

纯静态方案没有本站 API 端点，因此无法对这些发往第三方域名的浏览器请求实施原先计划的每 IP 30/60 次每分钟限制。Cloudflare 侧可按需对本站静态资源配置 WAF 规则，但这不会限制浏览器直接访问的第三方 API。

本地运行：

```sh
corepack yarn install
corepack yarn dev
corepack yarn build
corepack yarn preview
```

Cloudflare Pages 只托管 `dist/` 中的静态文件。
