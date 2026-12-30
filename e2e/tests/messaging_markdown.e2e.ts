// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';
import {expect} from 'e2e';

import {randomId} from './support/api.ts';
import {dismissScheduledPostTooltip, leaveChannelScreen, logout, openChannel, post, postMessage, startLoggedIn} from './support/app.ts';

test('MM-T4786_7 - should be able to post a message with markdown', async ({app, device, screen}) => {
    const {channel} = await startLoggedIn({app, device, screen});

    await openChannel(screen, channel.name);
    await dismissScheduledPostTooltip(screen);
    const message = `Message ${randomId()}`;
    const {id} = await postMessage(screen, channel.id, `#### ${message}`);
    await expect(post(screen, 'channel', id).getByTestId('markdown_heading')).toBeVisible();
    await expect(post(screen, 'channel', id).getByText(message, {exact: true})).toBeVisible();
    await leaveChannelScreen(screen);

    await logout(screen);
});
