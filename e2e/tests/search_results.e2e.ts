// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';
import {expect} from 'e2e';

import {randomId, waitForPostInSearch} from './support/api.ts';
import {byId, dismissScheduledPostTooltip, goHome, leaveChannelScreen, logout, openChannel, post, postMessage, startLoggedIn} from './support/app.ts';

test('MM-T4911_4 - should be able to search for a message and display on search results screen', async ({app, device, screen}) => {
    const {channel} = await startLoggedIn({app, device, screen});

    await openChannel(screen, channel.name);
    await dismissScheduledPostTooltip(screen);
    const searchTerm = randomId();
    const message = `Message ${searchTerm}`;
    const {id} = await postMessage(screen, channel.id, message);
    await waitForPostInSearch(searchTerm, id);
    await leaveChannelScreen(screen);

    await byId(screen, 'tab_bar.search.tab').tap();
    await expect(byId(screen, 'search_messages.screen')).toBeVisible();
    const search = byId(screen, 'navigation.header.search_bar.search.input');
    await search.pressSequentially(searchTerm);
    await search.press('Enter');
    await expect(post(screen, 'search_results', id)).toContainText(message);

    // Clear the search and remove it from the recent ones
    await byId(screen, 'navigation.header.search_bar.search.clear.button').tap();
    await byId(screen, `search.recent_item.${searchTerm}.remove.button`).tap();
    await goHome(screen);

    await logout(screen);
});
