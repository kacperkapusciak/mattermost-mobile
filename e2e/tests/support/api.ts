// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

/* eslint-disable no-process-env */

import {randomUUID} from 'node:crypto';

import {expect} from 'e2e';

export const SERVER_URL = process.env.SITE_1_URL ?? 'http://localhost:8065';

export type Channel = {id: string; name: string; display_name: string};
export type Team = {id: string; name: string; display_name: string};
export type User = {id: string; username: string; email: string; password: string};
export type Post = {id: string; message: string; create_at: number; is_pinned: boolean};
type PostList = {order: string[] | null; posts: Record<string, Post> | null};

export const randomId = () => randomUUID().replace(/-/g, '').slice(0, 6);

let adminToken: string | undefined;

async function request(method: string, path: string, body?: unknown): Promise<Response> {
    const response = await fetch(`${SERVER_URL}/api/v4${path}`, {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(adminToken ? {Authorization: `Bearer ${adminToken}`} : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
        throw new Error(`${method} ${path}: ${response.status} ${await response.text()}`);
    }
    return response;
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    if (!adminToken) {
        const login = await request('POST', '/users/login', {
            login_id: process.env.ADMIN_USERNAME ?? 'sysadmin',
            password: process.env.ADMIN_PASSWORD ?? 'Sys@dmin-sample1',
        });
        adminToken = login.headers.get('token') ?? undefined;
    }
    return (await request(method, path, body)).json() as Promise<T>;
}

export function createChannel(teamId: string): Promise<Channel> {
    const id = randomId();
    return call('POST', '/channels', {
        team_id: teamId,
        name: `channel-${id}`,
        display_name: `Channel ${id}`,
        type: 'O',
        purpose: `Channel purpose: channel ${id}`,
        header: `Channel header: channel ${id}`,
    });
}

export async function createUser(): Promise<User> {
    const id = randomId();
    const user = {email: `user${id}@sample.mattermost.com`, username: `user${id}`, password: `P${id}!Test1234`};
    return {...await call<User>('POST', '/users', user), password: user.password};
}

export const addUserToTeam = (userId: string, teamId: string) =>
    call('POST', `/teams/${teamId}/members`, {team_id: teamId, user_id: userId});

export const addUserToChannel = (userId: string, channelId: string) =>
    call('POST', `/channels/${channelId}/members`, {user_id: userId});

export const createPost = (channelId: string, message: string) =>
    call<Post>('POST', '/posts', {channel_id: channelId, message});

// Setup.apiInit: a new team, channel and user for each test
export async function apiInit(): Promise<{team: Team; channel: Channel; user: User}> {
    const id = randomId();
    const team = await call<Team>('POST', '/teams', {name: `team-${id}`, display_name: `Team ${id}`, type: 'O'});
    const channel = await createChannel(team.id);
    const user = await createUser();
    await addUserToTeam(user.id, team.id);
    await addUserToChannel(user.id, channel.id);
    return {team, channel, user};
}

export async function findPost(channelId: string, message: string): Promise<Post> {
    let found: Post | undefined;
    await expect.poll(async () => {
        const {posts} = await call<PostList>('GET', `/channels/${channelId}/posts`);
        found = Object.values(posts ?? {}).find((post) => post.message === message);
        return found?.id;
    }, {timeout: 15_000}).toBeTruthy();
    return found!;
}

export async function waitForPostPinned(postId: string): Promise<void> {
    await expect.poll(async () => (await call<Post>('GET', `/posts/${postId}`)).is_pinned).toBe(true);
}

export async function waitForPostInSearch(terms: string, postId: string): Promise<void> {
    await expect.poll(async () => {
        const {order} = await call<PostList>('POST', '/posts/search', {terms, is_or_search: false});
        return order?.includes(postId) ?? false;
    }).toBe(true);
}
