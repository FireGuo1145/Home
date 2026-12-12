---
title: "全民大强兼：给我的一加 6T 装上 iOS 16"
date: 2026-11-01
categories:
  - "生活"
  - "随笔"
tags:
  - "linux"
  - "ios"
  - "刷机"
excerpt: "作者尝试给安卓机刷入 HakiOS。该项目基于 QEMU 做 XNU 硬件模拟，通过 UEFI 引导并转译指令，设备适配需特殊处理。借助 GPT 6.1 Sol 调试近 24 小时后可进入桌面，但通用驱动使 GPU 负载转由 CPU 承担，触摸屏和实体按键未驱动；一加 6T 因设备树和三方 UEFI 较完善而较顺利。实践中需绕过 USB 指令直接启动，APFS 镜像可用 bkerler 的 EDL 工具刷写，直接压缩 userdata 尾部有数据损失风险。它暂不适合日用，Apple ID、App Store 及环境检测严格的应用受限；有设备树和 dtbo 也不易适配。"
---

最近 B 站上犹如雨后春笋般出现了大批给安卓机刷上 iOS 的视频，让我蠢蠢欲动了。在我一番搜寻之下，我找到了这个名叫 HakiOS 的项目。

这个项目由多个仓库组成：

[https://github.com/oosexgang/hakios-xnu-kernel](https://github.com/oosexgang/hakios-xnu-kernel)存放的是 HakiOS 的主要核心实现

[https://github.com/oosexgang/hakios-uefi](https://github.com/oosexgang/hakios-uefi)存放的是 HakiOS 的 UEFI 固件代码实现

HakiOS 项目本身的话，在我的理解里，它应该是基于 Qemu 的 XNU 硬件模拟，然后通过给手机刷写 UEFI 引导程序启动并转译指令到手机相关的设备上。虽然它提供了大致的安装方式，但是对设备的适配需要进行特殊处理。我使用 GPT 6.1 Sol 跑了将近 24 小时，目前可以进入桌面：

![](/upload/image-nycH.png)

当然，目前驱动全部使用的是通用驱动，所以导致 GPU 不转 CPU 转。以及触摸屏和手机实体按键也是没有被驱动的。[https://github.com/MineJPGcraft/fajita-hakios](https://github.com/MineJPGcraft/fajita-hakios)

这是项目开源仓库。由于一加 6T 的设备树和三方 UEFI 适配较为完善，所以目前还算顺利。

参考了同 SoC 的小米 8 适配，仓库：[https://github.com/youzjuzi/dipper-xnu](https://github.com/youzjuzi/dipper-xnu)

## 踩坑点

### 1. USB 传输问题

dipper-xnu 的构建当中，由 XnuLoader 在运行的时候开启 fastboot 接口然后接收电脑的 USB 指令进行启动，而不知为何，USB 并不能被正确连接，导致一直轮询，进而刷屏日志：`failed to submit data transfer: device error `我想了一下，既然最终目的并不是在电脑辅助状态下启动，那何必接收指令呢，所以设置为跳过 USB 指令获取，直接进行系统启动。

### 2. APFS 系统镜像刷写问题

在构建好 APFS 系统镜像之后，我进入 9008 状态进行 GPT 分区表的编辑操作，项目要求是对 userdata 分区末尾划分出 20 GB 左右空间进行刷写，但是在实际使用时，我先采用的是 `edl-ng `这个 EDL 命令行工具，他在刷写时无论如何都会报 NAK 错误，在一番查询之后，我了解到 bkerler 的 Qualcomm EDL 工具为我这种机型单独实现了认证，后面也是成功修改分区表和刷写。

需要注意的是，虽然看起来他只是覆盖了 userdata 后段的空间，似乎像是可以实现双系统，但实际上 userdata 并不一定是线性存储的，也就是说直接压缩尾部空间有概率直接损失数据。

## 误区

### 1. 可以将它作为日用

理论上来说，在驱动适配完成之后，它将有相当大的可玩性，但是很显然，就连绕锁的手机都不能正常登录 Apple ID 和使用 App Store，更何况安卓手机强刷 iOS 呢。不过使用爱思助手能解决一些问题，但是遇到环境检测严格的应用那也是无法成功的。

### 2. 只要有设备树和 dtbo 便可很好适配

虽然设备树和 dtbo 是适配的关键因素，但是在实际适配过程中通常需要知道核心底层的硬件通信逻辑，因此适配也并不是一个轻松的工作。

值得注意的是，可以去 UniXnu 项目寻找社区适配的 UniXnu 内核然后直接采用。
