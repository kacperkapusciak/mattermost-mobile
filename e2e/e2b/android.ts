// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {readFileSync} from 'node:fs';

import {e2b} from '@e2e-dev/e2b';
import {Sandbox} from 'e2b';

import {PORT} from './forward.mjs';

import type {DeviceProvider} from '@e2e-dev/mobile';

// The sandbox's own 720x1280 screen is shorter than any phone Mattermost tests on. This is a Pixel's, in dp.
const SCREEN = 'adb -s 127.0.0.1:5555 shell "wm size 720x1616 && wm density 280"';

export function androidWithServer(): DeviceProvider {
    const provider = e2b();
    return {
        ...provider,
        async acquire(request) {
            const lease = await provider.acquire(request);
            try {
                const {E2B_API_KEY: apiKey, SERVER_HOST = '', SERVER_TOKEN = ''} = request.env;
                const sandbox = await Sandbox.connect(lease.id, {apiKey, timeoutMs: 60 * 60_000});
                await sandbox.commands.run(SCREEN);
                await sandbox.files.write('/tmp/forward.mjs', readFileSync(new URL('forward.mjs', import.meta.url), 'utf8'));
                await sandbox.commands.run('exec node /tmp/forward.mjs', {background: true, timeoutMs: 0, envs: {SERVER_HOST, SERVER_TOKEN}});
                await sandbox.commands.run(`until curl -fs localhost:${PORT}/api/v4/system/ping; do sleep 0.5; done && adb -s 127.0.0.1:5555 reverse tcp:${PORT} tcp:${PORT}`, {timeoutMs: 30_000});
            } catch (error) {
                await provider.release(lease, {...request, signal: AbortSignal.timeout(30_000)});
                throw error;
            }
            return lease;
        },
    };
}
