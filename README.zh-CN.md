# Git Worktree Changes

[English](README.md) · **简体中文**

在 VS Code 的「源代码管理」面板里，按任务目录汇总多个 Git 仓库的未提交变动。展开任务就能查看涉及的仓库和文件，资源管理器仍保留完整项目目录。

[版本记录](https://github.com/douyacun/vscode-worktree-changes/releases) · [反馈问题](https://github.com/douyacun/vscode-worktree-changes/issues)

## 在一个窗口里查看多个任务

例如，你正在同时开发购物车和修复搜索。两个任务都改了前端 `web`，购物车还改了后端 `api`。展开 `feat-cart` 就能一起检查前后端的改动，另一个 `web` 的改动留在 `fix-search` 下。

![VS Code 源代码管理面板中，feat-cart 包含 api 和 web，fix-search 包含另一个 web](docs/images/worktree.png)

- **按目录分组**。仓库的父目录决定分组，分支名显示在仓库旁。没有变动的仓库自动隐藏。
- **保留文件层级**。目录可折叠，只有一个子目录且没有直接文件时合并显示，例如 `src/cart`。悬停文件可查看完整路径。
- **全部展开或折叠（v1.2.0 起）**。点击「Worktree 变动」标题栏的「全部展开」可一次展开到文件层。点击「全部折叠」只保留顶层分组。
- **按文件计数**。任务、仓库和目录都显示变动文件数。同一文件有两种暂存状态时会列出两行，只计一个文件。
- **跟随 Git 更新**。内置 Git 报告状态变化后，视图自动更新。也可以点击视图右上角的刷新按钮。
- **保留原工作区**。展开分组不会切换分支或替换工作区文件夹。暂存、提交和推送仍在 VS Code 原生 Git 面板完成。

## 安装与使用

需要 VS Code 1.100 或更高版本、Git 和已启用的内置 Git 扩展。

从 v1.3.0 起，界面跟随 VS Code 的显示语言。使用简体中文时显示中文，其他语言默认显示英文。可通过命令面板的 `Configure Display Language` 切换，按提示重启 VS Code。

扩展 ID 为 `dundun.dundun-git-worktree-changes`。若已安装旧版 `local-tools.worktree-changes` 或 `dundun.worktree-changes`，请先卸载旧版，避免命令重复注册。

1. 从 [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=dundun.dundun-git-worktree-changes) 安装 **Git Worktree Changes**。离线安装时，在「扩展」面板选择「… → 从 VSIX 安装」，打开本地安装包。
2. 打开包含所有任务的总目录，例如下方的 `shop/`。在设置中搜索 `git.detectWorktrees` 并启用，方便内置 Git 发现已有工作树。
3. 打开「源代码管理 → Worktree 变动」，依次展开任务、仓库和文件目录，点击文件查看内容或差异。

```text
shop/                    ← 在 VS Code 中打开这一层
├── api/                 ← 后端主仓库
├── web/                 ← 前端主仓库
├── feat-cart/
│   ├── api/             ← api 的购物车工作树
│   └── web/             ← web 的购物车工作树
└── fix-search/
    └── web/             ← web 的搜索工作树
```

直接位于 `shop/` 下的仓库有变动时会出现在「主仓库」分组。任务目录可以自由命名，插件按磁盘路径分组，无需让不同仓库使用相同的分支名。

## 同一个文件为什么出现两行？

示例中，`total.js` 先改了商品数量计算并暂存，随后又加了折扣逻辑。点击不同的行，就能分别检查这两次修改。

**已暂存** · 对比上次提交与暂存区。下一次普通提交会包含乘以商品数量的改动。

![已暂存的 total.js 差异，商品单价乘以数量](docs/images/staged.png)

**未暂存** · 对比暂存区与工作区。新增的折扣参数和扣减逻辑仍留在工作区。

![未暂存的 total.js 差异，增加折扣参数并限制总额不低于零](docs/images/diff.png)

未跟踪的新文件可以直接打开查看内容。视图也会列出 Git 报告的冲突文件。

## 常见问题

**为什么某个工作树没有出现？**

视图只展示当前工作区范围内、已由内置 Git 打开且有变动的仓库。先在原生「源代码管理」中确认 Git 已识别该仓库。若只打开了 `feat-cart/`，请改为打开 `shop/`，以便同时看到其他任务。

**外部工具修改了文件，为什么还没更新？**

点击「Worktree 变动」标题栏的刷新按钮，重新读取已打开仓库的 Git 状态。新建工作树尚未被识别时，先用命令面板的 `Git: Open Repository` 打开对应仓库。

**能查看已经提交的全部分支差异吗？**

当前视图展示未提交的本地变动。查看提交记录请使用 VS Code 的源代码管理图。

## 本地开发

在仓库根目录运行以下命令。集成测试使用 macOS 默认安装路径的 VS Code，在临时目录创建两个主仓库和三个工作树，验证分组、目录、计数、差异和刷新。打包需要安装 `@vscode/vsce`。

```sh
node --test test/*.test.js
bash test/run.sh
vsce package --no-dependencies --allow-missing-repository --skip-license
```
