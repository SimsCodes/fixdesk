import { createServer } from 'node:http';
import { parseTicket, statuses } from '../shared/tickets.js';

function send(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(data));
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size <= 32 * 1024) chunks.push(chunk);
  }
  if (size > 32 * 1024) {
    throw Object.assign(new Error('The request is too large.'), { status: 413 });
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('Send valid JSON.'), { status: 400 });
  }
}

export function createApp(tickets) {
  return createServer(async (request, response) => {
    try {
      const { pathname } = new URL(request.url, 'http://localhost');
      if (request.method === 'GET' && pathname === '/api/tickets') {
        return send(response, 200, await tickets.list());
      }
      if (request.method === 'POST' && pathname === '/api/tickets') {
        const ticket = parseTicket(await readJson(request));
        if (!ticket) {
          return send(response, 400, { message: 'Enter a title, description, and valid priority.' });
        }
        return send(response, 201, await tickets.create(ticket));
      }

      const statusRoute = /^\/api\/tickets\/([^/]+)\/status$/.exec(pathname);
      if (request.method === 'PATCH' && statusRoute) {
        const id = Number(statusRoute[1]);
        const body = await readJson(request);
        if (!/^[1-9][0-9]*$/.test(statusRoute[1]) || !Number.isSafeInteger(id) || !statuses.includes(body?.status)) {
          return send(response, 400, { message: 'Choose a valid ticket and status.' });
        }
        const ticket = await tickets.updateStatus(id, body.status);
        if (!ticket) return send(response, 404, { message: 'Ticket not found.' });
        return send(response, 200, ticket);
      }

      send(response, 404, { message: 'Route not found.' });
    } catch (error) {
      if (error.status) return send(response, error.status, { message: error.message });
      console.error(error);
      send(response, 500, { message: 'FixDesk could not complete the request. Please try again.' });
    }
  });
}
