---
title: "再次踩坑：Arch Linux 上面使用 Easy Connect"
slug: "easyconnect-on-arch"
date: 2026-11-16
categories:
  - "随笔"
excerpt: "在Arch Linux上使用Easy Connect连接校园网时遇到段错误，备份的Ubuntu版本和AUR重装均无效。检查依赖未发现缺失，gdb调试定位到系统harfbuzz调用被Easy Connect内部导出的hb_函数劫持，导致渲染“●”字符时崩溃。解决办法是生成符号映射表，用patchelf将Easy Connect内部的hb_符号重命名，使其强制使用系统动态链接库，再原子替换主程序文件。修复后只要客户端不更新即可正常使用。"
cover: "/upload/image-EwVv.png"
---

<p style="">众所周知，我换用了 Arch Linux。有的时候我并没有连接校园网，所以我要在这里使用 Easy Connect 来连接。我试着使用了从之前的 Ubuntu 上面备份的版本，结果遇到了段错误：</p><pre><code>➜ &nbsp;EasyConnect /usr/share/sangfor/EasyConnect/EasyConnect &nbsp;
Fontconfig warning: using without calling FcInit() 
[1] &nbsp;&nbsp;&nbsp;2810777 segmentation fault (core dumped) &nbsp;/usr/share/sangfor/EasyConnect/EasyConnect</code></pre><p style="">mad，依旧是熟悉的错误。我进行分析，发现我上词的更改还留在目录里面。说明是 Arch 的依赖版本过新导致的。</p><p style="">我找了一下，Arch 在 AUR 里面有这个软件，我就将之前的版本删除，使用 yay 重新安装，结果依旧如此。</p><p style="">我看了一下依赖列表</p><pre><code>cd /usr/share/sangfor/EasyConnect
ldd ./EasyConnect | grep -i "not found"</code></pre><p style="">没有输出任何东西，表明依赖是完整的。然后，我找大肥鱼分析了一下，它使用了 gdb 进行调试，产生输出如下：</p><pre><code>Thread 1 "EasyConnect" received signal SIGSEGV, Segmentation fault.
0x00000000033e8774 in hb_face_get_glyph_count ()          ← 位于 EasyConnect 主程序内
#1  0x00007ffff38bbbc0 in ??? () at /usr/lib/libharfbuzz.so.0
#2  0x00007ffff38bc411 in ??? () at /usr/lib/libharfbuzz.so.0
#3  0x00007ffff395048e in hb_ot_layout_lookups_substitute_closure () at /usr/lib/libharfbuzz.so.0
#4  0x00007ffff6013d1e in ??? () at /usr/lib/libfreetype.so.6
...
#7  0x00007ffff5fb16cf in FT_Load_Glyph () at /usr/lib/libfreetype.so.6
#8  0x00007ffff6180a0b in ??? () at /usr/lib/libcairo.so.2
...
#12 0x00007ffff69116bf in compute_glyph_extents (cf_priv=&lt;optimized out&gt;, glyph=1853, ...)
#16 0x00007ffff55efebe in pango_fc_hb_font_get_glyph_advance (...)
#21 _pango_engine_shape_shape (... item_text=0x... "●" ...)</code></pre><p style="">然后发现是系统 harfbuzz 在调用自己的函数时，被劫持到了 Easy Connect 内的另一个实现上，导致渲染一个 <code>●</code> 字符时炸掉。也就是说，Easy Connect 内部的这个实现是不可用的，或者说是不适合于我这个系统的。</p><p style="">那么解决方法是，删除 Easy Connect 自己的这些函数符号导出，让它强制性使用系统提供的动态链接库。先生成需要的符号映射表，然后进行打补丁：</p><pre><code># 生成映射表
cd /tmp
nm -D --defined-only /usr/share/sangfor/EasyConnect/EasyConnect.orig \
  | grep ' hb_' | awk '{print $NF}' | sort -u \
  | awk '{print $0" ec_internal_"$0}' &gt; /tmp/rename.map

# 打补丁到新文件
cd /usr/share/sangfor/EasyConnect
sudo cp -a EasyConnect.orig EasyConnect.new
sudo patchelf --rename-dynamic-symbols /tmp/rename.map EasyConnect.new</code></pre><p style="">最后原子性替换一下文件：</p><pre><code>sudo chmod 755 EasyConnect.new
sudo mv -f EasyConnect.new EasyConnect</code></pre><p style="">这样，修复步骤就完成了。理论上来说只要客户端不更新就能正常使用。</p>