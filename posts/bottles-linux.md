---
title: "在 Linux 上使用 Bottles 运行日常软件"
date: 2026-10-20
categories:
  - "开发"
tags:
  - "linux"
excerpt: "文章介绍在 Linux 上通过 Bottles 运行 Windows 日常软件的方法。Bottles 建议使用 Flatpak 从 Flathub 安装，可创建“应用程序”类型容器；作者测试后认为 proton-GE 对日常软件兼容性较好。下载安装包后可像 Windows 一样安装软件，网易云音乐和哔哩哔哩客户端的音乐、视频播放基本正常。调优时可提高兼容性、启用 LatencyFlex，并在 Wine 设置中开启窗口管理相关选项，按系统缩放比例调整 DPI。部分软件仍有兼容问题，如 WPS 仅 Excel 可用。"
cover: "/upload/image-ASUD.png"
---

众所周知，Linux 里面可以使用 Wine 来运行 Windows 的软件，虽然有的时候兼容性堪忧，但是在各个补丁的加持下也还是总能运行大部分的日常软件和一部分的游戏喵。

不过，常规的 Wine 操作繁琐，且有的时候管理不同的 Wine 补丁版本并不方便，所以我选用了 Bottles 来满足我对 B 站客户端与网易云音乐客户端的需求。

## 安装 Bottles

Bottles 的稳定官方安装方法目前只有 Flatpak 安装。首先得需要在系统中安装 Flatpak 包管理器以及 Flathub 源。然后运行以下命令安装 Bottles：

```
flatpak install flathub com.usebottles.bottles
```

安装好之后，应用启动器应该会出现 Bottles 的图标，点击它即可启动。

![image-ASUD.png](/upload/image-ASUD.png)

一开始它会下载一些必需组件，如果没有科学上网，下载的速度可能会很慢。进入主页面后，由于我需要的是运行一些日常软件，所以点击左上角的加号，点击 Create a Bottle，弹出 Bottle 创建向导。

![](/upload/image-iENw.png)

名称的话，由于是日常使用，所以我命名为“办公”。下面的类型选择应用程序。运行器的话，可以在右上角菜单里面的首选项中进行下载，经过我的测试，Soda 适合大多场景但是有很多日常软件兼容性较差；Caffe 没试过，不过看样子也是给游戏准备的；Vanilglia 的话，看他的介绍就知道它的兼容性和原版 Wine 相差无几；ProtonSoda 的话很明显也是高度契合游戏运行环境的。在我一番测试之下，proton-GE 对日常软件的兼容性是最好的。

选择好后，点击创建，即可创建容器。

## 安装软件

安装软件这一步和 Windows 没有太大区别。从官网上下载安装包，然后双击安装即可。

以下是软件执行结果：

![](/upload/image-XCbN.png)

我主要测试了网易云和哔哩哔哩，目前来看视频和音乐播放几乎没有任何问题。

## 容器调优

![](/upload/image-oEyz.png)

首先是这三项。先将兼容性拉满避免暴毙，然后打开 LatencyFlex，由于不存在游戏需求所以不用怕被反作弊检查喵。

然后进入 Wine 设置，打开这两项（如果没打开），用于让窗口管理器正确识别并修饰窗口，然后调节 dpi 到计算机设置的正确 dpi（比如，默认 96，设置 200% 缩放，则设置为192）。

![](/upload/image-JCuu.png)

## 后

经过我测试，很多日常软件均能使用，但是似乎 WPS 只能使用 Excel，其他的打开会崩溃，只能后续再看看有没有办法解决了喵。
