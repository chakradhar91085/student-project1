# Smart Education - Backend

This folder contains a simple Express + MongoDB backend for the Smart Education starter app.

Quick start (PowerShell):

# Install dependencies
npm install

# Create a .env file based on .env.example and start the server
# In PowerShell:
# copy .env.example .env; then edit .env to set MONGO_URI and JWT_SECRET
npm run dev

Endpoints:
- POST /api/auth/signup  { name, email, password }
- POST /api/auth/login   { email, password }
- GET  /api/courses
- POST /api/courses/seed   (dev helper to create sample courses)
- POST /api/courses/progress  { courseId, lessonId }  (auth required)
- GET  /api/courses/progress  (auth required)
