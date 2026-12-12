---
title: "Arch Linux 初体验 —— 激进者的玩具"
slug: "arch-linux-first-exp"
date: 2026-11-06
categories:
  - "随笔"
tags:
  - "arch"
  - "linux"
excerpt: "作者因 Ubuntu devel 分支部分软件包仍不够新，转而尝试 Arch Linux。文章记录从 LiveCD 连 WiFi、cfdisk 分区、pacstrap 装基础系统与 AMD 微码、生成 fstab、arch-chroot 配置时区/区域/用户/sudo，到安装 GRUB 的流程；重启后用 nmcli 联网，安装 yay 使用 AUR，并提醒 AUR 有供应链投毒风险，可优先用 flatpak 或官方 deb。随后安装 SDDM 与 KDE 常用软件，配置平铺滚动式窗口管理器 niri，强调其提升窗口切换效率。最后提醒定期执行 pacman -Syu。"
cover: "/upload/image-lBXE.png"
---

<p style="">之前说到，我由于想要较为激进的包更新进度，我给 Ubuntu 转为了 devel 滚动开发分支。但是，这两天我在安装一些软件的时候发现存在有的软件包版本还是不够新的问题，而 Ubuntu 的开发仓库也不存在更新的版本，这让我感到十分苦恼。偶然的，我想起了 Arch Linux —— 那个被称作为“嘉豪专用系统”的 Linux 发行版。它的更新十分激进，以至于如果不完全滚动更新的话系统就会变成残废。即便风险大，我还是选择了进行尝试。</p><h2 id="%E4%B8%80%E3%80%81%E5%AE%89%E8%A3%85-arch-linux" style="">一、安装 Arch Linux</h2><p style="">Arch Linux 再怎么样还是有他自己的安装镜像的。不同的是，这个安装镜像不包含任何一键安装工具，甚至连桌面环境都没有。不过也能理解，因为 Arch 本来就不是开箱即用型。</p><p style="">因为是在笔记本上，进入 LiveCD 之后，我先连接到 WiFi：</p><pre><code>iwctl
device list
station wlan0 scan
station wlan0 get-networks
station wlan0 connect xxxx
exit</code></pre><p style="">iwctl 算是个比较好的工具，如果纯使用 NetworkManager 会要更麻烦一点且不会支持 WiFi 名称自动补全。</p><p style="">接着，我简单 ping 了一下 archlinux.org 确认网络可用。接下来就可以开始分区了，我是用的是 cfdisk。</p><p style="">由于之前电脑上面有 Ubuntu，所以我将 Ubuntu 的根分区进行删除，然后把 EFI 分区扩容到 2G 大小，创建一个 8G 大小的 Linux Swap 分区并将剩余的空间创建为根分区，保存退出。接着，使用命令格式化 Swap 分区和根分区：</p><pre><code>mkswap /dev/nvme0n1p2
mkfs.ext4 /dev/nvme0n1p3</code></pre><p style="">接着，将根分区和 EFI 分区挂载到正确的位置：</p><pre><code>mount /dev/nvme0n1p3 /mnt
mkdir -p /mnt/boot
mount /dev/nvme0n1p1 /mnt/boot</code></pre><p style="">此时，/mnt 中便是我们的系统的布局了。接下来是使用 pacstrap 安装基础系统组件。由于我是使用的 AMD CPU，所以我需要安装 AMD 微码：</p><pre><code>pacstrap -K /mnt base linux linux-firmware linux-headers base-devel networkmanager sudo nano vim amd-ucode
# 如果是 Intel，需要使用：
# pacstrap -K /mnt base linux linux-firmware linux-headers base-devel networkmanager sudo nano vim intel-ucode</code></pre><p style="">这时候我就遇到了一个坑。安装的时候，它提示我 EFI 分区大小不足。我检查了一下，分区大小确实是 2G，后面发现 cfdisk 只会修改分区大小而不会修改文件系统大小。所以我使用命令重新格式化了 EFI 分区：</p><pre><code>mkfs.fat -F32 /dev/nvme0n1p1</code></pre><p style="">然后将当前 /mnt 当中的挂载状态生成到最终系统中：</p><pre><code>genfstab -U /mnt &gt;&gt; /mnt/etc/fstab</code></pre><p style="">接下来，进入刚刚安装的系统根环境：</p><pre><code>arch-chroot /mnt</code></pre><p style="">接着配置地区和时区等：</p><pre><code>ln -sf /usr/share/zoneinfo/Asia/Shanghai /etc/localtime
hwclock --systohc</code></pre><p style="">使用 vim 编辑 /etc/locale.gen，然后按下斜线进入查找模式，找到了一下两项：</p><pre><code># en_US.UTF-8 UTF-8
# zh_CN.UTF-8 UTF-8</code></pre><p style="">将它们取消注释，然后运行：</p><pre><code>locale-gen
echo "LANG=zh_CN.UTF-8" &gt; /etc/locale.conf</code></pre><p style="">设置主机名称：</p><pre><code>echo "FireGuoArch" &gt; /etc/hostname</code></pre><p style="">本来按理来说还需要编辑一下 hosts，但是在我检查之后，发现其实基本的 localhost 映射本来就存在，所以我就没有改。</p><p style="">当前本来就算是 root 用户，所以可以直接使用 passwd 设置新系统的 root 用户密码，不过实际上可以不设置，因为实际使用的时候不应该直接使用 root 用户。</p><p style="">然后创建用户：</p><pre><code>useradd -m -G wheel -s /bin/bash FireGuo</code></pre><blockquote><p style="">值得注意的是，这里的大小写不能混用</p></blockquote><p style="">这里便可用 passwd FireGuo 设置普通用户的密码。</p><p style="">输入 EDITOR=vim visudo，在编辑器里面同样使用斜线查找：</p><pre><code># %wheel ALL=(ALL:ALL) ALL</code></pre><p style="">将前面的注释删掉便可。</p><p style="">接着，可选性的，可以先将网络服务启用：</p><pre><code>systemctl enable NetworkManager</code></pre><p style="">最后一步，安装 Grub 引导程序：</p><pre><code>pacman -S grub efibootmgr
grub-install --target=x86_64-efi --efi-directory=/boot --bootloader-id=Arch
grub-mkconfig -o /boot/grub/grub.cfg</code></pre><p style="">接着就可以重启了喵！</p><h2 id="%E4%BA%8C%E3%80%81%E9%85%8D%E7%BD%AE%E7%B3%BB%E7%BB%9F" style="">二、配置系统</h2><p style="">在启动系统之后，按照常规流程登录到系统中。由于安装必要的软件包需要先联网，而在新的系统环境中并不存在 iwctl 命令行工具，所以需要使用 nwcli 来进行原始配置：</p><pre><code>nmcli device # 列出设备
nmcli device wifi list # 扫描 WiFi 接入点
nmcli device wifi connect "WiFi名称" password "WiFi密码" # 连接</code></pre><p style="">此时连接好后，便可开始配置软件包了。</p><h3 id="%E5%AE%89%E8%A3%85-yay" style="">安装 yay</h3><p style="">AUR，全程 Arch User Repository，里面存放的是由用户自己适配上传的 Arch 软件包，和 pacman 不同，AUR 包安装的过程中主要是通过脚本进行包的构建，不过也是要交给 pacman 进行安装，可以理解为基本都是针对系统环境进行定制构建并安装，好处就是不需要费劲进行系统适配以及基本的 deb 等包也能快速移植，坏处就是由于是用户提供包，所以容易出现供应链投毒等问题，所以在安装 AUR 的时候需要小心再小心，可能的话，我比较建议使用 flatpak 或者自行解包官方 deb 进行安装。</p><p style="">yay 是一个 AUR 包安装器。安装前需要安装 git 等依赖：</p><pre><code>sudo pacman -S --needed git base-devel</code></pre><p style="">然后克隆仓库并编译安装：</p><pre><code>git clone https://aur.archlinux.org/yay.git
cd yay
makepkg -si</code></pre><p style="">安装好之后，便可使用 yay 安装 AUR 应用程序了。</p><h3 id="%E9%85%8D%E7%BD%AE-niri" style="">配置 niri</h3><p style="">niri 是一个优秀的窗口管理器，<strong>并非完整桌面环境</strong>，它提供了平铺滚动式的窗口管理模式，这种窗口管理模式相较于堆叠式有着极高的效率提升功效，它让用户将注意力聚焦在窗口的切换上而不是窗口的排列上，所以这种操作模式让效率为主的开发者爱不释手。</p><p style="">由于他不是一个完整桌面环境，所以我套用了 SDDM 登录管理器和一些 KDE 上的常用应用程序：</p><pre><code>sudo pacman -S niri sddm plasma-workspace kde-cli-tools dolphin konsole ark gwenview okular kate spectacle systemsettings kde-gtk-config xwayland-satellite qt5-wayland qt6-wayland</code></pre><p style="">其中，Dolphin 是文件浏览器，Konsole 是终端，Ark 是压缩包管理器，Gwenview 是图片浏览器，Okular 是文档查看器（主要是 PDF），Kate 是文本编辑器，后面的便是一些基础组件。</p><p style="">安装完后，设置 SDDM 开机启动：</p><pre><code>sudo systemctl enable sddm</code></pre><p style="">然后重启电脑。开机后，便可看到 SDDM 的登录页面，登录后便是 niri 的快捷键提示！</p><figure data-content-type="image" style="display: flex; flex-direction: column;"><img src="/upload/image-ORYQ.png" alt="image-ORYQ.png" width="840px"></figure><blockquote><p style="">由于我这里已经是后面的截图了，所以有一些附加快捷键</p></blockquote><p style="">基本要记住的就一些：</p><p style="">Super D 应用程序启动器</p><p style="">Super &lt;-/-&gt; 切换聚焦应用程序</p><p style="">Super Ctrl &lt;-/-&gt; 移动聚焦应用程序</p><h2 id="%E4%B8%89%E3%80%81%E5%85%B6%E4%BB%96" style="">三、其他</h2><p style="">Arch Linux 可谓非常之好玩喵，可惜听说滚动更新容易炸，不过只要每次定期执行 pacman -Syu 滚一下就好了。希望未来几个月不会炸吧 QAQ。</p><p style=""></p>