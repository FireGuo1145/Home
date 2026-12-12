---
title: "在 Ubuntu 上使用滚动更新"
slug: "rolling-in-ubuntu"
date: 2026-10-04
categories:
  - "随笔"
tags:
  - "ubuntu"
  - "linux"
excerpt: "文章介绍了 Ubuntu 的包发布与分支机制：新包先进入 devel，再逐步下发至稳定发行版。以 26.04 的 sources 配置为例，套件代号对应一个包集合；若想切换到滚动更新，可将 sources.list.d/ubuntu.sources 中的稳定代号改为 devel。作者实测一次更新了 2041 个包，系统重启正常，但仍建议更新前执行 apt update && apt full-upgrade，以降低依赖问题风险。切换后 apt update 报发行版不匹配属于正常现象，因为 devel 返回的是当前开发版代号，而非 devel 本身。"
---

<p style="">众所周知，Ubuntu 会根据当前大版本来标定 apt 仓库。个人觉得既然都用 Linux 了那不折腾是不行的，所以去研究了一下包管理机制。</p><p style="">实际上来说，Ubuntu 的话它会先是在 devel 分支进行最新的包发布，然后再下发到稳定发行版分支。截止发文时间 2026 年 10 月 5 日，Ubuntu 已经有了 26.10 Beta 版本和 26.04 稳定版本，代号分别是 stocking 和 resolute。一般来讲，更新发行版版本用的是 do-release-update，但是这玩意似乎不适合用于更新到滚动分支。</p><p style="">我找了一下，Ubuntu 软件源地址在 /etc/apt/sources.list.d/ubuntu.sources，比如 26.04 内容是这样的：</p><pre><code>Types: deb
URIs: http://archive.ubuntu.com/ubuntu/
Suites: resolute resolute-updates resolute-security
Components: main restricted universe multiverse
Signed-By: /usr/share/keyrings/ubuntu-archive-keyring.gpg

Types: deb
URIs: http://archive.ubuntu.com/ubuntu/
Suites: resolute-backports
Components: main restricted universe multiverse
Signed-By: /usr/share/keyrings/ubuntu-archive-keyring.gpg</code></pre><p style="">里面的 resolute 就是包集合，个人理解是一种分支，检查更新的时候就合并一下。</p><p style="">简单的，把换成滚动更新的话，就把 resolute 改成 devel 就行。</p><blockquote><p style="">一般来讲 Ubuntu 没 Arch 那么脆，刚换分支的时候我一下子更了 2041 个包，重启照旧，所以不需要多担心。况且现在 LLM 这么强，出事了启动得了命令行直接换 TTY 拿 codex 救，启动不了 livecd 救就完事了。</p></blockquote><p style="">apt 的依赖关系处理的话，我还是很看好的。不过最好还是保留 Arch 那样的习惯，安装新包前 <code>sudo apt update &amp;&amp; sudo apt full-upgrade</code>一下吧，炸的少也不是不会炸。。。</p><p style="">当然，换源之后每次 update 似乎都会报发行版不匹配的问题，这倒很正常，因为 devel 虽然分支叫这个但它返回的发行版却会是最新开发的前沿发行版代号而非 devel 本身。</p>