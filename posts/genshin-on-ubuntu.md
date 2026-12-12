---
title: "Ubuntu 上面玩原神"
slug: "genshin-on-ubuntu"
date: 2026-10-05
categories:
  - "随笔"
tags:
  - "ubuntu"
  - "原神"
  - "游戏"
excerpt: "文章分享了在 Ubuntu 上通过 Steam 玩游戏的体验：Steam 适配整体良好，CS2 运行流畅，性能甚至略高于 Windows；原神使用 Proton 11 时只能进入加载页面，开门后便闪退。作者转而采用 Proton-GE：从项目仓库下载最新 release，完整解压至 `~/.steam/steam/compatibilitytools.d`，重启 Steam 后在原神兼容性设置中选择 Proton-GE。实测十几个小时运行稳定，连千星奇域多窗口编辑器也能流畅使用。"
---

<p style="">之前为了开发转到 Ubuntu 之后，我寻思着还是得找一些玩游戏的方法。尽管我更倾向于将它当做开发机，毕竟 Ubuntu 用了之后真的感觉很难回到 Windows 了，不过必要的娱乐活动还是得有的。</p><p style="">一阵折腾之后，我倒是验证了 Linux 上面的 Steam 适配的相当不错，CS2 之类的游戏运行起来也是丝毫没有压力，甚至还比 Windows 上面的性能高出一点。不过原神就没这么幸运了，导入 Steam 之后，使用 Proton 11 运行之后只能进到加载页面，开门之后直接闪退。上网查询之后，我选择了 Proton-GE 方案。</p><p style="">这个项目的仓库在 https://github.com/gloriouseggroll/proton-ge-custom，一般来讲下载最新 release 就行，然后把整个解压到 ~/.steam/steam/compatibilitytools.d 文件夹里面（要带好父文件夹不然识别不了），重启一下，给原神在设置里面兼容性选择 Proton-GE 就能正常游玩。本人测试了十几个小时没有任何问题，甚至连千星奇域的多窗口编辑器都能丝滑运行，也是太强大了。</p>