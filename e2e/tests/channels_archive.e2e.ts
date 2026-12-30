// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';
import {expect} from 'e2e';

import {addUserToChannel, createChannel} from './support/api.ts';
import {byId, dismissScheduledPostTooltip, expectChannelList, leaveChannelScreen, logout, openChannel, openChannelInfo, startLoggedIn} from './support/app.ts';

test('MM-T4774_6 - should be able to archive and leave a channel', async ({app, device, screen}) => {
    const {team, user} = await startLoggedIn({app, device, screen});

    const channel = await createChannel(team.id);
    await addUserToChannel(user.id, channel.id);
    await app.restart();
    await expectChannelList(screen);

    await openChannel(screen, channel.name);
    await dismissScheduledPostTooltip(screen);
    await openChannelInfo(screen);
    await byId(screen, 'channel_info.options.channel_settings.option').tap();
    await expect(byId(screen, 'channel_settings.screen')).toBeVisible();
    await byId(screen, 'channel_settings.archive_channel.option').tap();
    await expect(screen.getByText('Archive Public Channel', {visible: true})).toBeVisible();
    await expect(screen.getByRole('button', 'No', {visible: true, exact: true})).toBeVisible();
    await screen.getByRole('button', 'Yes', {visible: true, exact: true}).tap();
    await expect(byId(screen, 'channel_settings.screen')).toBeHidden();
    await byId(screen, 'close.channel_info.button').tap();
    await expect(byId(screen, 'channel_info.screen')).toBeHidden();
    await leaveChannelScreen(screen);

    await logout(screen);
});
