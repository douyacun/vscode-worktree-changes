# Git Worktree Changes

**English** · [简体中文](README.zh-CN.md)

Review uncommitted changes across Git repositories and worktrees in one VS Code window. The **Worktree Changes** view groups repositories by their parent folder in Source Control. Your Explorer and workspace folders stay as they are.

[Install from Marketplace](https://marketplace.visualstudio.com/items?itemName=dundun.dundun-git-worktree-changes) · [Releases](https://github.com/douyacun/vscode-worktree-changes/releases) · [Report an issue](https://github.com/douyacun/vscode-worktree-changes/issues)

## Review a task across repositories

Suppose you're adding a shopping cart and fixing search. Both tasks change the web app, but only the cart needs an API change. Expand `feat-cart` to review the API and web changes together. The other copy of `web` stays under `fix-search`.

![Source Control groups api and web under feat-cart and a separate web worktree under fix-search](docs/images/en/worktree.png)

- **Find changed files.** Each repository shows its branch. Clean repositories stay hidden. Hover over a file to see its full path.
- **Navigate folders.** Expand one folder at a time or use **Expand All** and **Collapse All** in the view toolbar. Single-child folders with no files of their own appear together, such as `src/cart`.
- **Count files once.** Group, repository and folder counts include a file only once, even when it has both staged and unstaged changes.
- **Stay in sync.** The view updates when the built-in Git extension reports changes. Use **Refresh** to request a new status check.
- **Keep your workflow.** Expanding a group leaves branches and workspace folders untouched. Use VS Code's built-in Git controls to stage, commit and push.

## Get started

Requires VS Code 1.100 or later, Git and the built-in Git extension enabled.

If you installed an earlier build with ID `local-tools.worktree-changes` or `dundun.worktree-changes`, uninstall it first to avoid duplicate commands.

1. Install [Git Worktree Changes](https://marketplace.visualstudio.com/items?itemName=dundun.dundun-git-worktree-changes) (`dundun.dundun-git-worktree-changes`). For offline installation, choose **Extensions → … → Install from VSIX** and select the package.
2. Open the folder containing all tasks, such as `shop/` below. Enable `git.detectWorktrees` in Settings to help Git discover linked worktrees.
3. Open **Source Control → Worktree Changes**. Expand a task and a repository, then select a file to review its changes.

```text
shop/                    ← open this folder in VS Code
├── api/                 ← main API repository
├── web/                 ← main web repository
├── feat-cart/
│   ├── api/             ← cart worktree for api
│   └── web/             ← cart worktree for web
└── fix-search/
    └── web/             ← search worktree for web
```

Changed repositories directly under `shop/` appear in **Main repositories**. You can name task folders freely. Branch names can differ across repositories.

Starting with v1.3.0, the view follows the VS Code display language. It uses Simplified Chinese for `zh-cn` and English otherwise. Run **Configure Display Language** in the Command Palette and restart when prompted.

## Why does a file appear twice?

In this example, the quantity calculation in `total.js` was staged before a discount was added. Select each row to review the edits separately.

**Staged** compares HEAD with the index. The next commit will include the quantity calculation.

![Staged diff showing unit price multiplied by quantity](docs/images/en/staged.png)

**Unstaged** compares the index with the working tree. The discount is still in the working tree.

![Unstaged diff adding a discount and keeping the total at or above zero](docs/images/en/diff.png)

Selecting an untracked file opens its contents. The view also lists merge conflicts reported by Git.

## Troubleshooting

**Why is a worktree missing?**

The view only lists changed repositories inside the workspace that VS Code's built-in Git extension has opened. Check Source Control first. Open the common parent folder (`shop/`) to see sibling tasks. For a new worktree, run **Git: Open Repository** if Git hasn't discovered it yet.

**Why don't I see changes made by another tool?**

Click **Refresh** in the Worktree Changes toolbar to check the status of all open repositories.

**Can I compare committed branches?**

This view covers uncommitted changes. Use VS Code's Source Control Graph to explore commit history.

## Development

Run these commands in the repository root. The integration test uses the default macOS VS Code installation and creates two repositories and three linked worktrees in a temporary directory. Packaging requires `@vscode/vsce`.

```sh
node --test test/*.test.js
bash test/run.sh
vsce package --no-dependencies --skip-license
```
