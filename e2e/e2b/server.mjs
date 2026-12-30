// Starts a throwaway Mattermost server in its own private E2B sandbox. forward.mjs makes it reachable.
//   npm run server:e2b             builds the template on first use, starts the server, writes .env.e2b
//   npm run server:e2b -- --stop   deletes the sandbox
import {randomBytes} from 'node:crypto';
import {existsSync, rmSync, writeFileSync} from 'node:fs';

import {Sandbox, Template, defaultBuildLogger} from 'e2b';

import {PORT} from './forward.mjs';

const TEMPLATE = 'mattermost-mobile-e2e-server';
const VERSION = '12.2.1';
const ENV_FILE = new URL('../.env.e2b', import.meta.url);

if (process.argv.includes('--stop')) {
    if (process.env.SERVER_SANDBOX) {
        await Sandbox.kill(process.env.SERVER_SANDBOX);
    }
    rmSync(ENV_FILE, {force: true});
    process.exit(0);
}

if (existsSync(ENV_FILE)) {
    throw new Error('.env.e2b exists: stop that server first with `npm run server:e2b -- --stop`');
}

if (!await Template.exists(TEMPLATE)) {
    const template = Template().
        fromImage('ubuntu:24.04').
        setUser('root').
        runCmd('apt-get update && apt-get install -y curl ca-certificates sudo postgresql').
        runCmd(`curl -fsSL https://releases.mattermost.com/${VERSION}/mattermost-${VERSION}-linux-amd64.tar.gz | tar -xz -C /opt`).
        runCmd('mkdir -p /opt/mattermost/data && useradd --system mattermost && chown -R mattermost /opt/mattermost').
        runCmd('service postgresql start && sudo -u postgres psql -c "CREATE USER mmuser PASSWORD \'mostest\'" -c "CREATE DATABASE site1 OWNER mmuser" && service postgresql stop');
    await Template.build(template, TEMPLATE, {cpuCount: 4, memoryMB: 4096, onBuildLogs: defaultBuildLogger()});
}

const sandbox = await Sandbox.create(TEMPLATE, {timeoutMs: 60 * 60_000, network: {allowPublicTraffic: false}});
const url = `http://localhost:${PORT}`;

// Same settings as docker-compose.yml.
const env = {
    MM_SQLSETTINGS_DRIVERNAME: 'postgres',
    MM_SQLSETTINGS_DATASOURCE: 'postgres://mmuser:mostest@localhost:5432/site1?sslmode=disable',
    MM_SERVICESETTINGS_SITEURL: url,
    MM_SERVICESETTINGS_ALLOWCORSFROM: '*',
    MM_SERVICESETTINGS_COLLAPSEDTHREADS: 'always_on',
    MM_SERVICESETTINGS_THREADAUTOFOLLOW: 'true',
    MM_TEAMSETTINGS_ENABLEOPENSERVER: 'true',
    MM_TEAMSETTINGS_MAXUSERSPERTEAM: '2000',
    MM_RATELIMITSETTINGS_ENABLE: 'false',
    MM_LOGSETTINGS_ENABLEDIAGNOSTICS: 'false',
    MM_ANNOUNCEMENTSETTINGS_ADMINNOTICESENABLED: 'false',
    MM_ANNOUNCEMENTSETTINGS_USERNOTICESENABLED: 'false',
};

try {
    await sandbox.commands.run('service postgresql start', {user: 'root'});
    const vars = Object.entries(env).map(([name, value]) => `${name}='${value}'`).join(' ');
    await sandbox.commands.run(`cd /opt/mattermost && exec sudo -u mattermost env ${vars} bin/mattermost > /tmp/mattermost.log 2>&1`, {user: 'root', background: true, timeoutMs: 0});
    await sandbox.commands.run('until curl -fs localhost:8065/api/v4/system/ping; do sleep 1; done', {timeoutMs: 120_000});

    const password = `Aa1!${randomBytes(12).toString('hex')}`;
    const admin = JSON.stringify({email: 'sysadmin@sample.mattermost.com', username: 'sysadmin', password});
    await sandbox.commands.run(`curl -fsS localhost:8065/api/v4/users -d '${admin}'`);
    writeFileSync(ENV_FILE, [
        `SITE_1_URL=${url}`,
        `ADMIN_PASSWORD=${password}`,
        `SERVER_SANDBOX=${sandbox.sandboxId}`,
        `SERVER_HOST=${sandbox.getHost(8065)}`,
        `SERVER_TOKEN=${sandbox.trafficAccessToken}`,
        '',
    ].join('\n'), {mode: 0o600});
    console.log(`Sandbox ${sandbox.sandboxId} is up for one hour`);
} catch (error) {
    await sandbox.kill();
    throw error;
}
process.exit(0);
