// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';
import {expect} from 'e2e';

import {randomId} from './support/api.ts';
import {byId, dismissScheduledPostTooltip, expectChannelList, goBack, leaveChannelScreen, logout, openChannel, openPostOptions, openThread, openThreadOptions, post, postMessage, startLoggedIn, tapUntil} from './support/app.ts';

test('MM-T4811_2 - should be able to save/unsave a thread and open a thread in channel', async ({app, device, screen}) => {
    const {channel} = await startLoggedIn({app, device, screen});

    await openChannel(screen, channel.name);
    await dismissScheduledPostTooltip(screen);

    // Create a thread
    const message = `Message ${randomId()}`;
    const {id} = await postMessage(screen, channel.id, message);
    await openPostOptions(screen, id);
    await byId(screen, 'post_options.reply_post.option').tap();
    await postMessage(screen, channel.id, `${message} reply`, 'thread');
    await goBack(screen, 'thread.screen');
    await leaveChannelScreen(screen);

    // Save it
    await byId(screen, 'channel_list.threads.button').tap();
    await openThreadOptions(screen, id);
    await byId(screen, 'post_options.Save_post.option').tap();
    await openThread(screen, id);
    await expect(byId(screen, 'thread.post_list.thread_overview.unsave.button').first()).toBeVisible();
    await goBack(screen, 'thread.screen');

    // Unsave it
    await openThreadOptions(screen, id);
    await byId(screen, 'post_options.Unsave_post.option').tap();
    await openThread(screen, id);
    await expect(byId(screen, 'thread.post_list.thread_overview.save.button').first()).toBeVisible();
    await goBack(screen, 'thread.screen');

    // Open it in the channel
    await openThreadOptions(screen, id);
    await byId(screen, 'thread_options.open_in_channel.option').tap();
    await tapUntil(byId(screen, 'permalink.jump_to_recent_messages.button'), () => byId(screen, 'channel.screen').isVisible());
    await expect(byId(screen, 'channel.screen')).toBeVisible();
    await expect(post(screen, 'channel', id)).toContainText(message);
    await goBack(screen, 'channel.screen');
    await goBack(screen, 'global_threads.screen');
    await expectChannelList(screen);

    await logout(screen);
});
