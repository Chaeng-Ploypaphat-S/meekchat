# ChatApp — Real-time Messenger with AI

A full-stack real-time chat app with AI assistant and semantic search.

## Stack

- **Frontend**: React + Vite + TailwindCSS + Zustand
- **Backend**: Node.js + Express + Socket.io
- **Database**: PostgreSQL + pgvector (for embeddings)
- **Auth**: JWT
- **AI**: OpenAI GPT-4o-mini + LangChain + RAG (semantic search over messages)

## Features

- Real-time messaging via WebSockets
- JWT authentication (register/login)
- Create rooms and invite members
- Typing indicators
- Message history with infinite scroll
- Semantic search over messages (pgvector + OpenAI embeddings)
- `@ai <question>` — ask the AI assistant, which uses RAG over room history to answer

## Getting Started

### Prerequisites

- Docker + Docker Compose
- An OpenAI API key

### Run with Docker

```bash
cp server/.env.example server/.env
# Add your OPENAI_API_KEY to server/.env

OPENAI_API_KEY=your_key docker-compose up --build
```

App will be at http://localhost:3000

### Run locally (dev)

**Backend:**
```bash
cd server
cp .env.example .env   # fill in values
npm install
npm run dev
```

**Frontend:**
```bash
cd client
npm install
npm run dev
```

## AI Usage

In any chat room, type:
```
@ai What did we discuss about the deployment?
```

The AI will use RAG to search relevant messages in the room and answer based on that context.

The semantic search button (🔍) in the chat header also lets you search messages by meaning, not just keywords.
