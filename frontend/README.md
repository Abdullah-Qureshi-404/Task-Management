# Task Management Frontend (Next.js)

Frontend application for the Task Management system.

It includes:

- Authentication pages (Signup, Login)
- Role-aware dashboard (Manager, Developer, QA)
- Task listing by status (To-Do, In Progress, Completed)
- Task details panel with comments, assignees, and actions
- Manager flows for create/edit/delete/assign/export/upload
- Developer/QA flows for updating own task status

## Tech Stack

- Next.js 15 (App Router)
- React 19
- TypeScript
- Tailwind CSS
- js-cookie

## Project Structure

```text
frontend/
	src/
		app/
			(auth)/
				login/page.tsx
				signup/page.tsx
			dashboard/
				page.tsx
				addTaskModal.tsx
				editTaskModal.tsx
			globals.css
			layout.tsx
			page.tsx
```

## Prerequisites

- Node.js 18+
- npm 9+
- Backend API running (recommended on port 3002)

## Environment Variables

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:3002
```

Important:

- This must point to backend, not frontend.
- If backend runs elsewhere, update this value and restart frontend.

## Install and Run

```bash
npm install
```

Development:

```bash
npm run dev
```

Production:

```bash
npm run build
npm run start
```

## Available Scripts

- `npm run dev` - start local dev server
- `npm run build` - create production build
- `npm run start` - run production server
- `npm run lint` - run ESLint

## Local URLs

- Default frontend URL: `http://localhost:3000`
- If 3000 is busy, Next.js auto-selects another port (example: `3001`)

## Pages and Features

### Authentication

- `/signup`
	- Registers user
	- Stores token and basic profile data in local storage/cookie
- `/login`
	- Logs in user
	- Stores token and user identity in local storage/cookie

### Dashboard

- `/dashboard`
	- Shows logged-in user greeting
	- Fetches manager tasks (`GET /task`) or user tasks (`GET /task/user`)
	- Groups tasks by status
	- Opens right-side detail panel on task click

Detail panel capabilities:

- View task details (`GET /task/id/:id`)
- Add/list/view/edit/delete comments
- Manager: add/remove assignees
- Manager: edit/delete task
- Manager: export task CSV
- Manager: upload task images
- Developer/QA: update own task status

## Backend API Integration Map

### User

- `POST /user/signup`
- `POST /user/login`
- `GET /user` (manager helpers for assignment UI)

### Task

- `GET /task`
- `GET /task/user`
- `GET /task/id/:id`
- `POST /task`
- `PATCH /task/:id`
- `DELETE /task/:id`
- `PATCH /task/addUser/:taskId`
- `PATCH /task/removeUser/:taskId`
- `PATCH /task/update/:id`
- `GET /task/export-csv/:id`
- `POST /task/images`

### Comments

- `POST /comments`
- `GET /comments?Field=taskId&Value=<taskId>`
- `GET /comments/:id`
- `PATCH /comments/:id`
- `DELETE /comments/:id`

## Authentication Storage

Current implementation uses:

- Cookie: `auth_token`
- Local storage keys:
	- `UserName`
	- `Email`
	- `Role`

The dashboard uses these values for greeting and role-aware behavior.

## Styling and Theme

Current UI theme:

- Light background, white cards
- Amber/blue/indigo action accents
- Rounded cards and subtle shadows
- Clean and presentable dashboard sections

## Docker Notes

Root compose file maps:

- Frontend host `3001` -> container `3000`

If running via Docker Compose, open frontend on:

```text
http://localhost:3001
```

## Troubleshooting

### 1) JSON parse error with HTML (`Unexpected token '<'`)

Cause:

- API call is hitting frontend URL instead of backend.

Fix:

- Set `NEXT_PUBLIC_API_BASE_URL=http://localhost:3002`
- Restart frontend dev server

### 2) Hydration mismatch warning

Possible causes:

- Browser extension modifies DOM before React hydration
- Dynamic values differ between server and client

Quick check:

- Test in incognito mode with extensions disabled

### 3) Login/signup succeeds but dashboard name missing

Fix:

- Ensure login/signup response includes username
- Verify local storage has `UserName`
- Current dashboard already includes fallback from email if username is absent

### 4) 401/403 API errors

Fix:

- Login again to refresh token
- Verify role permissions for attempted action

### 5) Frontend runs on unexpected port

Cause:

- Port 3000 already occupied

Fix:

- Use the URL printed by Next.js terminal (often `http://localhost:3001`)

## Deployment Checklist

- Set `NEXT_PUBLIC_API_BASE_URL` to deployed backend URL
- Configure backend CORS `FRONTEND_URL` to deployed frontend origin
- Use secure cookie strategy and HTTPS in production
- Replace any development secrets
