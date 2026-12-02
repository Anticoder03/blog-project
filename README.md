# Blog platform (MERN)

A full-stack blog platform where users can register, publish blogs with a real image upload, like, comment and bookmark posts. Built with React (Vite), Express, MongoDB/Mongoose and JWT auth.

- `src/` — Express REST API
- `frontend/` — React application (Vite)

## Features

- JWT authentication (register, login, profile)
- Blog CRUD with slug URLs, tags, search, filters, sorting and pagination
- Real multipart image uploads with `multer` (served from `/uploads`)
- Likes with counts and per-user state
- Comments with edit/delete permissions (comment author or blog author)
- Bookmarks with a saved-posts list
- React UI: feed with search/filters, article reader, markdown-ish formatting, comments, writing screen with live preview, profiles and saved library
- Zod validation, centralised error handling, CORS and security headers

## Getting started

Backend (terminal 1):

```bash
npm install
cp .env.example .env   # Windows: copy .env.example .env
# edit .env, especially MONGO_URI and JWT_SECRET
npm run dev
```

Frontend (terminal 2):

```bash
cd frontend
npm install
cp .env.example .env   # optional; the default points at localhost:5000
npm run dev
```

Then open `http://localhost:5173`. The API base URL is `http://localhost:5000/api/v1`. Health check: `GET /api/v1/health`.

Uploaded images are stored in `uploads/` and served at `http://localhost:5000/uploads/<filename>`.

### Environment variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `5000` | Server port |
| `NODE_ENV` | `development` | `production` hides internal errors |
| `MONGO_URI` | local MongoDB `blog_app` | MongoDB connection string |
| `JWT_SECRET` | dev placeholder | Set a long random value in production |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `CLIENT_URL` | `http://localhost:5173` | Comma-separated allowed CORS origins |
| `MAX_UPLOAD_MB` | `5` | Max image upload size |

## API endpoints

All responses use `{ success, message?, data }`. Errors use `{ success: false, message, details? }`.
Protected routes require `Authorization: Bearer <token>`.

### Auth

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | No | Create account (`name`, `email`, `password`) |
| POST | `/auth/login` | No | Get token (`email`, `password`) |

### Users

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/users/me` | Yes | Current user profile |
| PATCH | `/users/me` | Yes | Update `name` / `bio` |
| POST | `/users/me/avatar` | Yes | Upload avatar (multipart field `avatar`) |
| GET | `/users/me/blogs` | Yes | Blogs written by me |
| GET | `/users/me/bookmarks` | Yes | Bookmarked blogs |
| GET | `/users/:id` | No | Public profile and recent blogs |

### Blogs

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/blogs` | No | Published blogs (`q`, `tag`, `author`, `sort`, `page`, `limit`) |
| GET | `/blogs/:id` | No | Blog by id or slug (increments views) |
| POST | `/blogs` | Yes | Create blog (multipart: `title`, `content`, `excerpt`, `tags`, `published`, `coverImage`) |
| PATCH | `/blogs/:id` | Yes | Update own blog (`removeCover=true` clears the cover) |
| DELETE | `/blogs/:id` | Yes | Delete own blog plus its comments |
| POST | `/blogs/:id/like` | Yes | Toggle like |
| POST | `/blogs/:id/bookmark` | Yes | Toggle bookmark |
| GET | `/blogs/bookmarks` | Yes | Alias for bookmarked blogs |
| GET | `/blogs/:id/comments` | No | Comments on a blog (`page`, `limit`) |
| POST | `/blogs/:id/comments` | Yes | Add comment (`content`) |

Sort values: `latest` (default), `oldest`, `popular`, `viewed`. Tags may be sent as a comma-separated string (`node,react`) or repeated fields.

### Comments

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| PATCH | `/comments/:id` | Yes | Edit own comment (`content`) |
| DELETE | `/comments/:id` | Yes | Delete own comment, or any comment on your blog |

## Quick test

```bash
# register
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice","email":"alice@example.com","password":"password123"}'

# create a blog with a cover image (use the token returned above)
curl -X POST http://localhost:5000/api/v1/blogs \
  -H "Authorization: Bearer <TOKEN>" \
  -F "title=My first post" \
  -F "content=This is the full blog content." \
  -F "tags=node,react" \
  -F "coverImage=@/path/to/cover.jpg"

# like it
curl -X POST http://localhost:5000/api/v1/blogs/<BLOG_ID>/like \
  -H "Authorization: Bearer <TOKEN>"

# comment on it
curl -X POST http://localhost:5000/api/v1/blogs/<BLOG_ID>/comments \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"content":"Great post!"}'

# bookmark it
curl -X POST http://localhost:5000/api/v1/blogs/<BLOG_ID>/bookmark \
  -H "Authorization: Bearer <TOKEN>"
```

## Tests

```bash
npm test
```

The smoke tests use `mongodb-memory-server`, so no local MongoDB installation is needed for them.
