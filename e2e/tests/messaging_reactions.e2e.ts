// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';
import {expect} from 'e2e';

import {byId, dismissScheduledPostTooltip, leaveChannelScreen, logout, openChannel, openPostOptions, post, postMessage, startLoggedIn} from './support/app.ts';

test('MM-T4786_3 - should be able to include emojis in a message and add reaction to a message', async ({app, device, screen}) => {
    const {channel} = await startLoggedIn({app, device, screen});

    await openChannel(screen, channel.name);
    await dismissScheduledPostTooltip(screen);
    const {id} = await postMessage(screen, channel.id, 'The quick brown fox :fox_face: jumps over the lazy dog :dog:');
    await expect(post(screen, 'channel', id)).toContainText('The quick brown fox 🦊 jumps over the lazy dog 🐶');

    await openPostOptions(screen, id);
    await byId(screen, 'post_options.reaction_bar.pick_reaction.button').tap();
    await byId(screen, 'skin_selector.tooltip.close.button').tap();
    const search = byId(screen, 'emoji_picker.search_bar.search.input');
    await search.fill('clown_face');
    await search.press('Enter');
    await screen.getByText('🤡', {visible: true}).tap();
    await expect(post(screen, 'channel', id).getByText('🤡')).toBeVisible();
    await leaveChannelScreen(screen);

    await logout(screen);
});
