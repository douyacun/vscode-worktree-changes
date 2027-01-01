const v = require('vscode');
const path = require('node:path');
const { groupChanges } = require('./model');

const changeLabels = {
  conflict: v.l10n.t('Conflict'),
  staged: v.l10n.t('Staged'),
  unstaged: v.l10n.t('Unstaged'),
  untracked: v.l10n.t('Untracked')
};

function item(label, id, icon, description, tooltip, children) {
  const row = new v.TreeItem(label, children ? v.TreeItemCollapsibleState.Collapsed : v.TreeItemCollapsibleState.None);
  row.id = id;
  row.iconPath = new v.ThemeIcon(icon);
  row.description = description;
  row.tooltip = tooltip;
  row.children = children;
  return row;
}

function fileCount(n) {
  return n === 1 ? v.l10n.t('1 file') : v.l10n.t('{0} files', n);
}

function fileItem(api, f) {
  const label = changeLabels[f.kind];
  const { uri, originalUri, status } = f.change;
  const statusCode = ['M','A','D','R','C','M','D','U','I','A','T'][status] || '!';
  const row = item(path.basename(f.file), JSON.stringify([f.file,f.kind]), 'file',
    statusCode + ' · ' + label, f.file);
  row.resourceUri = uri;
  // URI-only native lookup prefers the working copy when a file has both changes.
  if (f.split && status === 5) {
    row.command = {command:'vscode.diff', title:v.l10n.t('Show unstaged changes'),
      arguments:[api.toGitUri(uri, ''), uri, v.l10n.t('{0} ({1})', f.relative, label)]};
  } else if (f.kind === 'staged' && [0,3,4].includes(status)) {
    row.command = {command:'vscode.diff', title:v.l10n.t('Show staged changes'),
      arguments:[api.toGitUri(originalUri, 'HEAD'), api.toGitUri(uri, ''), v.l10n.t('{0} ({1})', f.relative, label)]};
  } else if (f.kind === 'staged' && status === 1) {
    row.command = {command:'vscode.open', title:v.l10n.t('Open staged version'), arguments:[api.toGitUri(uri, '')]};
  } else {
    row.command = {command:'git.openChange', title:v.l10n.t('View changes'), arguments:[uri]};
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
        fileCount(child.paths.size), dir, children(child, dir));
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
      return groupChanges(api.repositories, roots, v.l10n.t('Main repositories')).map(g =>
        item(g.name, g.key, 'folder', fileCount(g.count), g.parent, g.repos.map(r =>
          item(r.name, r.dir, 'repo', [fileCount(r.count), r.branch].filter(Boolean).join(' · '),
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
      if (failed.length) {
        const reason = String(failed[0].reason?.message ?? failed[0].reason);
        v.window.showWarningMessage(failed.length === 1
          ? v.l10n.t('Could not refresh one repository: {0}', reason)
          : v.l10n.t('Could not refresh {0} repositories: {1}', failed.length, reason));
      }
      sync();
    }),
    {dispose() { clearTimeout(timer); for (const listener of listeners.values()) listener.dispose(); }});
  sync();
  return provider;
}
module.exports = { activate };
