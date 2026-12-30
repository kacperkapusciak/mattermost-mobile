// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {test} from '@e2e-dev/mobile';
import {expect} from 'e2e';

import {apiInit} from './support/api.ts';
import {SERVER_NAME, byId, connectToServer, login, logout, start} from './support/app.ts';

test('MM-T4675_1 - should be able to connect to a server, log in, and show channel list screen', async ({app, device, screen}) => {
    await start({app, device});
    await connectToServer({device, screen});
    const {team, user} = await apiInit();
    await login({device, screen}, user);

    await expect(byId(screen, 'channel_list_header.team_display_name')).toHaveText(team.display_name);
    await expect(byId(screen, 'channel_list_header.server_display_name')).toHaveText(SERVER_NAME);

    await logout(screen);
});
