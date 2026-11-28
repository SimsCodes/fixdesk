# FixDesk

FixDesk is a small IT help desk app built with React, Node.js, and MySQL. Create support tickets, filter the ticket list by priority and status, and track progress from the dashboard.

## Run locally

You need Node.js 24 and MySQL 8.

1. Run `database/schema.sql` in MySQL Workbench to create the database and tickets table.
2. Open PowerShell in the project folder and run:

   ```powershell
   npm install
   Copy-Item .env.example .env
   ```

3. Edit `.env` with your local MySQL username and password.
4. Run `npm run api` in one terminal and `npm run dev` in a second terminal. Open the local URL that Vite prints.

This is a local portfolio demo. Everyone using the same instance shares the ticket list.

## Try it

Create a high-priority ticket called **Wi-Fi keeps disconnecting**. Enter **The office laptop loses its connection several times an hour.** Change its status from Open to In Progress and then Resolved. Switch to the dashboard and select the Resolved card to open its filtered list.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/tickets` | List tickets, newest first |
| POST | `/api/tickets` | Create a ticket with `title`, `description`, and `priority` |
| PATCH | `/api/tickets/:id/status` | Update a ticket's `status` |

Run `npm test` for the API smoke test and `npm run build` to compile the frontend.
