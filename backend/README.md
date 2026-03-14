# Task Management Backend (NestJS)

Backend service for the Task Management application.

It provides:

- User authentication (signup/login with JWT)
- Role-based authorization (Manager, Developer, QA)
- Task CRUD, assignment, status updates, CSV export
- Comment CRUD linked to tasks
- Task image uploads
- Swagger API docs

## Tech Stack

- NestJS 11
- TypeScript
- MongoDB + Mongoose
- JWT authentication
- Class Validator / Class Transformer
- Multer (file uploads)
- json2csv (CSV export)

## Project Structure

```text
backend/
  src/
    comments/
    task/
    user/
    shared/
      guards/
      Schema/
      Decorator/
      imageUpload/
  exports/      # Generated CSV exports
  uploads/      # Uploaded task images
```

## Prerequisites

- Node.js 18+
- npm 9+
- MongoDB running locally on port 27017 (or update DATABASE_URL)

## Environment Variables

Create a file named `.env` in `backend/`.

Example:

```env
DATABASE_URL=mongodb://localhost:27017/TaskManagement
SECRET_KEY=replace_with_strong_secret
NODE_ENV=development
PORT=3002
FRONTEND_URL=http://localhost:3001
NGROK_AUTHTOKEN=optional_if_needed
```

Notes:

- `PORT` defaults to `3002` in code if missing.
- `FRONTEND_URL` is used by CORS and should match your frontend URL.
- Do not commit real secrets/tokens.

## Install and Run

```bash
npm install
```

Development:

```bash
npm run start:dev
```

Production build and run:

```bash
npm run build
npm run start:prod
```

## Available Scripts

- `npm run start` - start backend
- `npm run start:dev` - start with watch mode
- `npm run start:prod` - run built output
- `npm run build` - build TypeScript
- `npm run lint` - lint files
- `npm run test` - run unit tests
- `npm run migration:create` - create migrate-mongo migration
- `npm run migration:up` - apply migrations
- `npm run migration:down` - rollback migrations

## API Documentation

Swagger UI:

```text
http://localhost:3002/api
```

Most routes require `Authorization: Bearer <token>`.

## Authentication and Roles

- User receives JWT token on signup/login.
- Guards used:
  - `AuthGuard` for token validation
  - `RoleGuard` for role checks
- Roles:
  - `manager`
  - `developer`
  - `qa`

## API Routes

Base URL (local): `http://localhost:3002`

### User Routes

- `POST /user/signup` - register user
- `POST /user/login` - login user
- `GET /user` - manager only, paginated user list

### Task Routes

- `POST /task` - create task (manager)
- `GET /task` - list tasks (manager)
- `GET /task/id/:id` - get task details
- `GET /task/user` - tasks assigned to logged-in developer/qa
- `PATCH /task/:id` - update task (manager)
- `PATCH /task/addUser/:taskId` - add assignee by email (manager)
- `PATCH /task/removeUser/:taskId` - remove assignee by email (manager)
- `PATCH /task/update/:id` - update own task status (developer/qa)
- `DELETE /task/:id` - delete task (manager)
- `GET /task/export-csv/:id` - export single task to CSV in `exports/`
- `POST /task/images` - upload images for a task

### Comment Routes

- `POST /comments` - create comment
- `GET /comments` - list comments (supports filter via query)
- `GET /comments/:id` - get single comment
- `PATCH /comments/:id` - update comment
- `DELETE /comments/:id` - delete comment

## Common Request Examples

Create task:

```json
{
  "title": "Design Homepage",
  "description": "Prepare responsive landing page",
  "assignedTo": ["dev@example.com"],
  "startDate": "2026-03-14T00:00:00.000Z",
  "endDate": "2026-03-20T00:00:00.000Z"
}
```

Add comment:

```json
{
  "taskId": "65f2b8af1f1c2a0d1b6d22f1",
  "comment": "Started implementation"
}
```

Update task status:

```json
{
  "status": "completed"
}
```

Upload images (multipart form-data):

- `taskId`: Mongo ObjectId
- `files`: one or more image files

## Output Directories

- `uploads/` - uploaded image files
- `exports/` - generated CSV files from export endpoint

## Docker Notes

Root `docker-compose.yml` exists, but check port alignment:

- Backend code default is `3002`.
- Compose maps backend as `3000:3000`.

If using Docker, ensure backend container actually listens on `3000` or update compose to `3002:3002`.

## Troubleshooting

### 1) Frontend gets HTML instead of JSON

Symptoms:

- `Unexpected token '<' ... is not valid JSON`

Fix:

- Make sure frontend API URL points to backend (`http://localhost:3002`), not frontend.

### 2) CORS errors

Fix:

- Set `FRONTEND_URL` in backend `.env` to actual frontend origin.
- If frontend is running on `3001`, use `FRONTEND_URL=http://localhost:3001`.

### 3) Mongo connection failure

Fix:

- Verify MongoDB is running on `27017`.
- Verify `DATABASE_URL` is correct.

### 4) 401 Unauthorized

Fix:

- Ensure bearer token is sent and not expired.
- Login again to refresh token.

### 5) 403 Forbidden

Fix:

- Check role for current user.
- Some routes are manager-only.

## Security Notes

- Replace weak `SECRET_KEY` before production.
- Never commit real secrets or ngrok auth token.
- Add proper secret management for deployment (CI/CD secret store, environment manager).
