const v = require('vscode');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const wait = ms => new Promise(r => setTimeout(r,ms));
async function until(fn) {
  for(let i=0;i<120;i++) {
    if(fn()) return;
    await wait(200);
  }
  throw Error('Timeout: '+fn);
}
exports.run = async () => {
  const roots = () => v.workspace.workspaceFolders.map(f => f.uri.fsPath);
  const initial = roots();
  const p = await v.extensions.getExtension('local-tools.worktree-changes').activate();
  await v.commands.executeCommand('worktreeChanges.tree.focus');
  const tree = () => p.getChildren();
  await until(() => tree().length === 2 && tree()[0].children.length === 2);
  console.log('TREE',JSON.stringify(tree().map(g=>[g.label,g.children.map(r=>r.label)])));
  assert.deepEqual(tree().map(g=>g.label),['feature','other']);
  assert.equal(tree()[0].description,'6 个文件');
  const { Expanded, Collapsed, None } = v.TreeItemCollapsibleState;
  function checkState(nodes, expected) {
    for (const node of nodes) {
      assert.equal(p.getTreeItem(node).collapsibleState, node.children ? expected : None);
      if (node.children) checkState(p.getChildren(node), expected);
    }
  }
  checkState(tree(), Collapsed);
  for (const action of ['expandAll','collapseAll','expandAll','expandAll']) {
    const previous = p.getTreeItem(tree()[0]).id;
    await v.commands.executeCommand('worktreeChanges.' + action);
    checkState(tree(), action === 'expandAll' ? Expanded : Collapsed);
    assert.notEqual(p.getTreeItem(tree()[0]).id, previous);
    await wait(300);
  }
  const rows = tree()[0].children[0].children;
  assert.deepEqual(rows.map(r=>r.label), ['src/shared', 'note.txt']);
  assert.equal(rows[0].description, '2 个文件');
  const [a,b] = rows[0].children;
  assert.deepEqual([a.label,b.label], ['a','b']);
  assert.equal(a.description, '1 个文件');
  assert.equal(a.children.length, 2);
  assert.equal(b.children[0].label, 'sample.txt');
  assert.notEqual(a.children[0].id,b.children[0].id);
  const open = async row => v.commands.executeCommand(row.command.command,...row.command.arguments);
  for (const f of a.children) {
    await open(f);
    await wait(350);
    const diff = v.window.tabGroups.activeTabGroup.activeTab.input;
    const read = async uri => (await v.workspace.openTextDocument(uri)).getText().trim();
    assert.deepEqual([await read(diff.original),await read(diff.modified)],f.description.includes('已暂存')?['base','staged']:['staged','edited']);
  }
  await open(tree()[1].children[0].children[0]);
  await until(()=>v.window.activeTextEditor?.document.fileName.endsWith('new.txt'));
  let changed = false;
  p.onDidChangeTreeData(()=>{changed = true;});
  fs.writeFileSync(initial[0]+'/api/file.txt','test');
  // Trigger an actual Git state change even if the test window lacks focus.
  const git = v.extensions.getExtension('vscode.git').exports.getAPI(1);
  const main = git.getRepository(v.Uri.file(initial[0]+'/api'));
  await main.add([initial[0]+'/api/file.txt']);
  await until(()=>changed && tree().length===3);
  await v.commands.executeCommand('worktreeChanges.refresh');
  assert.deepEqual(roots(),initial);
  console.log('WORKTREE_TEST_PASS');
};
