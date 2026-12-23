// deploy/receive.sh on a fake server: a test folder with a fake site.conf and a health server. The site user in the
// conf does not exist, so the pkill in receive.sh never touches a real process. Needs bash, tar and curl (the GitHub
// runner has all three).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

const RECEIVE = path.join(import.meta.dirname, '..', 'deploy', 'receive.sh');
let health, port, base;

// the health server runs in its own process: spawnSync blocks this one, and a server in here would never answer curl
before(async () => {
  health = spawn(process.execPath, ['-e', `require('node:http').createServer((q, r) => { r.writeHead(q.url === '/api/health' ? 200 : 404); r.end('ok'); }).listen(0, '127.0.0.1', function () { console.log(this.address().port); });`]);
  port = await new Promise((ready) => health.stdout.once('data', (d) => ready(Number(String(d).trim()))));
});
after(() => health.kill());

function setUp() {
  base = fs.mkdtempSync(path.join(os.tmpdir(), 'receive-'));
  fs.copyFileSync(RECEIVE, path.join(base, 'receive.sh'));
  fs.writeFileSync(path.join(base, 'site.conf'), `SITE=test\nSITE_USER=nobody-receive-test\nBASE=${base}\nPORT=${port}\nNAME="Test"\n`);
  fs.mkdirSync(path.join(base, 'app', 'server'), { recursive: true });
  fs.writeFileSync(path.join(base, 'app', 'server', 'server.mjs'), 'old');
  fs.mkdirSync(path.join(base, 'data'));
}

function pack({ symlink = false } = {}) {
  const src = path.join(base, 'src');
  fs.mkdirSync(path.join(src, 'server'), { recursive: true });
  fs.writeFileSync(path.join(src, 'server', 'server.mjs'), 'new');
  if (symlink) fs.symlinkSync('/etc/passwd', path.join(src, 'passwords'));
  return spawnSync('tar', ['czf', '-', '-C', src, '.']).stdout;
}

function receive(input, command = '') {
  const env = { ...process.env, SSH_ORIGINAL_COMMAND: command };
  if (!command) delete env.SSH_ORIGINAL_COMMAND;
  return spawnSync('bash', [path.join(base, 'receive.sh')], { input, env, encoding: 'buffer' });
}

const current = () => fs.readFileSync(path.join(base, 'app', 'server', 'server.mjs'), 'utf8');
const tearDown = () => fs.rmSync(base, { recursive: true, force: true });

test('a deploy swaps app/ and keeps the previous version', () => {
  setUp();
  try {
    const r = receive(pack());
    assert.equal(r.status, 0, r.stderr.toString());
    assert.equal(current(), 'new');
    assert.equal(fs.readFileSync(path.join(base, 'app.previous', 'server', 'server.mjs'), 'utf8'), 'old');
  } finally { tearDown(); }
});

test('an unknown command is refused and nothing changes', () => {
  setUp();
  try {
    const r = receive(pack(), 'cat /etc/passwd');
    assert.equal(r.status, 1);
    assert.equal(current(), 'old');
  } finally { tearDown(); }
});

test('a package with a symlink is refused and nothing changes', () => {
  setUp();
  try {
    const r = receive(pack({ symlink: true }));
    assert.equal(r.status, 1);
    assert.match(r.stdout.toString(), /symlink/);
    assert.equal(current(), 'old');
    assert.ok(!fs.existsSync(path.join(base, 'app.new')), 'the new version is not left behind');
  } finally { tearDown(); }
});
