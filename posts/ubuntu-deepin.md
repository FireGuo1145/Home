---
title: "让 Ubuntu 硬吃 Deepin 软件"
slug: "ubuntu-deepin"
date: 2026-10-25
categories:
  - "随笔"
tags:
  - "ubuntu"
  - "linux"
excerpt: "文章介绍将 Deepin 25 应用商店软件安装到 Ubuntu 的方法。Deepin 应用商店通过 APT 管理，源位于 `/etc/apt/sources.list.d/appstore.list`，可将其添加到 Ubuntu，并把源优先级设为 100，避免覆盖系统软件包。安装应用时需从商店详情获取包名。若遇到 `deepin-elf-verify` 依赖缺失，可在 Deepin 中通过 `dpkg-repack` 将已安装的 `deepin-app-store-runtime` 重新打包，再安装到 Ubuntu；该运行时本质上是用于设置依赖门槛的元包。完成后即可安装包括第三方 B 站客户端在内的应用。"
cover: "/upload/image-qQLc.png"
---

<p style="">出于好奇，我在 KVM 里面安装了 Deepin 25，惊奇的发现 Deepin 的应用商店包含包括搜狗输入法在内的连官方网站都没有上线的 Linux 版本软件。统信科技到底给了多少钱，能让他们独享这些 Linux 软件？我显然是不服气的喵！所以，我便研究出了让 Ubuntu 吃 Deepin 应用商店软件的方法。</p><h2 id="%E8%8E%B7%E5%8F%96%E6%BA%90" style="">获取源</h2><p style="">非常明显，也是很容易猜到，Deepin App Store 也是使用的 apt 进行包管理。那么，他就必定有一个应用源。在我的寻找下，我发现这个应用商店源在<code>/etc/apt/sources.list.d/appstore.list </code>这个文件夹下。</p><figure data-content-type="image" style="align-items: start; display: flex; flex-direction: column;"><img src="/upload/image-PPKi.png" width="1012px"></figure><p style="">那么，我们需要将这个源装到我们的 Ubuntu 下。我总结了一串命令：</p><pre><code>sudo tee /etc/apt/sources.list.d/deepin-appstore.list &gt;/dev/null &lt;&lt;'EOF'
deb [trusted=yes] https://com-store-packages.uniontech.com/appstore-V25 crimson appstore
EOF
sudo tee /etc/apt/preferences.d/deepin-appstore &gt;/dev/null &lt;&lt;'EOF'
Package: *
Pin: origin "com-store-packages.uniontech.com"
Pin-Priority: 100
EOF
sudo apt update</code></pre><p style="">首先这里先将源放入我们的源列表；然后，我们将它的优先级设置为 100，这是因为这种较低的优先级能让它不会产生可能的覆盖原本源的包的情况。虽然我们都知道这是应用商店的源，但是万一它会包含其他包呢。</p><h2 id="%E5%AE%89%E8%A3%85%E6%89%80%E9%9C%80%E8%BD%AF%E4%BB%B6" style="">安装所需软件</h2><p style="">打开 Deepin 的应用商店，选中需要的软件，在详情页里有一个“包名”，这便是我们要获取的应用包名称。虽然取名很奇怪，但是倒是杜绝了和其他源包重合的可能。</p><p style="">然后，我试着安装了应用商店中的三方 B 站客户端，它的包名是<code>io.github.msojocs.bilibili</code> ，于是我便使用 apt install 进行安装，结果产生如下错误：</p><pre><code>fireguo@fireguo-XINGYAO-Series:~$ sudo apt install io.github.msojocs.bilibili
正在解析依赖... 有错误！                       
有一些软件包无法被安装。如果您用的是 unstable 发行版，这也许是
因为系统无法达到您要求的状态造成的。该版本中可能会有一些您需要的软件
包尚未被创建或是它们已被从新到(Incoming)目录移出。
下列信息可能会对解决问题有所帮助：

无法满足的依赖关系：
 io.github.msojocs.bilibili : 依赖: deepin-elf-verify (&gt;= 1.1.10-1) 但无法安装它
错误： Unable to satisfy dependencies. Reached two conflicting assignments:
   1. io.github.msojocs.bilibili:amd64=1.19.0-1 is selected for install
   2. io.github.msojocs.bilibili:amd64 依赖 deepin-elf-verify (&gt;= 1.1.10-1)
      but none of the choices are installable:
      [no choices]</code></pre><p style="">从 deepin-elf-verify 包名不难看出，这可能是 deepin 对 elf 文件类型的一种验证包？</p><p style="">我试着在 Deepin 中使用 apt-cache policy 进行检查这个包的来源，看样子可能是来源于另外的 Deepin 基础源。如果是的话，可以使用 apt download 将这个 deb 包下载下来装在 Ubuntu 下。</p><p style="">看似简单，实则有问题。我试了一下，通过这个命令，发现无法获取这个包。我使用 apt install 来尝试，发现这个包是由一个叫作 deepin-app-store-runtime 的包提供的。同时这个包没有被任何源提供。</p><p style="">那么，此时就需要使用邪道将它安装到这里。</p><p style="">我使用的方法是 dpkg-repack，这个工具可以将已经安装好的 deb 重新打包为 deb 文件。命令如下：</p><pre><code>sudo dpkg-repack deepin-app-store-runtime</code></pre><p style="">然后，当前目录下会输出一个 deepin-app-store-runtime.deb，这便是打包好的 deepin-app-store-runtime。我看了眼他似乎只有2.4kb，内部结构如下：</p><figure data-content-type="image" style="align-items: start; display: flex; flex-direction: column;"><img src="/upload/image-SHYG.png" width="1853px"></figure><p style="">很明显这是一个没有任何实际作用的元包，唯一的作用可能就是设立门槛，将非 Deepin 系统的用户拒之门外。太可恶了喵！</p><p style="">将它安装到 Ubuntu 中之后，便可以正常安装里面的软件了：</p><pre><code>fireguo@fireguo-XINGYAO-Series:~$ sudo apt install io.github.msojocs.bilibili
[sudo: 验证] 密码： 
将要安装：                                     
  io.github.msojocs.bilibili

摘要：
  升级：0，安装：1，卸载：0，不升级：8
  下载大小：140 MB
  所需的空间：494 MB / 125 GB 可用

获取:1 https://com-store-packages.uniontech.com/appstore-V25 crimson/appstore amd64 io.github.msojocs.bilibili amd64 1.19.0-1 [140 MB]
已下载 140 MB，耗时 27秒 (5,269 kB/s)                                                                                                             
正在选中未选择的软件包 io.github.msojocs.bilibili。
(正在读取数据库 ... 系统当前共安装有 426304 个文件和目录。)</code></pre><figure data-content-type="image" style="display: flex; flex-direction: column;"><img src="/upload/image-qQLc.png"></figure><p style=""><em>P.S. 原生版本就是比 Wine 版本好用</em></p>