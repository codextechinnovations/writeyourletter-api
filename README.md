# WriteYourLetter API

Backend API for the WriteYourLetter application.

## Setup

1. **Install Dependencies:**

```bash
npm install
```

2. **Configure Environment:**

```bash
cp .env.example .env
```

Fill in all required values:

- `MONGO_URI`
- `JWT_SECRET`
- `OPENCODE_API_KEY` for AI document generation
- `OPENCODE_API_URL` (optional, defaults to `https://opencode.ai/zen/go/v1/chat/completions`)
- `OPENCODE_MODEL` (optional, defaults to `minimax-m3`)
- `CLIENT_URL` for CORS

3. **Start Server:**

```bash
npm start
```

Server runs on http://localhost:5000

## Security

- All secrets must be provided via environment variables
- Server fails to start if `MONGO_URI` or `JWT_SECRET` is missing
- Rate limiting enabled on all routes (stricter on AI endpoints)
- Helmet security headers enabled
- CORS configured for frontend origin

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/profile` | Update profile |
| PUT | `/api/auth/password` | Change password |

### Letters

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/letters` | Get all user letters |
| GET | `/api/letters/:id` | Get single letter |
| POST | `/api/letters` | Save new letter |
| PUT | `/api/letters/:id` | Update letter |
| DELETE | `/api/letters/:id` | Delete letter |
| DELETE | `/api/letters` | Delete all letters |

### AI

All AI endpoints require authentication.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ai/generate` | Generate a letter |
| POST | `/api/ai/generate-all` | Generate in all languages |
| POST | `/api/ai/analyze` | Analyze letter text |
| POST | `/api/ai/refine` | Refine existing letter |
| POST | `/api/ai/reply` | Generate reply |
| POST | `/api/ai/reply-all` | Generate replies in all languages |
| POST | `/api/ai/translate` | Translate letter |
| POST | `/api/ai/extract` | Extract text from uploaded file |
| POST | `/api/ai/extract-and-analyze` | Extract and analyze file |
| POST | `/api/ai/ask` | Ask question about letter |
| POST | `/api/ai/chat` | Chat about letter |
| GET | `/api/ai/languages` | Get supported languages |

## Testing with Frontend

1. Start the API: `npm start`
2. Start the frontend: `cd ../website && npm run dev`
3. Frontend uses `VITE_API_URL` to connect to backend

## Tech Stack

- Node.js
- Express.js
- MongoDB (Mongoose)
- JWT Authentication
- bcryptjs (password hashing)
- Helmet, express-rate-limit, CORS
