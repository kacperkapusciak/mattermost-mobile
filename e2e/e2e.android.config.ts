// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

/* eslint-disable no-process-env */

import {mobile} from '@e2e-dev/mobile';
import {defineConfig, defineService} from 'e2e';

import {androidWithServer} from './e2b/android.ts';
import {forward} from './e2b/forward.mjs';
import base from './e2e.config.ts';

// The same tests on Android 16 in E2B. Start the server first: npm run server:e2b
export default defineConfig({
    ...base,
    services: {
        server: defineService({
            async* start() {
                const server = await forward(process.env.SERVER_HOST, process.env.SERVER_TOKEN);
                yield {};
                server.closeAllConnections();
                server.close();
            },
        }),
    },
    targets: [
        {
            name: 'android',
            engine: mobile({platform: 'android', device: androidWithServer()}),
            app: {
                bundleId: 'com.mattermost.rnbeta',
                appPath: process.env.ANDROID_APP ?? '../android/app/build/outputs/apk/release/app-release.apk',
                permissions: {notifications: 'grant'},
            },
        },
    ],
});
