/* ==========================================================================
   server.mjs — the site over real HTTP, the way GitHub Pages serves it.
   python3's http.server is used on purpose: no dependency, and it resolves
   root-absolute paths exactly like a static host does.
   ========================================================================== */

import { spawn } from 'node:child_process';
import net from 'node:net';

export function delay(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

export function freePort() {
    return new Promise(function (resolve, reject) {
        const probe = net.createServer();
        probe.on('error', reject);
        probe.listen(0, '127.0.0.1', function () {
            const port = probe.address().port;
            probe.close(function () { resolve(port); });
        });
    });
}

export async function startServer(root, options = {}) {
    const port = options.port || await freePort();
    const base = 'http://127.0.0.1:' + port;

    const proc = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], {
        cwd: root,
        stdio: 'ignore'
    });

    let stopped = false;
    function stop() {
        if (stopped) return;
        stopped = true;
        try { proc.kill('SIGTERM'); } catch (error) { /* already gone */ }
    }

    const deadline = Date.now() + 10000;
    while (Date.now() < deadline) {
        if (proc.exitCode !== null) {
            throw new Error('static server exited with code ' + proc.exitCode);
        }
        try {
            const response = await fetch(base + '/robots.txt');
            // Drain the body: an undici response left unconsumed can assert
            // when the static server is stopped at the end of a suite.
            await response.arrayBuffer().catch(function () {});
            if (response.ok) return { base: base, port: port, stop: stop };
        } catch (error) { /* not up yet */ }
        await delay(100);
    }

    stop();
    throw new Error('static server did not answer on ' + base);
}
