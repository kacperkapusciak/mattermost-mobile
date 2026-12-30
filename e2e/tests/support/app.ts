// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {execFileSync} from 'node:child_process';
import {existsSync, readdirSync, rmSync} from 'node:fs';
import {join} from 'node:path';

import {expect, type Locator, type Screen, type TestFixtures} from 'e2e';

import {apiInit, findPost, SERVER_URL} from './api.ts';

import type {MobileFixtures} from '@e2e-dev/mobile';

type App = TestFixtures['app'];
type Device = MobileFixtures['device'];
type User = {email: string; password: string};
type Fixtures = {app: App; device: Device; screen: Screen};

const BUNDLE_ID = 'com.mattermost.rnbeta';
const APP_GROUP = 'group.com.mattermost.rnbeta';
export const SERVER_NAME = 'Server 1';

export const byId = (screen: Screen, id: string | RegExp) => screen.getByTestId(id, {visible: true});

// Android shows alert buttons in capitals.
export const alertButton = (screen: Screen, name: string) =>
    screen.getByRole('button', new RegExp(`^${name}$`, 'i'), {visible: true});

// iOS drops a tap while a screen, alert or sheet is still moving, though the target is already visible.
export async function tapUntil(target: Locator, outcome: () => Promise<boolean>): Promise<void> {
    await expect(async () => {
        if (!(await outcome())) {
            await target.tap({timeout: 2_000});
        }
        await expect.poll(outcome, {timeout: 2_000}).toBe(true);
    }).toPass({timeout: 20_000});
}

// For a field on a screen or sheet that is still arriving
export async function focus(field: Locator): Promise<void> {
    await expect(async () => {
        await field.tap({timeout: 2_000});
        await expect(field).toBeFocused({timeout: 1_000});
    }).toPass({timeout: 20_000});
}

// On iOS the database and session live in the app group and the keychain, which app.clearState() leaves alone.
function clearAppGroup(deviceId: string): void {
    try {
        execFileSync('xcrun', ['simctl', 'terminate', deviceId, BUNDLE_ID], {stdio: 'pipe'});
    } catch {
        // The app was not running.
    }
    const group = execFileSync('xcrun', ['simctl', 'get_app_container', deviceId, BUNDLE_ID, APP_GROUP], {encoding: 'utf8'}).trim();
    if (existsSync(group)) {
        for (const entry of readdirSync(group)) {
            if (entry !== '.com.apple.mobile_container_manager.metadata.plist') {
                rmSync(join(group, entry), {recursive: true, force: true});
            }
        }
    }
}

export async function start({app, device}: {app: App; device: Device}): Promise<void> {
    const {deviceId, platform} = device.unstable_raw;
    if (platform === 'ios') {
        clearAppGroup(deviceId);
        await device.clearKeychain();
    }
    await app.clearState();
    await app.open();
}

// On Android the keyboard moves the form and covers the button under it.
async function hideAndroidKeyboard(device: Device): Promise<void> {
    if (device.unstable_raw.platform === 'android') {
        await device.dismissKeyboard();
    }
}

export async function connectToServer({device, screen}: {device: Device; screen: Screen}): Promise<void> {
    await byId(screen, 'server_form.server_url.input').fill(SERVER_URL, {timeout: 30_000});
    await hideAndroidKeyboard(device);
    await byId(screen, 'server_form.server_display_name.input').fill(SERVER_NAME);
    await hideAndroidKeyboard(device);
    await byId(screen, 'server_form.connect.button').tap();
    await expect(byId(screen, 'login_form.username.input')).toBeVisible({timeout: 30_000});
    await dismissNotificationsAlert(screen);
}

// The app raises this 1 second after the login form, but only once iOS has given it a push token.
async function dismissNotificationsAlert(screen: Screen): Promise<void> {
    const okay = alertButton(screen, 'Okay');
    try {
        await okay.waitFor({timeout: 2_000});
    } catch {
        return;
    }
    await tapUntil(okay, () => okay.isHidden());
}

export async function login({device, screen}: {device: Device; screen: Screen}, user: User): Promise<void> {
    await byId(screen, 'login_form.username.input').fill(user.email);
    await byId(screen, 'login_form.password.input').fill(user.password);
    await byId(screen, 'login_options.description.enter_credentials').tap();
    await hideAndroidKeyboard(device);
    await byId(screen, 'login_form.signin.button').tap();
    await expectChannelList(screen, 30_000);
}

export async function startLoggedIn({app, device, screen}: Fixtures) {
    const init = await apiInit();
    await start({app, device});
    await connectToServer({device, screen});
    await login({device, screen}, init.user);
    return init;
}

export async function expectChannelList(screen: Screen, timeout?: number): Promise<void> {
    await expect(byId(screen, 'channel_list.screen')).toBeVisible({timeout});
    await expect(byId(screen, 'channel_list.flat_list')).toBeVisible({timeout});
}

export async function logout(screen: Screen): Promise<void> {
    await byId(screen, 'tab_bar.home.tab').tap();
    await byId(screen, 'tab_bar.account.tab').tap();
    await byId(screen, 'account.logout.option').tap();
    await alertButton(screen, 'Log out').last().tap();
    await expect(byId(screen, 'account.screen')).toBeHidden();
}

// Leaves `from` with the header's back button.
export async function goBack(screen: Screen, from: string): Promise<void> {
    const left = byId(screen, from);
    await tapUntil(byId(screen, 'navigation.header.back').last(), () => left.isHidden());
}

export async function goHome(screen: Screen): Promise<void> {
    await byId(screen, 'tab_bar.home.tab').tap();
    await expectChannelList(screen);
}

// A new user sees this once, on the first channel they open. On Android it hides the channel until it closes.
export async function dismissScheduledPostTooltip(screen: Screen): Promise<void> {
    await byId(screen, 'scheduled_post.tooltip.close.button').tap();
    await expect(byId(screen, 'channel.screen')).toBeVisible();
}

export async function expectChannel(screen: Screen, displayName: string): Promise<void> {
    await expect(byId(screen, 'channel.screen')).toBeVisible();
    await expect(byId(screen, 'navigation.header.title')).toHaveText(displayName);
}

export async function openChannel(screen: Screen, name: string): Promise<void> {
    await byId(screen, `channel_list.category.channels.channel_item.${name}.display_name`).tap();
}

export async function leaveChannelScreen(screen: Screen): Promise<void> {
    await goBack(screen, 'channel.screen');
    await expectChannelList(screen);
}

export const post = (screen: Screen, list: string, postId: string) =>
    byId(screen, `${list}.post_list.post.${postId}`);

// iOS can put a post's text on the post itself, Android puts it on an element inside.
export async function expectPostText(screen: Screen, list: string, postId: string, text: string): Promise<void> {
    const item = post(screen, list, postId);
    const inside = item.getByText(new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).first();
    await expect.poll(async () => await inside.isVisible() || (await item.textContent())?.includes(text)).toBe(true);
}

// Posts through the app and returns the post the server stored.
export async function postMessage(screen: Screen, channelId: string, message: string, where: 'channel' | 'thread' = 'channel') {
    const input = byId(screen, `${where}.post_draft.post.input`);
    await focus(input);
    await input.fill(message);
    await byId(screen, `${where}.post_draft.send_action.send.button`).tap();
    const stored = await findPost(channelId, message);
    await expect(post(screen, where, stored.id)).toBeVisible();
    return stored;
}

export async function openPostOptions(screen: Screen, postId: string): Promise<void> {
    await post(screen, 'channel', postId).longPress();
    await expect(byId(screen, 'post_options.screen')).toBeVisible();
}

export async function openThreadOptions(screen: Screen, postId: string): Promise<void> {
    await byId(screen, `global_threads.threads_list.thread_item.${postId}`).longPress();
    await expect(byId(screen, 'thread_options.screen')).toBeVisible();
}

export async function openChannelInfo(screen: Screen): Promise<void> {
    const info = byId(screen, 'channel_info.screen');
    await tapUntil(byId(screen, 'navigation.header.title'), () => info.isVisible());
}

export async function openThread(screen: Screen, postId: string): Promise<void> {
    const thread = byId(screen, 'thread.screen');
    await tapUntil(byId(screen, `global_threads.threads_list.thread_item.${postId}`), () => thread.isVisible());
}
