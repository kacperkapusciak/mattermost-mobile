// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';
import {expect} from 'e2e';

import {randomId} from './support/api.ts';
import {alertButton, byId, dismissScheduledPostTooltip, expectPostText, leaveChannelScreen, logout, openChannel, openPostOptions, post, postMessage, startLoggedIn} from './support/app.ts';

test('MM-T4786_1 - should be able to post, edit, and delete a message', async ({app, device, screen}) => {
    const {channel} = await startLoggedIn({app, device, screen});

    await openChannel(screen, channel.name);
    await dismissScheduledPostTooltip(screen);
    const message = `Message ${randomId()}`;
    const {id} = await postMessage(screen, channel.id, message);

    // Edit
    await openPostOptions(screen, id);
    await byId(screen, 'post_options.edit_post.option').tap();
    await byId(screen, 'edit_post.message.input').fill(`${message} edit`);
    await byId(screen, 'edit_post.save.button').tap();
    await expect(byId(screen, 'edit_post.screen')).toBeHidden();
    await expectPostText(screen, 'channel', id, `${message} edit`);
    await expectPostText(screen, 'channel', id, 'Edited');

    // Delete
    await openPostOptions(screen, id);
    await byId(screen, 'post_options.delete_post.option').tap();
    await expect(screen.getByText('Delete Post', {visible: true})).toBeVisible();
    await expect(alertButton(screen, 'Cancel')).toBeVisible();
    await alertButton(screen, 'Delete').tap();
    await expect(post(screen, 'channel', id)).toBeHidden();
    await leaveChannelScreen(screen);

    await logout(screen);
});
