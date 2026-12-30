// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';

import {byId, dismissScheduledPostTooltip, expectPostText, leaveChannelScreen, logout, openChannel, openPostOptions, postMessage, startLoggedIn} from './support/app.ts';

test('MM-T4786_3 - should be able to include emojis in a message and add reaction to a message', async ({app, device, screen}) => {
    const {channel} = await startLoggedIn({app, device, screen});

    await openChannel(screen, channel.name);
    await dismissScheduledPostTooltip(screen);
    const {id} = await postMessage(screen, channel.id, 'The quick brown fox :fox_face: jumps over the lazy dog :dog:');
    await expectPostText(screen, 'channel', id, 'The quick brown fox 🦊 jumps over the lazy dog 🐶');

    await openPostOptions(screen, id);
    await byId(screen, 'post_options.reaction_bar.pick_reaction.button').tap();
    await byId(screen, 'skin_selector.tooltip.close.button').tap();
    const search = byId(screen, 'emoji_picker.search_bar.search.input');
    await search.fill('clown_face');
    await search.press('Enter');
    await byId(screen, 'emoji_picker.search_result.clown_face').tap();
    await expectPostText(screen, 'channel', id, '🤡');
    await leaveChannelScreen(screen);

    await logout(screen);
});
