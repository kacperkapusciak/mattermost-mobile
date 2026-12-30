// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';
import {expect} from 'e2e';

import {randomId} from './support/api.ts';
import {byId, dismissScheduledPostTooltip, expectChannelList, goBack, leaveChannelScreen, logout, openChannel, openPostOptions, openThread, openThreadOptions, postMessage, startLoggedIn} from './support/app.ts';

test('MM-T4811_1 - should be able to create a thread, follow/unfollow a thread, mark a thread as read/unread, and reply to thread', async ({app, device, screen}) => {
    const {channel} = await startLoggedIn({app, device, screen});

    await openChannel(screen, channel.name);
    await dismissScheduledPostTooltip(screen);

    // Create a thread
    const message = `Message ${randomId()}`;
    const {id} = await postMessage(screen, channel.id, message);
    await openPostOptions(screen, id);
    await byId(screen, 'post_options.reply_post.option').tap();
    await postMessage(screen, channel.id, `${message} reply`, 'thread');

    // Unfollow, then follow again
    await byId(screen, 'thread.following_thread.button').tap();
    await byId(screen, 'thread.follow_thread.button').tap();
    await expect(byId(screen, 'thread.following_thread.button')).toBeVisible();
    await goBack(screen, 'thread.screen');
    await leaveChannelScreen(screen);

    // Mark as unread
    const thread = `global_threads.threads_list.thread_item.${id}`;
    await byId(screen, 'channel_list.threads.button').tap();
    await byId(screen, 'global_threads.threads_list.header.all.button').tap();
    await openThreadOptions(screen, id);
    await byId(screen, 'thread_options.mark_as_unread.option').tap();
    await expect(byId(screen, `${thread}.unread_dot.badge`)).toBeVisible();
    await expect(byId(screen, `${thread}.footer.unread_replies`)).toHaveText('1 new reply');
    await byId(screen, 'global_threads.threads_list.header.unreads.button').tap();
    await expect(byId(screen, thread)).toBeVisible();

    // Mark as read
    await openThreadOptions(screen, id);
    await byId(screen, 'thread_options.mark_as_read.option').tap();
    await expect(byId(screen, thread)).toBeHidden();

    // Reply again from all threads
    await byId(screen, 'global_threads.threads_list.header.all.button').tap();
    await openThread(screen, id);
    await postMessage(screen, channel.id, `${message} new reply`, 'thread');
    await goBack(screen, 'thread.screen');
    await goBack(screen, 'global_threads.screen');
    await expectChannelList(screen);

    await logout(screen);
});
