import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { priorities, statuses } from '../shared/tickets.js';
import './styles.css';

const emptyTicket = { title: '', description: '', priority: 'Medium' };

async function request(path = '', options = {}) {
  const response = await fetch('/api/tickets' + path, {
    ...options,
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new Error(data?.message || 'Could not reach FixDesk. Check that the API is running.');
  }
  return data;
}

function App() {
  const [screen, setScreen] = useState('Tickets');
  const [tickets, setTickets] = useState([]);
  const [form, setForm] = useState(emptyTicket);
  const [filters, setFilters] = useState({ status: '', priority: '' });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);

  async function loadTickets() {
    setLoading(true);
    setLoadError('');
    try {
      setTickets(await request());
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadTickets(); }, []);

  async function saveTicket(event) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const ticket = await request('', { method: 'POST', body: JSON.stringify(form) });
      setTickets(current => [ticket, ...current]);
      setForm(emptyTicket);
      setFilters({ status: '', priority: '' });
      setNotice({ text: `Ticket #${ticket.id} created.` });
    } catch (error) {
      setNotice({ text: error.message, error: true });
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id, status) {
    setSaving(true);
    setNotice(null);
    try {
      const updated = await request(`/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setTickets(current => current.map(ticket => ticket.id === id ? updated : ticket));
      setNotice({ text: `Ticket #${id} moved to ${updated.status}.` });
    } catch (error) {
      setNotice({ text: error.message, error: true });
    } finally {
      setSaving(false);
    }
  }

  const visibleTickets = tickets.filter(ticket =>
    (!filters.status || ticket.status === filters.status) &&
    (!filters.priority || ticket.priority === filters.priority)
  );

  function openTickets(status) {
    setFilters({ status, priority: '' });
    setScreen('Tickets');
  }

  return (
    <>
      <header className="topbar">
        <div className="top-inner">
          <div className="brand"><span aria-hidden="true">F</span>FixDesk</div>
          <nav aria-label="Main navigation">
            {['Tickets', 'Dashboard'].map(page =>
              <button key={page} aria-current={screen === page ? 'page' : undefined} onClick={() => setScreen(page)}>{page}</button>
            )}
          </nav>
        </div>
      </header>
      <main>
        <h1>{screen}</h1>
        <p className="intro">{screen === 'Tickets' ? 'Log IT issues and track them through to resolution.' : 'See how many tickets are waiting, underway, or resolved.'}</p>
        {loading && <p role="status">Loading tickets…</p>}
        {loadError && <div className="alert" role="alert">{loadError} <button onClick={loadTickets}>Retry</button></div>}
        {notice && <p className={notice.error ? 'alert' : 'notice'} role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
        {screen === 'Dashboard' && !loading && !loadError && (
          <div className="stats">
            {statuses.map(status => (
              <button key={status} className="stat panel" onClick={() => openTickets(status)}>
                <span>{status}</span>
                <strong>{tickets.filter(ticket => ticket.status === status).length}</strong>
                <span className="stat-link">View tickets →</span>
              </button>
            ))}
          </div>
        )}
        {screen === 'Tickets' && (
          <div className="layout">
            <form className="panel" onSubmit={saveTicket}>
              <h2>New ticket</h2>
              <label>Title<input value={form.title} maxLength={120} placeholder="Wi-Fi keeps disconnecting" required onChange={e => setForm({ ...form, title: e.target.value })} /></label>
              <label>Description<textarea value={form.description} maxLength={2000} rows={5} required onChange={e => setForm({ ...form, description: e.target.value })} /></label>
              <label>Priority<select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>{priorities.map(priority => <option key={priority}>{priority}</option>)}</select></label>
              <button className="primary" disabled={loading || Boolean(loadError) || saving}>Create ticket</button>
            </form>
            <section className="panel" aria-labelledby="ticket-heading">
              <h2 id="ticket-heading">Ticket list</h2>
              <div className="filters">
                <label>Status<select value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}>
                  <option value="">All statuses</option>{statuses.map(status => <option key={status}>{status}</option>)}
                </select></label>
                <label>Priority<select value={filters.priority} onChange={e => setFilters({ ...filters, priority: e.target.value })}>
                  <option value="">All priorities</option>{priorities.map(priority => <option key={priority}>{priority}</option>)}
                </select></label>
              </div>
              {!loading && !loadError && (visibleTickets.length ? (
                <ul className="ticket-list">{visibleTickets.map(ticket => (
                  <li key={ticket.id} className="ticket">
                    <div className="ticket-meta"><span>#{ticket.id}</span><span className={`priority ${ticket.priority.toLowerCase()}`}>{ticket.priority} priority</span></div>
                    <h3>{ticket.title}</h3>
                    <p>{ticket.description}</p>
                    <label>Status<select aria-label={`Status for ticket #${ticket.id}`} value={ticket.status} disabled={saving} onChange={e => updateStatus(ticket.id, e.target.value)}>
                      {statuses.map(status => <option key={status}>{status}</option>)}
                    </select></label>
                  </li>
                ))}</ul>
              ) : <p>{tickets.length ? 'No tickets match these filters.' : 'No tickets yet. Create a ticket to get started.'}</p>)}
            </section>
          </div>
        )}
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
