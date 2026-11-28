import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createApp } from '../server/app.js';

test('creates, validates, lists, and resolves tickets', async () => {
  const tickets = [];
  const server = createApp({
    list: async () => tickets,
    create: async (data) => {
      const ticket = { id: tickets.length + 1, status: 'Open', ...data };
      tickets.push(ticket);
      return ticket;
    },
    updateStatus: async (id, status) => {
      const ticket = tickets.find(item => item.id === id);
      if (ticket) ticket.status = status;
      return ticket;
    },
  }).listen(0, '127.0.0.1');

  try {
    await once(server, 'listening');
    const url = `http://127.0.0.1:${server.address().port}/api/tickets`;
    const send = (method, path, body) => fetch(url + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    assert.equal((await send('POST', '', { title: '   ' })).status, 400);
    const created = await send('POST', '', {
      title: ' Wi-Fi keeps disconnecting ', description: 'Office laptop drops offline.', priority: 'High',
    });
    assert.equal(created.status, 201);
    const ticket = await created.json();
    assert.equal(ticket.title, 'Wi-Fi keeps disconnecting');
    assert.equal(ticket.status, 'Open');
    assert.equal((await send('PATCH', '/1/status', { status: 'Closed' })).status, 400);
    assert.equal((await send('PATCH', '/99/status', { status: 'Resolved' })).status, 404);

    for (const status of ['In Progress', 'Resolved']) {
      const updated = await send('PATCH', '/1/status', { status });
      assert.equal(updated.status, 200);
      assert.equal((await updated.json()).status, status);
    }

    assert.deepEqual(await (await fetch(url)).json(), [{ ...ticket, status: 'Resolved' }]);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
