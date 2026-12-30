// Serves the private Mattermost sandbox on localhost, adding the access token E2B asks for.
// Runs next to the test runner and inside each Android sandbox.
import http from 'node:http';
import https from 'node:https';
import {fileURLToPath} from 'node:url';

export const PORT = 8075;

export function forward(host, token) {
    const agent = new https.Agent({keepAlive: true});
    const send = (req) => https.request({
        host,
        path: req.url,
        method: req.method,
        headers: {...req.headers, host, 'e2b-traffic-access-token': token},
        agent: req.headers.upgrade ? false : agent,
    });
    const server = http.createServer((req, res) => {
        const upstream = send(req);
        upstream.on('response', (answer) => {
            res.writeHead(answer.statusCode, answer.headers);
            answer.pipe(res);
        });
        upstream.on('error', () => {
            if (!res.headersSent) {
                res.writeHead(502);
            }
            res.end();
        });
        req.pipe(upstream);
    });
    server.on('upgrade', (req, client) => {
        const upstream = send(req);
        upstream.on('upgrade', (answer, socket, head) => {
            const lines = [`HTTP/1.1 101 ${answer.statusMessage}`];
            for (let i = 0; i < answer.rawHeaders.length; i += 2) {
                lines.push(`${answer.rawHeaders[i]}: ${answer.rawHeaders[i + 1]}`);
            }
            client.write(`${lines.join('\r\n')}\r\n\r\n`);
            client.write(head);
            client.pipe(socket).pipe(client);
            socket.on('error', () => client.destroy());
            socket.on('close', () => client.destroy());
            client.on('close', () => socket.destroy());
        });
        upstream.on('response', () => client.destroy());
        upstream.on('error', () => client.destroy());
        client.on('error', () => upstream.destroy());
        upstream.end();
    });
    return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(PORT, '127.0.0.1', () => resolve(server));
    });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    await forward(process.env.SERVER_HOST, process.env.SERVER_TOKEN);
}
