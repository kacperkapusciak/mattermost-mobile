// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';
import {expect} from 'e2e';

import {createChannel} from './support/api.ts';
import {byId, dismissScheduledPostTooltip, expectChannel, focus, leaveChannelScreen, logout, openChannel, startLoggedIn} from './support/app.ts';

test('MM-T4774_1 - should be able to join a new channel and switch to an existing channel', async ({app, device, screen}) => {
    const {channel, team} = await startLoggedIn({app, device, screen});

    // Join a channel an admin created
    const newChannel = await createChannel(team.id);
    await byId(screen, 'channel_list_header.plus.button').tap();
    await byId(screen, 'plus_menu_item.browse_channels').tap();
    const search = byId(screen, 'browse_channels.search_bar.search.input');
    await focus(search);
    await search.fill(newChannel.name);
    await search.press('Enter');
    await byId(screen, `browse_channels.custom_list.channel_item.${newChannel.name}`).tap();
    await dismissScheduledPostTooltip(screen);
    await expectChannel(screen, newChannel.display_name);
    await expect(byId(screen, 'channel_post_list.intro.display_name')).toHaveText(newChannel.display_name);

    // Switch to an existing channel
    await leaveChannelScreen(screen);
    await openChannel(screen, channel.name);
    await expectChannel(screen, channel.display_name);
    await leaveChannelScreen(screen);

    await logout(screen);
});
