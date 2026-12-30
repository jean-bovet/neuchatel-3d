// The server of one browser test. The system picks a free port, so several
// checkouts can run their tests on one computer at the same time. To choose
// the port while debugging: TEST_PORT=4300 node tests/browser/check-find.mjs
// A busy port is an error, never a reason to talk to another run's server.
import {createServer, preview} from 'vite';

const address = {host: '127.0.0.1', port: Number(process.env.TEST_PORT) || 0, strictPort: true};
const started = server => Object.assign(server, {origin: 'http://127.0.0.1:' + server.httpServer.address().port});

/** Serve the built site. `origin` on the result has no trailing slash. */
export const serve = async (options = {}) => started(await preview({...options, preview: address}));

/** Serve the sources with the development server. */
export async function develop() {
 const server = await createServer({server: address});
 await server.listen();
 return started(server);
}
