---
title: "用 WiVRn 在 Linux 玩 VRChat"
slug: "linux-vrc"
date: 2026-10-08
categories:
  - "随笔"
tags:
  - "vrvhat"
  - "ubuntu"
  - "linux"
excerpt: "作者切换到 Linux 后，SteamVR 串流难以达到 Windows 下 Virtual Desktop 的效果，转而发现 Linux 上的 VR 串流工具 WiVRn。文中称其串流效果远超 Steam 流式应用，并支持有线串流。安装可通过 flatpak 进行，在 Quest 应用商店安装客户端后，插线或连接同一网络，服务器开启配对开关并在客户端输入配对码。直接启动 VRChat 仍会走 SteamVR，需在游戏自定义参数中加入指定环境变量以走 WiVRn 的 OpenVR 通道；建议从 WiVRn 客户端启动，避免 Steam 页面启动可能不走 VR 或强制 SteamVR。"
---

<p style="">切换到 Linux 之后，我放在寝室床边的 Quest3 已经蠢蠢欲动了。前面几天一直没解决 Steam VR串流的问题，简单来说就是无论如何都无法达到之前 Windows 里面使用 Virtual Desktop 的效果。这使得我这几天都在使用 Quest3 内部的安卓版 VRChat 进行游玩。显然这是很难受的喵。</p><p style="">今天上网发现有人针对 Linux 研究了更好的、甚至性能能碾杀 Windows 的 VRChat 玩法：WiVRn。</p><figure style="align-items: start; display: flex; flex-direction: column" data-content-type="image"><img src="/upload/image-sXCe.png" width="1811px"></figure><p style="">WiVRn 据说是 Linux 上最好的 VR 串流工具，串流效果远超 Steam 流式应用（虽然那玩意基本都知道很不行啦喵）,可以有线进行串流。</p><p style="">最简单的安装方法：在任何一种 Linux 上面，使用 flatpak：</p><pre><code>flatpak install flathub io.github.wivrn.wivrn</code></pre><p style="">本来我是比较讨厌 flatpak 的，首先就是沙箱机制，导致访问文件需要手动授权，其次性能也有可能降低（我没仔细研究过，过两天我研究一下他的机制）。不过 WiVRn 也就只能在 flatpak 安装了，凑合吧。</p><p style="">然后，在 Quest 的应用商店里面安装 WiVRn 的客户端。将它们插上，或者连接同一个网络，就能进行设备连接。服务器上面记得开启配对开关，并在客户端上面输入配对码。</p><p style="">需要注意的是，这时候如果直接启动 VRChat，走的还是 SteamVR。如果要走 WiVRn 的 OpenVR 通道的话，要在游戏的自定义参数里面输入：</p><figure style="align-items: start; display: flex; flex-direction: column" data-content-type="image"><img src="/upload/image-VIey.png"></figure><pre><code>PRESSURE_VESSEL_IMPORT_OPENXR_1_RUNTIMES=1 PRESSURE_VESSEL_FILESYSTEMS_RW=/var/lib/flatpak/app/io.github.wivrn.wivrn %command%</code></pre><p style="">（一般来讲，只要你是通过 flatpak 安装的，这个路径应该都是如此）</p><p style="">接着在 WiVRn 的客户端里面点击启动主机的 VRChat，一般就能正常游玩了。</p><blockquote><p style="">需要注意的是，我比较建议就在客户端上面点击启动，而不是在 Steam 页面上面启动，因为它会提供在 PC 模式上面启动和在 SteamVR 模式上启动。按我的理解是，PC 模式即使设置了参数他也可能故意不走 VR；而 SteamVR 模式有可能就强制导向了 SteamVR。当然我并没有测试，所以只是猜想喵。</p></blockquote><p style=""></p>