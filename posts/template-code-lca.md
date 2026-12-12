---
title: "对基础算法的模板代码整理（二）——LCA 最近公共祖先"
date: 2026-10-26
categories:
  - "开发"
  - "算法"
tags:
  - "算法"
  - "cpp"
excerpt: "文章围绕青训队第五周难度提升的题单，给出用 GPT 协助整理的 C++ 倍增法最近公共祖先（LCA）模板，并逐行解析。模板用 graph 存树、ancestor 维护向上 2^i 级祖先、depth 记录深度；build 通过队列预处理各点深度和祖先，query 先对齐深度再倍增求 LCA，dist 借助两点深度和 LCA 计算距离，main 负责读入树与查询并输出共同祖先。读者可据此理解 LCA 倍增实现，掌握树上两点距离的求法，并将模板用于同类题目。"
cover: "/upload/image-jZWy.png"
---

我们青训队第五周的题单也是上难度了：

![](/upload/image-vNqy.png)

吓哭了呢喵，对于像我这种算法入门才一两周的新手来说未免太压迫了点。

还好，我们拥有 GPT 神力。通过一天激烈地讨论，用完了我所有 Free 额度之后，我和它（并非有我）总结出了以下模板：

```cpp
#include<bits/stdc++.h>

const int LOG = 20;

std::vector<std::vector<int>> graph;
std::vector<std::vector<int>> ancestor;
std::vector<int> depth;

void build(int root) {
    std::queue<int> q;
    q.push(root);
    depth[root] = 1;

    while (!q.empty()) {
        int u = q.front();
        q.pop();

        for (int i = 0; i < (int)graph[u].size(); i++) {
            int v = graph[u][i];
            if (v == ancestor[u][0]) continue;

            ancestor[v][0] = u;
            depth[v] = depth[u] + 1;
            for (int j = 1; j < LOG; j++) {
                ancestor[v][j] = ancestor[ancestor[v][j - 1]][j - 1];
            }
            q.push(v);
        }
    }
}

int query(int u, int v) {
    if (depth[u] < depth[v]) {
        int temp = u;
        u = v;
        v = temp;
    }

    int difference = depth[u] - depth[v];
    for (int i = 0; i < LOG; i++) {
        if ((difference & (1 << i)) != 0) {
            u = ancestor[u][i];
        }
    }

    if (u == v) return u;

    for (int i = LOG - 1; i >= 0; i--) {
        if (ancestor[u][i] != ancestor[v][i]) {
            u = ancestor[u][i];
            v = ancestor[v][i];
        }
    }
    return ancestor[u][0];
}

int dist(int u, int v) {
    return depth[u] + depth[v] - 2 * depth[query(u, v)];
}

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);

    int n, m, root;
    std::cin >> n >> m >> root;
    graph.resize(n + 1);
    ancestor.assign(n + 1, std::vector<int>(LOG, 0));
    depth.assign(n + 1, 0);
    for (int i = 1; i < n; i++) {
        int u, v;
        std::cin >> u >> v;
        graph[u].push_back(v);
        graph[v].push_back(u);
    }
    build(root);
    while (m--) {
        int u, v;
        std::cin >> u >> v;
        std::cout << query(u, v) << std::endl;
    }
    return 0;
}
```

我们逐行解析一下这个模板。

首先，graph 是我们构建的图，graph[u] 里面存放了过 u 点的所有线，ancestor[u][i] 存放的是 u 点向上 2<sup>i  </sup>的祖先，depth 指的是某点离根的深度。

然后，build 是构建图表，它通过已经构建好的 graph 连点图计算每个点的深度和祖先信息。

接着就是 query，这也是最重要的，计算两个点的 LCA，也就是最近共同祖先。它通过从二的 n 次方开始逐个向上推，直到推到相同祖先的下面一位，再向上就是他们的相同祖先。

dist 函数通过两点的深度来计算两点的距离：

depth[u] 是根到 u 的距离，depth[v] 是根到 v 的距离，depth[u] 等于根到 lca 的距离加上 lca 到 u 的距离，depth[v] 同理，所以 depth[u] + depth[v] - 2 * depth[query(u, v)] 就是 u 到 v 的距离。

接着，在入口点 main 函数中便是计算每个需要计算的 u 和 v 的共同祖先。
