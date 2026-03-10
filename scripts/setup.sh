#!/bin/bash
# PhotoVault — One-command setup script

set -e

echo "╔══════════════════════════════════════╗"
echo "║   📸 PhotoVault Setup                ║"
echo "╚══════════════════════════════════════╝"
echo ""

# Check Docker
if ! command -v docker &> /dev/null; then
  echo "❌ Docker is not installed. Please install Docker first."
  exit 1
fi

# Start PostgreSQL and Redis
echo "🐳 Starting PostgreSQL & Redis containers..."
docker-compose up -d

# Wait for PostgreSQL
echo "⏳ Waiting for PostgreSQL to be ready..."
sleep 5

# Backend setup
echo "📦 Installing backend dependencies..."
cd backend
cp -n .env.example .env 2>/dev/null || true
npm install

echo "🗄️  Running database migrations..."
npm run migrate

cd ..

# Frontend setup
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
cd ..

echo ""
echo "╔══════════════════════════════════════╗"
echo "║   ✅ Setup Complete!                 ║"
echo "╠══════════════════════════════════════╣"
echo "║                                      ║"
echo "║   1. Edit backend/.env with your     ║"
echo "║      AWS credentials                 ║"
echo "║                                      ║"
echo "║   2. Start the backend:              ║"
echo "║      cd backend && npm run dev       ║"
echo "║                                      ║"
echo "║   3. In a new terminal, start the    ║"
echo "║      worker:                         ║"
echo "║      cd backend && npm run worker    ║"
echo "║                                      ║"
echo "║   4. In another terminal, start the  ║"
echo "║      frontend:                       ║"
echo "║      cd frontend && npm run dev      ║"
echo "║                                      ║"
echo "║   5. Open http://localhost:5173      ║"
echo "║                                      ║"
echo "╚══════════════════════════════════════╝"
