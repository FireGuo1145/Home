---
title: "使用 Oracle 免费 x86 服务器实现独享公网 IP"
slug: "oracle-x86-ip"
date: 2026-11-28
categories:
  - "后端"
tags:
  - "oracle"
  - "架构"
  - "linux"
  - "nas"
  - "fnos"
excerpt: "文章介绍用 Oracle Always Free 的 ARM 服务器作跳板，让校园网 NAS 独享公网 IP；因 1/8 核 1GB 的 x86 实例性能有限。作者用 Go 开发 ipredirector，类似 noFRP：入网请求转发到客户端，由虚拟网卡分发并记录 IP，并提供飞牛 NAS 安装包。服务端监听 48392，因线路差采用 UDP 与 AES-256-GCM；连接通过 Token 校验，成功后下发公网 IP。除 22、48392 端口外，流量分流至内网客户端，由虚拟网卡处理，使内核认为请求来自该网卡。"
---

<p style="">Oracle 的 Always Free 套餐里面包含两台 1/8 核 1GB 的 x86 服务器以及随意分配的最高 4 核 24GB arm 服务器。</p><p style="">这台 arm 服务器可以用来搭建网站等，而 x86 服务器只有 1/8 个核心，很明显不能跑什么大的任务，甚至就算是一个简单的服务状态检测都可能会导致 CPU 过载。想到在校园网中的 NAS，我灵机一动，决定将它作为一个跳板实现让我的 NAS 独享这个 IP。</p><p style="">我使用了 Go 来编写服务端和客户端。这个架构和 noFRP 类似，是将所有的入网请求发送至客户端处，并且在客户端处创建一个虚拟网卡来分发请求和记录 IP 地址。项目地址如下：</p><hyperlink-card target="_blank" href="https://github.com/FireGuo1145/ipredirector" theme="regular" style="margin-top: 0.75em; margin-bottom: 0px;"><a href="https://github.com/FireGuo1145/ipredirector" target="_blank">https://github.com/FireGuo1145/ipredirector</a></hyperlink-card><p style="">同时，为了方便飞牛 NAS 的安装，我也做了飞牛 NAS 版本的应用安装包，安装的时候输入服务器服务地址和端口以及校验 Token 即可连接。</p><p style="">接下来我来讲解一下这个程序核心的网络架构。</p><p style="">首先，服务端会监听端口 48392，由于甲骨文服务器的线路非常差，没有对国内进行优化，所以我是用的是 UDP 协议进行传输。然后，该隧道采用 AES-256-GCM 加密。</p><p style="">前面提到，该隧道会使用一个 Token 保证连接安全性。在连接阶段，客户端会生成一个 32 位随机盐值，然后加上 SHA256(token || salt) 发送给服务端，服务端校验通过后返回 32 字节服务端随机盐值、四字节的 SessionID 标记、公网 IP 和 MTU，然后标志着连接完成。</p><p style="">Oracle 服务器会将所有的流量，除了 22 端口和 48392 端口之外，全部分流到内部的内网客户端。通过这种报文的方式，发送到客户端，然后由虚拟网卡处理，实现让内核认为请求来自该网卡。</p>