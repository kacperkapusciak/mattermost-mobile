// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';

import {randomId} from './support/api.ts';
import {dismissScheduledPostTooltip, leaveChannelScreen, logout, openChannel, postMessage, startLoggedIn} from './support/app.ts';

test('MM-T4774_3 - should be able to post a message in a channel', async ({app, device, screen}) => {
    const {channel} = await startLoggedIn({app, device, screen});

    await openChannel(screen, channel.name);
    await dismissScheduledPostTooltip(screen);
    await postMessage(screen, channel.id, `Message ${randomId()}`);
    await leaveChannelScreen(screen);

    await logout(screen);
});
