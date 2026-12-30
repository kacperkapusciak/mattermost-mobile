// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';
import {expect} from 'e2e';

import {addUserToTeam, createUser, randomId} from './support/api.ts';
import {byId, dismissScheduledPostTooltip, expectChannel, focus, leaveChannelScreen, logout, startLoggedIn} from './support/app.ts';

test('MM-T4774_2 - should be able to create a channel and create a direct message', async ({app, device, screen}) => {
    const {team} = await startLoggedIn({app, device, screen});

    // Create a channel
    const displayName = `Channel ${randomId()}`;
    await byId(screen, 'channel_list_header.plus.button').tap();
    await byId(screen, 'plus_menu_item.create_new_channel').tap();
    const nameInput = byId(screen, 'channel_info_form.display_name.input');
    await focus(nameInput);
    await nameInput.pressSequentially(displayName);
    await byId(screen, 'create_or_edit_channel.create.button').tap();
    await dismissScheduledPostTooltip(screen);
    await expectChannel(screen, displayName);
    await expect(byId(screen, 'channel_post_list.intro.display_name')).toHaveText(displayName);

    // Open a direct message with a new user
    const newUser = await createUser();
    await addUserToTeam(newUser.id, team.id);
    await leaveChannelScreen(screen);
    await byId(screen, 'channel_list_header.plus.button').tap();
    await byId(screen, 'plus_menu_item.open_direct_message').tap();
    await byId(screen, 'tutorial_swipe_left').tap();
    const search = byId(screen, 'create_direct_message.search_bar.search.input');
    await focus(search);
    await search.fill(newUser.username);
    await search.press('Enter');
    await byId(screen, `create_direct_message.user_list.user_item.${newUser.id}.${newUser.id}`).tap();
    await byId(screen, 'create_direct_message.start.button').tap();
    await expectChannel(screen, newUser.username);
    await expect(byId(screen, 'channel_post_list.intro.display_name')).toHaveText(newUser.username);
    await leaveChannelScreen(screen);

    await logout(screen);
});
