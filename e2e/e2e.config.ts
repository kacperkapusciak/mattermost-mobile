// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

/* eslint-disable no-process-env */

import {mobile} from '@e2e-dev/mobile';

import type {E2EConfig} from 'e2e';

// Ported from ../detox. Same Release build and bundle id the Detox `ios.release` app uses.
export default {
    tests: ['tests/**/*.e2e.ts'],
    targets: [
        {
            name: 'ios',
            engine: mobile({platform: 'ios', device: process.env.IOS_DEVICE ?? 'mm-e2e-smoke'}),
            app: {
                bundleId: 'com.mattermost.rnbeta',
                appPath: process.env.IOS_APP ?? '../ios/Build/Products/Release-iphonesimulator/Mattermost.app',
            },
        },
    ],
    workers: 1,
    timeout: 180_000,
    assertionTimeout: 15_000,
} satisfies E2EConfig;
