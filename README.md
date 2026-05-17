# WriteYourLetter API

Backend API for the WriteYourLetter application.

## Setup

1. **Install Dependencies:**
```bash
npm install
```

2. **Configure MongoDB:**

Create a `.env` file with your MongoDB Atlas connection string:
```env
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_jwt_secret_key
PORT=5000
```

To get MongoDB Atlas connection string:
1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free account
3. Create a free cluster
4. Click "Connect" → "Connect your application"
5. Copy the connection string
6. Replace `<password>` with your database password

3. **Start Server:**
```bash
npm start
```

Server will run on http://localhost:5000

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

## Request/Response Examples

### Signup
```json
POST /api/auth/signup
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "123456"
}

Response:
{
  "message": "User registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "...",
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

### Login
```json
POST /api/auth/login
{
  "email": "john@example.com",
  "password": "123456"
}

Response:
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "...",
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

## Testing with Frontend

1. Start the API: `npm start`
2. Start the frontend: `cd ../website && npm run dev`
3. Update frontend API URL in `src/services/api.js`

## Tech Stack

- Node.js
- Express.js
- MongoDB (Mongoose)
- JWT Authentication
- bcryptjs (password hashing)