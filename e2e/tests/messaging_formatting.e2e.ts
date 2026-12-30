// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';
import {expect} from 'e2e';

import {addUserToChannel, createChannel} from './support/api.ts';
import {dismissScheduledPostTooltip, leaveChannelScreen, logout, openChannel, post, postMessage, startLoggedIn} from './support/app.ts';

test('MM-T4786_5 - should be able to post a message with at-mention and channel mention', async ({app, device, screen}) => {
    const {channel, team, user} = await startLoggedIn({app, device, screen});

    const target = await createChannel(team.id);
    await addUserToChannel(user.id, target.id);
    await openChannel(screen, channel.name);
    await dismissScheduledPostTooltip(screen);

    const {id} = await postMessage(screen, channel.id, `Message @${user.username} ~${target.name}`);
    await expect(post(screen, 'channel', id)).toContainText(`Message @${user.username} ~${target.display_name}`);
    await leaveChannelScreen(screen);

    await logout(screen);
});
