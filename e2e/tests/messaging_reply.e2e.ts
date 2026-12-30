// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';
import {expect} from 'e2e';

import {randomId} from './support/api.ts';
import {byId, dismissScheduledPostTooltip, goBack, leaveChannelScreen, logout, openChannel, post, postMessage, startLoggedIn} from './support/app.ts';

test('MM-T4786_2 - should be able to reply to a message', async ({app, device, screen}) => {
    const {channel} = await startLoggedIn({app, device, screen});

    await openChannel(screen, channel.name);
    await dismissScheduledPostTooltip(screen);
    const message = `Message ${randomId()}`;
    const {id} = await postMessage(screen, channel.id, message);
    await post(screen, 'channel', id).tap();
    await expect(byId(screen, 'thread.screen')).toBeVisible();
    await expect(byId(screen, 'thread.post_list.thread_overview')).toBeHidden();

    await postMessage(screen, channel.id, `${message} reply`, 'thread');
    await expect(byId(screen, 'thread.post_list.thread_overview')).toBeVisible();

    await goBack(screen, 'thread.screen');
    await leaveChannelScreen(screen);

    await logout(screen);
});
