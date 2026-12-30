// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';
import {expect} from 'e2e';

import {byId, dismissScheduledPostTooltip, goHome, leaveChannelScreen, logout, openChannel, post, postMessage, startLoggedIn} from './support/app.ts';

test('MM-T4911_1 - should be able to display a recent mention on recent mentions screen', async ({app, device, screen}) => {
    const {channel, user} = await startLoggedIn({app, device, screen});

    await openChannel(screen, channel.name);
    await dismissScheduledPostTooltip(screen);
    const {id} = await postMessage(screen, channel.id, `@${user.username}`);
    await leaveChannelScreen(screen);

    await byId(screen, 'tab_bar.mentions.tab').tap();
    await expect(byId(screen, 'recent_mentions.screen')).toBeVisible();
    await expect(post(screen, 'recent_mentions', id)).toContainText(`@${user.username}`);
    await goHome(screen);

    await logout(screen);
});
