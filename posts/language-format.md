---
title: "编程语言的文件组织和格式潜规则整理"
slug: "language-format"
date: 2026-10-06
categories:
  - "开发"
tags:
  - "cpp"
  - "js"
excerpt: "文章从CSP培训群中新手代码格式问题切入，强调写多了并习惯IDE自动整理后，格式尤为重要。作者结合示例梳理C++与JavaScript的语法格式：C++涵盖预处理指令、using namespace、常量命名、函数与运算符空格、条件与循环、switch、类访问权限和缩进等，并指出C++工程组织方式多样，暂未见通用格式。JavaScript部分说明键值对冒号空格、对象分隔与分号风格统一、链式调用换行缩进、箭头函数空格等，并介绍Node.js项目常见src、static、dist、lib目录含义及其较松散的组织方式。读者可据此改善代码可读性与项目组织。"
---

<p style="">今天看到 csp 培训群里面某些新手的奇怪语法，强迫症表示要窒息了喵。。。</p><figure data-content-type="image" style="display: flex; flex-direction: column;"><img src="/upload/28176.jpg" width="1920px"></figure><p style="">新手可能觉得没什么，但是写多了，习惯了这个 ide 的自动整理后再看这些，就觉得格式尤为重要。所以我就针对我接触过的这些语言，做一个简单的文件组织以及语法格式的整理喵。</p><h2 style="" id="c%2B%2B">C++</h2><p style="">作为大部分初学者第一个接触的语言，以及信息技术竞赛中常用的语言，C++ 可谓是备（bao）受（shou）青（tuo）睐（qi）。本人自从 2018 年开始接触的 C++，同时这也是我学的第一个编程语言。话不多说，我用一个示例讲解一下它的语法原则喵。</p><pre><code class="language-cpp">// 我叫 AI 生成了一个包含大部分语法的代码，然后我直接对其给大家标注一下喵

#include &lt;iostream&gt;  // 预处理指令的井号总是被大家忘记，记住复制的时候一定要 ctrl + a，不要用鼠标选中
#include &lt;string&gt;
#include &lt;vector&gt;

using namespace std;  // 一般来讲，如果要使用 using namespace std 的话，前后最好空一行。分号前不要有空格

const int MAX_SIZE = 100;  // 常量命名通常用纯大写加下标

int add(int a, int b) {  // 函数遵循：函数名后没有空格，参数列表中每一个逗号前无空格后有空格，参数列表右括号与大括号的前括号中间要有空格
	return a + b;  // 运算符前后通常会有空格
}  // 后大括号要单独占一行，并且与前大括号所在的一行缩进匹配

void printNumber(int number) {
	if (number &gt; 0) {  // 条件判断的 if、else if 和 else 前后都要有空格，且条件小括号前后也要有空格
		cout &lt;&lt; "positive" &lt;&lt; endl;  // 同理，双箭头也是运算符的一部分，前后需要打空格
	} else if (number == 0) {
		cout &lt;&lt; "zero" &lt;&lt; endl;
	} else {
		cout &lt;&lt; "negative" &lt;&lt; endl;
	}
}

int main() {
	int a = 10;  // 赋值号也是运算符
	int b = 20;
	int result = add(a, b);

	if (result &gt; 20) {
		cout &lt;&lt; "greater than 20" &lt;&lt; endl;
	} else {
		cout &lt;&lt; "not greater than 20" &lt;&lt; endl;
	}

	for (int i = 0; i &lt; 10; i++) {  // for 循环语句里面每一个分号前无空格后有空格
		if (i % 2 == 0) {
			cout &lt;&lt; i &lt;&lt; endl;
		}
	}

	int i = 0;
	while (i &lt; 10) {  // while循环的条件，前后都有空格
		cout &lt;&lt; i &lt;&lt; endl;
		i++;  // 递增和递减符号以及变量之间都不要有空格
	}

	vector&lt;int&gt; numbers = {  // 类型参数的尖括号前必须紧贴
		1, 2, 3,
		4, 5, 6
	};

	for (int number : numbers) {
		printNumber(number);
	}

	string message =
		"This is a very long string "
		"that has been split into multiple lines.";

	int value = add(
		100,
		200
	);

	if (a &gt; 0 &amp;&amp;
		b &gt; 0 &amp;&amp;
		result &gt; 0) {  // 如果条件过长，可以像这样拆成多行，注意逻辑连接符必须在前一行的末尾，且前大括号不能单独占一行
		cout &lt;&lt; "all positive" &lt;&lt; endl;
	}

	switch (value) {
	case 100:  // switch case 语法里面case和switch是同一个缩进，并且 case 后冒号前必须紧贴
		cout &lt;&lt; "100" &lt;&lt; endl;
		break;
	case 200:
		cout &lt;&lt; "200" &lt;&lt; endl;
		break;
	default:
		cout &lt;&lt; "other" &lt;&lt; endl;
		break;
	}

	return 0;
}

class Example {
public:  // 类里面访问权限关键字与 class 位于同一个缩进
	Example(int value)
		: value(value) {
	}

	void run() {
		if (value &gt; 0) {
			cout &lt;&lt; value &lt;&lt; endl;
		}
	}

private:
	int value;
};</code></pre><p style="">一般 C++ 代码的组织方式特别多样，因为它的编译方式是每一个 cpp 文件单独编译，最终使用 link 工具将它们连在一块。由于我对 C++ 的工程接触不多，所以也没法给出一个比较标准的工程格式，但目前据我看来似乎并没有通用的格式喵。</p><h2 style="" id="javascript">JavaScript</h2><p style="">说到这个我就不困了喵。作为我最喜欢的一个语言，我对他的语法规则简直是了如指掌，不过其实大部分的语言之间都是通用的，所以我只挑一些特殊的来讲喵。</p><pre><code class="language-javascript">const users = [
	{
		name: "Alice",  // js 的键值对冒号前紧挨着，而冒号后有一个空格。同时 json 也是如此
		age: 18
	},  // js 里面像这种多个 object 项分隔开的话，一般会是逗号与后括号放在单独的一行
	{
		name: "Bob",
		age: 20
	}
];  // 在 js 里面只要不乱换行的话，分号都是可以省略的，但是同一个项目里面最好不要同时出现省略分号与包含分号两种格式

function getUserName(user) {
	if (!user) {
		return "Unknown";
	}

	return user.name;
}

for (const user of users) {
	console.log(getUserName(user));
}

const result = users
	.filter(user =&gt; user.age &gt;= 18)  // js 里面存在着链式调用这种特殊的函数调用模式，像这样的话点号可选换行，如果换行的话通常需要再往后缩进一格。注意点号需要在开头，而不是在上一行结尾
	.map(user =&gt; ({  // 箭头函数的前后需要加空格
		name: user.name,
		age: user.age
	}));

const config = {
	enabled: true,
	options: {
		timeout: 1000,
		retry: 3
	}
};

if (
	config.enabled &amp;&amp;
	config.options.retry &gt; 0
) {
	console.log("Enabled");
}</code></pre><p style="">对于 js 项目的组织格式的话，我们一般说的是 Node.js 项目，通常项目文件夹里面有 src、static、dist 和 lib 等。</p><p style="">src 全称 source，指的就是项目的源代码。dist 全称 distribution，指的是用于分发的项目代码。</p><p style="">lib 全称 library，有的时候它也被用于塞入编译后的后端代码。</p><p style="">static 指的是静态文件，通常是那种只被调用而不被写入的文件。</p><p style="">js 文件之间的相互导入具有非常高的自由性，所以它的项目结构也非常松散，不过一般来讲都是这样的组织方式。</p>