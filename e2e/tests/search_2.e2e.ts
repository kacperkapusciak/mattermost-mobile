// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';
import {expect} from 'e2e';

import {randomId, waitForPostPinned} from './support/api.ts';
import {byId, dismissScheduledPostTooltip, expectPostText, leaveChannelScreen, logout, openChannel, openChannelInfo, openPostOptions, postMessage, startLoggedIn} from './support/app.ts';

test('MM-T4911_3 - should be able to display a pinned message on pinned messages screen', async ({app, device, screen}) => {
    const {channel} = await startLoggedIn({app, device, screen});

    await openChannel(screen, channel.name);
    await dismissScheduledPostTooltip(screen);
    const message = `Message ${randomId()}`;
    const {id} = await postMessage(screen, channel.id, message);
    await openPostOptions(screen, id);
    await byId(screen, 'post_options.pin_post.option').tap();
    await waitForPostPinned(id);

    await openChannelInfo(screen);
    const pinned = byId(screen, 'channel_info.options.pinned_messages.option');
    await screen.scrollUntilVisible(pinned);
    await pinned.tap();
    await expect(byId(screen, 'pinned_messages.screen')).toBeVisible();
    await expectPostText(screen, 'pinned_messages', id, message);

    await byId(screen, 'BackButton').or(screen.getByRole('button', 'Navigate up', {visible: true})).tap();
    await byId(screen, 'close.channel_info.button').tap();
    await expect(byId(screen, 'channel_info.screen')).toBeHidden();
    await leaveChannelScreen(screen);

    await logout(screen);
});
