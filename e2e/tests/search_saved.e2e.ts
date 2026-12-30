// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';
import {expect} from 'e2e';

import {randomId} from './support/api.ts';
import {byId, dismissScheduledPostTooltip, goHome, leaveChannelScreen, logout, openChannel, openPostOptions, post, postMessage, startLoggedIn} from './support/app.ts';

test('MM-T4911_2 - should be able to display a saved message on saved messages screen', async ({app, device, screen}) => {
    const {channel} = await startLoggedIn({app, device, screen});

    await openChannel(screen, channel.name);
    await dismissScheduledPostTooltip(screen);
    const message = `Message ${randomId()}`;
    const {id} = await postMessage(screen, channel.id, message);
    await openPostOptions(screen, id);
    await byId(screen, 'post_options.Save_post.option').tap();
    await leaveChannelScreen(screen);

    await byId(screen, 'tab_bar.saved_messages.tab').tap();
    await expect(byId(screen, 'saved_messages.screen')).toBeVisible();
    await expect(post(screen, 'saved_messages', id)).toContainText(message);
    await goHome(screen);

    await logout(screen);
});
