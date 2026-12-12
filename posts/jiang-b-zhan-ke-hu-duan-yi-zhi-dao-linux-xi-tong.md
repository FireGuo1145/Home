---
title: "将 B 站客户端移植到 Linux 系统"
date: 2026-11-27
categories:
  - "开发"
tags:
  - "js"
  - "arch"
  - "linux"
excerpt: "文章针对Linux用户无法使用B站官方客户端的问题，尝试将Windows版客户端移植到Linux。作者利用其Electron架构的跨平台特性，先用7z解包安装程序，再解出app.asar中的资源。直接启动时会进入开发模式，出现无法加载bilipc.bilibili.com页面及缺少app.js的报错。为此作者编写boot.js，通过拦截electron模块强制app.isPackaged为true，并放行本地自签名证书，从而成功启动客户端。作者还指出，通常需重新打包进app.asar才能正常启动，并调侃某种意义上其实无需解包。"
---

当我们在刷 B 站的时候，总可能会因为网页加载问题而产生播放不流畅等问题（比如：每次放新的视频都需要跳转新页面）。对于 Windows 和 MacOS 用户，可以使用下载客户端的方式来解决；而 Linux 用户表示 B 站并没有制作针对 Linux 系统的客户端。很可惜，那么我便着手试着移植它。

## 一、拆包

我们不难知道，B 站的桌面版客户端采用的是 Electron 技术，俗称网页套壳。这种架构会由 Electron 主进程和渲染进程分别提供 Node 环境和 Chromium 环境，也就是运行时。而这种运行时是高度跨平台的，所以我们可以直接采用 B 站客户端的 JS 代码和前端页面代码加上 Linux 版本的运行时进行移植。

我选用了 Windows 客户端进行移植。首先，该客户端下载出来是一个 exe 安装包，标准的 Electron Builder 打包格式。所以使用下列命令进行解包：

```
7z x bili_win-install.exe -o./extracted_exe
```

这条命令将 bili_win-install.exe 直接当 7 zip 包解压到了 extracted_exe 文件夹。进入该文件夹，会看到一个 $PLUGINSDIR 文件夹，这里面是程序本体。解压它：

```
7z x ./extracted_exe/\$PLUGINSDIR/app-64.7z -o./extracted_app
```

解压下来大概是这样的：

![](/upload/image-zknn.png)

然后，实际的 APP 资源文件在 resources/app.asar.unpacked 文件夹和 resources/app.asar 文件中。app.asar 需要进一步解包：

```
npx @electron/asar extract ./resources/app.asar ./source_code
```

source_code 文件夹里面的内容合并到 app.asar.unpacked 文件夹之后，基本资源文件就准备完毕了。

## 二、移植

一般而言，直接 npx 启动 Electron 然后拉起网页和 JS 资源就可以直接使用。我在解包目录里面执行：

```
npx electron ./app.asar.unpacked/index.js --no-sandbox
```

输出：

```
============================================================
                    哔哩哔哩-PC客户端
============================================================

[2026-11-27 12:53:43] [bilipc] [info]  (Index) Process argv: ["/home/FireGuo/.npm/_npx/1323dbbc85759269/node_modules/electron/dist/electron","./app.asar.unpacked/index.js","--no-sandbox"]
[2026-11-27 12:53:43] [bilipc] [info]  (Index) Dev env
[2026-11-27 12:53:43] [bilipc] [info]  (AppIndex) Starting...
[2026-11-27 12:53:43] [bilipc] [info]  (AppIndex) Init .runtion config file
[2026-11-27 12:53:43] [bilipc] [info]  (AppIndex) Resource permision ok.
[2026-11-27 12:53:43] [bilipc] [info]  (AppIndex) App server ready: 39859
[2026-11-27 12:53:43] [bilipc] [info]  (AppIndex) Creating main window!
(node:1373141) electron: Failed to load URL: https://bilipc.bilibili.com/index.html with error: ERR_CONNECTION_REFUSED
(Use `electron --trace-warnings ...` to show where the warning was created)
[2026-11-27 12:53:43] [bilipc] [info]  (AppIndex) Main window dom-ready!
[2026-11-27 12:53:43] [bilipc] [error] (AppIndex) Process uncaughtException! Error: Cannot find module './app.js'
Require stack:
- /home/FireGuo/下载/extracted_app/resources/app.asar.unpacked/main/index.js
- /home/FireGuo/下载/extracted_app/resources/app.asar.unpacked/index.js
    at node:internal/modules/cjs/loader:1571:15
    at Module._resolveFilename (node:internal/electron/js2c/browser_init:4:81644)
    at wrapResolveFilename (node:internal/modules/cjs/loader:1125:27)
    at defaultResolveImplForCJSLoading (node:internal/modules/cjs/loader:1149:10)
    at resolveForCJSWithHooks (node:internal/modules/cjs/loader:1176:12)
    at Module._load (node:internal/modules/cjs/loader:1348:5)
    at wrapModuleLoad (node:internal/modules/cjs/loader:268:19)
    at Module.require (node:internal/modules/cjs/loader:1681:12)
    at require (node:internal/modules/helpers:157:16)
    at evalmachine.<anonymous>:1:60
```

这里面有几个关键点：

1. 输出了“Dev env”，目测是进入了开发模式；
2. 访问了 https://bilipc.bilibili.com/index.html，但实测这个页面并不能访问，说明可能运行了本地服务器。“App server ready: 39859”也证明了这一点；
3. 在寻找 app.js，但这文件在解包的文件中并没有找到。

初步判断：由于运行在没有打包的情况下，所以它使用了开发模式启动，打开了开发服务器。我们要先欺骗它，让它以为已经打包。同时，要解决 bilipc.bilibili.com 问题。

```javascript
const Module = require('module');
const origLoad = Module._load;
let electronPatched = false;

// 拦截 electron 模块，把 app.isPackaged 强制为 true，并放行本地 bilipc.bilibili.com 自签名证书
Module._load = function (request, parent, isMain) {
    const mod = origLoad.apply(this, arguments);
    if (request === 'electron' && mod && mod.app && !electronPatched) {
        electronPatched = true;
        try {
            Object.defineProperty(mod.app, 'isPackaged', {
                get: () => true,
                configurable: true,
            });
        } catch {}

        const patchSession = (ses) => {
            if (!ses || ses.__biliCertPatched) return;
            ses.__biliCertPatched = true;
            const origSetCert = ses.setCertificateVerifyProc.bind(ses);
            ses.setCertificateVerifyProc = (proc) => {
                if (!proc) return origSetCert(proc);
                return origSetCert((req, cb) => {
                    if (req.hostname === 'bilipc.bilibili.com' || req.hostname === 'localhost') {
                        return cb(0);
                    }
                    return proc(req, cb);
                });
            };
        };

        mod.app.on('session-created', patchSession);
        mod.app.on('certificate-error', (event, webContents, url, error, certificate, callback) => {
            if (url.startsWith('https://bilipc.bilibili.com/') || url.startsWith('https://localhost:')) {
                event.preventDefault();
                callback(true);
            } else {
                callback(false);
            }
        });
    }
    return mod;
};

require('./main/index.js')();
```

我将这个命名为 boot.js，使用它来启动，就成功了。

需要注意的是，一般而言需要将它重打包到 app.asar才能正确启动。

（额。。。某种意义上来说根本不需要解包？）
