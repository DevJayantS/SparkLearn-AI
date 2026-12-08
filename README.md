# SparkLearn AI — Quiz & Course Generator

A simple, full-stack AI Course and Quiz Generator built with **React**, **Node.js (Express)**, and the **Google Gemini API** (`@google/genai`).

## Features

- **Course Generator**: Generate structured multi-module courses with learning objectives, key concepts, lesson content, practical exercises, and per-module quick checks. Track module completion and export courses as Markdown.
- **Quiz Generator**: Create standalone quizzes (Multiple Choice, True/False, or Mixed) or generate a quiz directly from a generated course. Includes interactive answer checking, explanations, progress bar, and final score review.
- **Saved Library**: Save generated courses and quizzes locally in `localStorage` for quick revisiting.
- **Light / Dark Mode**: Respects system color preference by default with an accessible theme toggle.

## Project Structure

- `server/` — Node.js + Express backend calling Gemini API with structured JSON schemas (`responseSchema`)
- `client/` — React + Vite frontend with proxy to `/api`
- `scripts/dev.mjs` — Runs both backend and frontend dev servers together

## Setup & Run

1. **Configure your Gemini API key** in `server/.env`:
   ```sh
   cp server/.env.example server/.env
   ```
   Edit `server/.env` and set `GEMINI_API_KEY=your_actual_key`.
   *(Alternatively, you can click **Set API Key** in the web UI header to pass a session key.)*

2. **Install dependencies** (if not already installed):
   ```sh
   npm run install:all
   ```

3. **Start both servers in development mode**:
   ```sh
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend: `http://localhost:3001`

## Verification Commands

- Run backend unit/API tests:
  ```sh
  npm test
  ```
- Build frontend for production:
  ```sh
  npm run build
  ```
