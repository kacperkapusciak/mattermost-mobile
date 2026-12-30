// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';

import {SERVER_URL, addUserToChannel, createChannel, createPost, randomId} from './support/api.ts';
import {dismissScheduledPostTooltip, expectPostText, leaveChannelScreen, logout, openChannel, postMessage, startLoggedIn} from './support/app.ts';

test('MM-T4786_6 - should be able to post labeled permalink and labeled channel link', async ({app, device, screen}) => {
    const {channel, team, user} = await startLoggedIn({app, device, screen});

    const target = await createChannel(team.id);
    await addUserToChannel(user.id, target.id);
    const targetPost = await createPost(target.id, `Message ${randomId()}`);
    await openChannel(screen, channel.name);
    await dismissScheduledPostTooltip(screen);

    const permalinkLabel = `permalink-${randomId()}`;
    const channelLinkLabel = `channel-link-${randomId()}`;
    const permalink = `[${permalinkLabel}](/${team.name}/pl/${targetPost.id})`;
    const channelLink = `[${channelLinkLabel}](${SERVER_URL}/${team.name}/channels/${target.name})`;
    const {id} = await postMessage(screen, channel.id, `Message ${permalink} ${channelLink}`);
    await expectPostText(screen, 'channel', id, `Message ${permalinkLabel} ${channelLinkLabel}`);
    await leaveChannelScreen(screen);

    await logout(screen);
});
