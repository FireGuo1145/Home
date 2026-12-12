---
title: "对基础算法的模板代码整理（一）"
date: 2026-10-19
categories:
  - "算法"
tags:
  - "算法"
  - "cpp"
excerpt: "文章整理 ACM 青训中的常用算法模板与理解要点：并查集通过维护父节点关系实现集合初始化、根节点查找、路径压缩和集合合并，可据根节点是否相同判断元素是否同集；Floyd 适用于点数较少、需计算任意两点最短距离的场景，枚举中间点更新距离矩阵；Tarjan 缩点利用 dfn、low 和栈识别强连通分量，将任意两点可相互到达的节点合并为等价节点。"
cover: "/upload/image-aIHP.png"
---

最近进入了我们学校的 ACM 青训队，也是进行了高强度的算法训练。为了方便自己的后续查询以及后人乘凉，我整理了一下近期算法中的模板代码。

## 一、并查集

这是个人认为最好理解的算法喵。代码如下：

```cpp
#include<bits/stdc++.h>

std::map<long long, long long> sets;
long long find(long long x) {
    if (sets.find(x) == sets.end()) sets[x] = x;
    if (sets[x] == x) return x;
    return sets[x] = find(sets[x]);
}

void merge(long long x, long long y) {
    sets[find(x)] = find(y);
}

int main() {
    return 0;
}
```

### 解读：

sets 是长整型对长整型的集合，键存储了集合的某个项目，它的值存储了这个项所属的父项。

find 通过递归查找，先查找 sets 里面是否有这个项，没有就初始化，然后通过递归的方式查找到最顶部的父关系指向自己的项。这便是查找父项。

merge会将传入的 x 的父项指向 y 的父项，以实现将 x 和 y 所在的两个集合相合并。

通常，当 find 对两个项的执行结果相同的时候，这两个项属于同一个集合。

## 二、最短路算法

### Floyd 算法

Floyd 算法适合知道某些点之间的距离、点数较少、需要求每两个点之间距离的情况。代码如下：

```cpp
#include<bits/stdc++.h>

int main() {
    int n, m;
    std::cin >> n >> m;
    std::vector<std::vector<int>> distance(n + 1, std::vector<int>(n + 1, INT_MAX / 2));
    for (int i = 1; i <= n; i++) {
        distance[i][i] = 0;
    }
    for (int i = 1; i <= m; i++) {
        int u, v, w;
        std::cin >> u >> v >> w;
        distance[u][v] = std::min(distance[u][v], w);
        distance[v][u] = std::min(distance[v][u], w);
    }
    for (int k = 1; k <= n; k++) {
        for (int i = 1; i <= n; i++) {
            for (int j = 1; j <= n; j++) {
                distance[i][j] = std::min(distance[i][j], distance[i][k] + distance[k][j]);
            }
        }
    }
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= n; j++) {
            std::cout << distance[i][j] << " ";
        }
        std::cout << std::endl;
    }
    return 0;
}
```

解读：

首先获取 n 点数、m 边数，然后从标准输入里面获取到每一条边的距离。

接着，先枚举 k：中间点，i、j：相互连接的两个点，然后先计算 i 和 j 的直接距离，再计算经过 k 之后的间接距离，取其中的最小值。最终，distance 里面就会存储每两个点之间的最小距离。

## 三、缩点

这个强连通分量的缩点算法是我目前学的最复杂也最难理解的算法。强连通分量指的是一些点之间任意两个点可以往返相互到达，那么这些点之间就是强连通的点。而缩点就是把强连通的点缩成一个点，因为他们本质上是等价的。

代码如下：

```cpp
#include<bits/stdc++.h>

std::vector<int> dfn, low, instack, id, orin; // dfn: 时间 low: 能到达的最早的时间 instack: 是不是在栈里面 id: 属于哪个分量 orin: 原来点量
std::vector<std::vector<int>> g, dag;   // g: 原图 dag: 缩点后的图
std::stack<int> s;  // 栈
int n, m, cnt, scc;    // n: 点数 m: 边数 cnt: 时间 top: 栈顶 scc: 分量数

void tarjan(int u) {    // u: 当前点
    dfn[u] = low[u] = ++cnt;    // 时间
    s.push(u);
    instack[u] = true;
    for (int v : g[u]) {
        if (!dfn[v]) {
            tarjan(v);
            low[u] = std::min(low[u], low[v]);
        } else if (instack[v]) {
            low[u] = std::min(low[u], dfn[v]);
        }
    }
    if (low[u] == dfn[u]) {
        int v;
        ++scc;
        while (true) {
            v = s.top();
            s.pop();
            instack[v] = false;
            id[v] = scc;
            dag[scc].push_back(v);
            ++orin[scc];
            if (v == u) break;
        }
    }
}

int main() {
    std::cin >> n >> m;
    g.resize(n + 1);
    dfn.resize(n + 1);
    dag.resize(n + 1);
    low.resize(n + 1);
    instack.resize(n + 1);
    id.resize(n + 1);
    orin.resize(n + 1);
    for (int i = 1; i <= m; i++) {
        int u, v;
        std::cin >> u >> v;
        g[u].push_back(v);
    }
    for (int i = 1; i <= n; i++) {
        if (!dfn[i]) tarjan(i);
    }
    return 0;
}
```

### 解读：

dfn 指的是遍历当前点的时候的时间戳，可以是任意递增的值。调用 tarjan 函数的时候，先将当前遍历时间戳加一，然后在栈里面将自己放进去，此时栈里面只有自己一个项，然后将自己标记为已经被放入栈。接着，对该点在原图里面指向的每一个子点进行遍历，如果这个点没有被使用过，则进行 tarjan 操作。

对于这个 low，它的含义是当前点往后走能到达的时间戳最小的点。怎么理解呢？一般来讲，没被遍历的点再往后遍历的时候它的时间戳是会越来越长的，如果往后走的 dfn 变小了，则代表后面形成了一个环。所以，在处理子点的时候，如果子点的 low/dfn 小于了自己的 low，便需要更新自己的 low 到更小值。

在处理了子点之后，如果 low 还是等于 dfn，则代表后续没有可以更前的点，也就是该环已经结束，便可以弹出栈里面的每一个点进行合并为一个点。
