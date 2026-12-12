---
title: "各种 Linux 包格式的沙箱架构整理"
slug: "linux-package"
date: 2026-10-09
categories:
  - "开发"
tags:
  - "linux"
  - "架构"
excerpt: "文章梳理 Snap、Flatpak、AppImage 等跨发行版 Linux 应用包的架构差异。Snap 通过 SquashFS 虚拟挂载与沙箱隔离提升安全性，但运行较慢，且在 Ubuntu Server 预装被作者视为多此一举。Flatpak 同样采用 SquashFS 和虚拟挂载，性能略好，不与发行版捆绑并支持第三方仓库，包含应用包、引用和仓库三种格式，安装目录中 deploy、metadata、files、export 各有用途。AppImage 不依赖沙箱，将应用及依赖打包为单文件，运行时解压到临时目录，可用 --appimage-extract 解包。作者认为几种格式各有优劣，更偏好 Flatpak 配合必要时的 AppImage。"
---

<p style="">之前接触了包括但不限于 snap、appimage、flatpak 等等各种形式的 Linux 应用包。和常规的 deb、rpm 等不同，它们通常有着跨各个发行版安装的功能，而它们之间的架构又有所不同。我根据多日使用 Linux 的经验来整理一下各种包格式的架构。</p><h2 style="" id="snap">Snap</h2><p style="">作为 Ubuntu 预装的沙盒包管理器，Snap 是最经典也是最让人唾弃的包管理器。虽然都是使用虚拟文件系统挂载和沙箱环境隔离，但是 Snap 天生就比其他的应用包要慢很多。</p><p style="">Snap 应用包的格式大概是这样的：</p><pre><code>myapp.snap
├── meta/
│   ├── snap.yaml
│   └── gui/
│       └── icon.png
├── bin/
│   └── myapp
├── lib/
│   └── libexample.so
└── share/
    ├── applications/
    │   └── myapp.desktop
    └── icons/
        └── myapp.png
// 树列表由 AI 整理</code></pre><p style="">其中，meta 文件夹里面存放的是这个应用包的元数据，其他的就是应用的虚拟映射数据。Snap 使用 SquashFS 虚拟文件系统，在启动应用之前为其挂载文件系统并运行应用，在通常情况下 Snap 容器中的应用只能访问它自己的应用目录以及给好的数据目录，这种设计为安全性提供了帮助。</p><p style="">但是，他最大的问题是，即便是在 Ubuntu Server 里面，他也是预载的包管理器。众所周知，服务器环境里面应该需要可以掌握整个服务器的程序，即便是使用沙箱也会选择 Docker 或者 k8s，很少有人将 Snap 当作服务器的沙箱化环境，所以放在这里面纯属多此一举的喵。</p><h2 style="" id="flatpak">Flatpak</h2><p style="">Flatpak 基本上是在各个发行版都比较受欢迎的沙箱化应用包了。它的性能倒是略强于 Snap，以及他也是使用的和 Snap 类似的 SquashFS 加上虚拟化挂载。不同的是，他没有和任何发行版形成捆绑关系，并且也有很多种自由的方式添加第三方仓库，所以它深受喜爱。</p><p style="">Flatpak 拥有三种格式：最主要的就是 .flatpak 应用包本身，其次比较常用的是 .flatpakref 包引用格式，在 flathub 上面点击直接下载一般都是下载的引用格式，然后在装有 Flatpak 的计算机上打开便可从对应的包源上面拉取包并安装，本质上就是一个描述包来源的格式。最后一个是 .flatrepo，顾名思义就是描述包源的格式，类似于 apt 的 .list 仓库源文件。</p><p style="">我顺手试着找了一下某个 Flatpak 软件的程序地址，大概是这样的：</p><pre><code>/var/lib/flatpak/app/io.github.wivrn.wivrn/x86_64/stable/a64079b50118e8cd5f97fb9ae7ddbb9e2207d9b1aa1ed4e1b79d9dd86ecab98c</code></pre><p style="">总结一些规律就是：</p><pre><code>/</code></pre><p style="">然后这里面通常有这四个文件/夹：</p><figure style="align-items: start; display: flex; flex-direction: column" data-content-type="image"><img src="/upload/image-AiKT.png"></figure><p style="">其中，个人认为 deploy 是类似于安装时执行的命令，然后 metadata 是应用的元数据，files 是应用视图下的文件系统，最后 export 是它导出的文件系统（有桌面图标之类的）</p><p style="">此外，我还发现一个<code>/var/lib/flatpak/app/[应用包名]/current/active</code>，软链接到当前架构当前版本，应该是用于快速指向应用。</p><h2 style="" id="appimage">AppImage</h2><p style="">在这些几个包的比较当中，AppImage 算是一个另类。它并不是使用沙箱来运行，但他也确实是一种跨架构的包。和其他几种不同的是，一个 .appimage 文件打包了应用以及运行应用所需的全部依赖，在运行时同样适用 SquashFS。</p><blockquote><p style="">不排除有些软件它偏偏不把依赖打包完整，点名批评某七字 Harness，依赖一个 fuse 的库但这显然没有在其他系统上预装。。。</p></blockquote><p style="">以及，它通常会将应用包解压到一个临时目录，且应用本身看到的自己所在位置就是这个临时目录。并且他还不受沙箱影响，也就意味着他和正常应用无异。</p><p style="">当然，理论上也能使用 <code>--appimage-extract</code> 来直接解压包，运行起来也没有什么区别。</p><h2 style="" id="%E6%80%BB%E7%BB%93">总结</h2><p style="">这几种应用包格式各有千秋，沙箱有沙箱的好处，不要沙箱也有不用的便利。所以个人更喜欢 Flatpak 加上某些应用必要的 AppImage。</p>