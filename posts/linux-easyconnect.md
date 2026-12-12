---
title: "Linux 高版本无法打开 EasyConnect 的解决方案"
slug: "linux-easyconnect"
date: 2026-10-06
categories:
  - "随笔"
tags:
  - "吐槽"
  - "ubuntu"
  - "linux"
excerpt: "作者在 Ubuntu 滚动版 26.10 上为连接重邮校园网安装 EasyConnect 的 Linux deb 版，启动无反应，终端提示缺少 libdbus-glib-1.so.2；安装 libdbus-glib-1-2 后又出现段错误。参考知乎文章方案，需下载指定版本 1.40.14-1 的 libpango-1.0-0、libpangocairo-1.0-0、libpangoft2-1.0-0 三个包，解压后将 usr/lib/x86_64-linux-gnu/ 下的库文件放入 EasyConnect 可执行文件同目录，最终成功运行。作者据此吐槽该 Electron 应用未打包完整依赖，跨平台优势未体现。"
cover: "/upload/image-uVGj.png"
---

<p style="">我是用的是 Ubuntu 的滚动版本（当前是 26.10，可在我之前的文章中看到），因为国庆在家里面所以需要连接一下校园网做一些作业之类的。之前我一直使用的是手机连接，不过既然有足够的时间在电脑面前，那么我觉得还是电脑做事比较舒服喵。</p><p style="">众所周知，重邮 VPN 使用的是 EasyConnect，某个神秘闭源商业软件。这个软件集合了 VPN 本身的功能以及一个网页门户，说白了就一个起始页。目前没有仔细研究过他的连接协议，虽说连接地址是一个 https 协议的地址，但是用 https 当 VPN 用损耗属实是太大，我更愿意相信它是一个发现地址，而实际上连接的是正常的 VPN 地址。</p><p style="">EasyConnect 的下载页面提供了相当多的平台支持。我一开始还挺感慨它甚至对 Linux 做了适配，我就肥肠高兴地下载了最新最热的 deb 版本。</p><figure style="align-items: start; display: flex; flex-direction: column" data-content-type="image"><img src="/upload/image.png" width="692px"></figure><p style="">Electron 应用能压缩到 60 mb 左右，属实是佩服。</p><p style="">结果，安装好之后运行，什么反应也没有。我放进终端看，大跌眼镜：</p><pre><code>fireguo@fireguo-XINGYAO-Series:~$ /usr/share/sangfor/EasyConnect/EasyConnect --enable-transparent-visuals --disable-gpu
/usr/share/sangfor/EasyConnect/EasyConnect: error while loading shared libraries: libdbus-glib-1.so.2: cannot open shared object file: No such file or directory</code></pre><p style="">不过在这之前我就见过没有打包完整库的依赖 fuse 专有库的 appimage 软件了，对这些有着一定的免疫。经过简单的查询，我了解到这个库属于<code>libdbus-glib-1-2</code>包，我便安装它之后继续启动：</p><pre><code>fireguo@fireguo-XINGYAO-Series:~$ /usr/share/sangfor/EasyConnect/EasyConnect --enable-transparent-visuals --disable-gpu
段错误                  （核心已转储） /usr/share/sangfor/EasyConnect/EasyConnect --enable-transparent-visuals --disable-gpu</code></pre><p style="">到这里我想给程序员一巴掌......我是真没想到做一个 Electron 程序能给做出段错误的。显然我不可能花一晚上的时间对核心转储进行检查或 gdb 调试，我便上网查询了答案，找到一篇知乎文章：https://zhuanlan.zhihu.com/p/4890670655</p><p style="">实际上，他是可以看到段错误的实际缺 module 报错的，我可能用了过高的版本导致无法看到。简单来说，就是下载这三个包：</p><pre><code>wget http://kr.archive.ubuntu.com/ubuntu/pool/main/p/pango1.0/libpango-1.0-0_1.40.14-1_amd64.deb
wget http://kr.archive.ubuntu.com/ubuntu/pool/main/p/pango1.0/libpangocairo-1.0-0_1.40.14-1_amd64.deb
wget http://kr.archive.ubuntu.com/ubuntu/pool/main/p/pango1.0/libpangoft2-1.0-0_1.40.14-1_amd64.deb</code></pre><blockquote><p style="">这里版本是不能改的</p></blockquote><p style="">然后分别将它们解压出来，将每个包里面的 usr/lib/x86_64-linux-gnu/ 里面所有的库全部放进 EasyConnect 可执行文件的同目录下，再次运行！</p><figure style="align-items: start; display: flex; flex-direction: column" data-content-type="image"><img src="/upload/image-uVGj.png" width="1756px"></figure><p style="">也是大功告成了！</p><h2 style="" id="%E5%90%90%E6%A7%BD">吐槽</h2><p style="">我们总说要去其糟粕取其精华，Electron 确实因高占用受人唾弃，但他确实统一了技术栈，并且跨平台效果非常好。结果这玩意用上 EasyConnect 还能缺库你敢相信？属实是一个优点没得到。</p>