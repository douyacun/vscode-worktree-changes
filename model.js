const path = require('node:path');

function changes(repo) {
  const { mergeChanges, indexChanges, workingTreeChanges, untrackedChanges } = repo.state;
  const staged = new Set(indexChanges.map(c => c.uri.fsPath));
  const files = [];
  for (const [kind, list] of [
    ['conflict', mergeChanges], ['staged', indexChanges],
    ['unstaged', workingTreeChanges], ['untracked', untrackedChanges]
  ]) {
    for (const change of list) {
      const file = change.uri.fsPath;
      files.push({
        change, file, kind: change.status === 7 ? 'untracked' : kind,
        split: kind === 'unstaged' && staged.has(file),
        relative: path.relative(repo.rootUri.fsPath, file)
      });
    }
  }
  return files;
}

// macOS Git resolves /var to /private/var for linked worktrees.
function canonical(dir) {
  try { return require('node:fs').realpathSync.native(dir); }
  catch { return dir; }
}

function containsRepo(root, dir, paths = path) {
  const relative = paths.relative(root, dir);
  return relative !== '..' && !relative.startsWith('..' + paths.sep) && !paths.isAbsolute(relative);
}

function groupChanges(repos, roots, mainLabel) {
  const groups = new Map();
  const ordered = roots.map(canonical).sort((a,b) => b.length - a.length);
  for (const repo of repos) {
    const dir = canonical(repo.rootUri.fsPath);
    const root = ordered.find(r => containsRepo(r, dir));
    if (!root) continue;
    const files = changes(repo);
    if (!files.length) continue;
    const parent = dir === root ? root : path.dirname(dir);
    const label = path.relative(root, parent) || mainLabel;
    const key = JSON.stringify([root,parent]);
    if (!groups.has(key)) groups.set(key, {
      key, parent, name: roots.length > 1 ? path.basename(root) + ' / ' + label : label,
      count: 0, repos: []
    });
    const group = groups.get(key);
    const count = new Set(files.map(f => f.file)).size;
    group.count += count;
    group.repos.push({ dir, name: path.basename(dir), branch: repo.state.HEAD?.name, files, count });
  }
  const compare = (a,b) => a.name.localeCompare(b.name);
  for (const group of groups.values()) group.repos.sort(compare);
  return [...groups.values()].sort(compare);
}
module.exports = { groupChanges, containsRepo };
