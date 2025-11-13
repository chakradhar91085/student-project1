# Sahayak — AI for Teachers

This is a small local project that provides an AI teaching assistant (chatbot) and worksheet generator using the Gemini API.

Contents
- `index.html` — Frontend UI for the chatbot and tools
- `style.css` — Styles used by the UI
- `script.js` — Frontend JavaScript (may be empty or used to call the backend)
- `server.mjs` — Express backend (handles requests to Gemini API)
- `worksheet.html` — Worksheet generator UI

Quick start
1. Install dependencies (if needed):

```powershell
npm install express node-fetch@2 cors
```

2. Run the server:

```powershell
# from project root
node server.mjs
```

3. Open `http://localhost:3000` in your browser.

Pushing to GitHub
1. Create an empty repository on GitHub (do not add README/license there).
2. In this project folder run:

```powershell
git remote add origin https://github.com/<your-username>/<repo>.git
git branch -M main
git push -u origin main
```

If your repo is private or you use 2FA, use a personal access token (PAT) when prompted for a password.

Notes
- Do NOT commit your Gemini API key. Use request headers or environment variables when running the server.
- If you want me to add the remote and push for you, provide the repository HTTPS URL and confirm you want me to run the push command from this environment.

License
MIT
# Sahayak - AI for Teachers

Sahayak is an AI-powered teaching assistant that provides clear, concise explanations for various topics.

## Features

- Simple and intuitive user interface
- Powered by Google's Gemini AI model
- Provides clear explanations for educational topics

## Setup and Running

### Prerequisites

- Node.js installed on your system
- NPM (Node Package Manager)

### Installation

1. Clone or download this repository
2. Navigate to the project directory
3. Install dependencies:

```bash
npm install
```

### Running the Application

1. Start the server:

```bash
npm start
```

2. Open your browser and navigate to:

```
http://localhost:3000
```

## Troubleshooting

If you encounter a 404 error:

1. Make sure the server is running at http://localhost:3000
2. Ensure you're accessing the application through the server URL (http://localhost:3000) and not opening the HTML file directly
3. Check the browser console for any JavaScript errors

## API Usage

The application uses Google's Gemini API for generating explanations. The API key is included in the server code.