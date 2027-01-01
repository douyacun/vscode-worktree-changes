const test = require('node:test');
const assert = require('node:assert/strict');
const { posix, win32 } = require('node:path');
const { containsRepo } = require('../model');

for (const [paths, root] of [[posix, '/'], [win32, 'C:\\'], [win32, '\\\\server\\share\\']]) {
  test('workspace boundary ' + root, () => {
    const project = paths.join(root, '开发 项目');
    const repo = paths.join(project, '..task', 'api');
    assert.ok(containsRepo(root, repo, paths));
    assert.ok(containsRepo(project, project, paths));
    assert.ok(containsRepo(project, repo, paths));
    assert.ok(!containsRepo(project, project + '-backup', paths));
    assert.ok(!containsRepo(project, root, paths));
  });
}
test('Windows drive and case handling', () => {
  assert.ok(containsRepo('C:\\Work', 'c:\\work\\api', win32));
  assert.ok(!containsRepo('C:\\', 'D:\\api', win32));
});
