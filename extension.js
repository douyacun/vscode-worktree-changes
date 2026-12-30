const v = require('vscode');
const path = require('node:path');
const { groupChanges } = require('./model');

function item(label, id, icon, description, tooltip, children) {
  const row = new v.TreeItem(label, children ? v.TreeItemCollapsibleState.Collapsed : v.TreeItemCollapsibleState.None);
  row.id = id;
  row.iconPath = new v.ThemeIcon(icon);
  row.description = description;
  row.tooltip = tooltip;
  row.children = children;
  return row;
}

function fileItem(api, f) {
  const { uri, originalUri, status } = f.change;
  const statusCode = ['M','A','D','R','C','M','D','U','I','A','T'][status] || '!';
  const row = item(path.basename(f.file), JSON.stringify([f.file,f.label]), 'file',
    statusCode + ' · ' + f.label, f.file);
  row.resourceUri = uri;
  // URI-only native lookup prefers the working copy when a file has both changes.
  if (f.split && status === 5) {
    row.command = {command:'vscode.diff', title:'未暂存差异',
      arguments:[api.toGitUri(uri, ''), uri, f.relative + '（未暂存）']};
  } else if (f.label === '已暂存' && [0,3,4].includes(status)) {
    row.command = {command:'vscode.diff', title:'已暂存差异',
      arguments:[api.toGitUri(originalUri, 'HEAD'), api.toGitUri(uri, ''), f.relative + '（已暂存）']};
  } else if (f.label === '已暂存' && status === 1) {
    row.command = {command:'vscode.open', title:'打开暂存版本', arguments:[api.toGitUri(uri, '')]};
  } else {
    row.command = {command:'git.openChange', title:'查看变动', arguments:[uri]};
  }
  return row;
}

function repositoryItems(api, repo) {
  const directory = () => ({ folders: new Map(), files: [], paths: new Set() });
  const root = directory();
  for (const f of repo.files) {
    let node = root;
    for (const name of f.relative.split(path.sep).slice(0, -1)) {
      if (!node.folders.has(name)) node.folders.set(name, directory());
      node = node.folders.get(name);
      node.paths.add(f.relative);
    }
    node.files.push(f);
  }

  function children(node, parent) {
    const entries = [...node.folders].sort(([a], [b]) => a.localeCompare(b));
    const folders = entries.map(([label, child]) => {
      // Keep branches and directories containing files as separate nodes.
      while (!child.files.length && child.folders.size === 1) {
        const [name, next] = child.folders.entries().next().value;
        label = path.join(label, name);
        child = next;
      }
      const dir = path.join(parent, label);
      return item(label, JSON.stringify(['folder', repo.dir, dir]), 'folder',
        child.paths.size + ' 个文件', dir, children(child, dir));
    });
    node.files.sort((a,b) => a.relative.localeCompare(b.relative));
    return folders.concat(node.files.map(f => fileItem(api, f)));
  }
  return children(root, repo.dir);
}

function activate(context) {
  const api = v.extensions.getExtension('vscode.git').exports.getAPI(1);
  const events = new v.EventEmitter();
  let timer;
  const update = () => {
    clearTimeout(timer);
    timer = setTimeout(() => events.fire(undefined), 120);
  };
  const listeners = new Map();
  function sync() {
    const open = new Set();
    for (const repo of api.repositories) {
      const key = repo.rootUri.toString();
      open.add(key);
      if (!listeners.has(key)) listeners.set(key, repo.state.onDidChange(update));
    }
    for (const [key, listener] of listeners) {
      if (!open.has(key)) {
        listener.dispose();
        listeners.delete(key);
      }
    }
    update();
  }
  // VS Code remembers manual expansion by ID. Reset those IDs only on an
  // explicit bulk action, keeping them stable across ordinary Git updates.
  let revision = 0;
  let expansion = v.TreeItemCollapsibleState.Collapsed;
  function setExpansion(state) {
    expansion = state;
    revision++;
    events.fire(undefined);
  }
  const provider = {
    onDidChangeTreeData: events.event,
    getTreeItem(row) {
      if (!revision) return row;
      return { ...row, id: revision + ':' + row.id,
        collapsibleState: row.children ? expansion : v.TreeItemCollapsibleState.None };
    },
    getChildren(row) {
      if (row) return row.children || [];
      const roots = (v.workspace.workspaceFolders || []).map(f => f.uri.fsPath);
      return groupChanges(api.repositories, roots).map(g =>
        item(g.name, g.key, 'folder', g.count + ' 个文件', g.parent, g.repos.map(r =>
          item(r.name, r.dir, 'repo', [r.count + ' 个文件', r.branch].filter(Boolean).join(' · '),
            r.dir, repositoryItems(api, r)))));
    }
  };
  context.subscriptions.push(events, api.onDidOpenRepository(sync), api.onDidCloseRepository(sync),
    v.workspace.onDidChangeWorkspaceFolders(sync),
    v.window.createTreeView('worktreeChanges.tree', {treeDataProvider:provider}),
    v.commands.registerCommand('worktreeChanges.expandAll', () => setExpansion(v.TreeItemCollapsibleState.Expanded)),
    v.commands.registerCommand('worktreeChanges.collapseAll', () => setExpansion(v.TreeItemCollapsibleState.Collapsed)),
    v.commands.registerCommand('worktreeChanges.refresh', async () => {
      const results = await Promise.allSettled(api.repositories.map(r => r.status()));
      const failed = results.filter(r => r.status === 'rejected');
      if (failed.length) v.window.showWarningMessage(failed.length + ' 个仓库刷新失败：' + failed[0].reason.message);
      sync();
    }),
    {dispose() { clearTimeout(timer); for (const listener of listeners.values()) listener.dispose(); }});
  sync();
  return provider;
}
module.exports = { activate };
