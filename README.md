# 📸 PhotoVault — Personal Photo Studio

A full-stack self-hosted photo management system with AI-powered face detection, labeling, and smart search. Professional photography studio quality.

**Built with:** Node.js, Express, PostgreSQL, React (Vite), AWS S3, AWS Rekognition, BullMQ/Redis, Sharp

---

## Prerequisites

- **Node.js** 18+ — [Download](https://nodejs.org/)
- **Docker Desktop** — [Download](https://www.docker.com/products/docker-desktop/) (for PostgreSQL + Redis)
- **AWS Account** — Free tier works for getting started
- **Git** (optional)

---

## 1. AWS Setup

### Create S3 Bucket

1. Go to [AWS S3 Console](https://s3.console.aws.amazon.com/)
2. Click **Create bucket**
3. Bucket name: `photovault-photos` (or your choice)
4. Region: `us-east-1` (or your preferred region)
5. **Block all public access**: ✅ Enabled (keep this on)
6. **Bucket Versioning**: Enable (recommended)
7. Click **Create bucket**

### Create IAM User

1. Go to [IAM Console](https://console.aws.amazon.com/iam/)
2. Click **Users** → **Create user**
3. Username: `photovault-app`
4. Click **Next** → **Attach policies directly**
5. Attach these policies:
   - `AmazonS3FullAccess`
   - `AmazonRekognitionFullAccess`
6. Click **Create user**
7. Click on the user → **Security credentials** → **Create access key**
8. Choose **Application running outside AWS**
9. **Save your Access Key ID and Secret Access Key** — you'll need them next

---

## 2. Local Setup

### Clone / Unzip the Project

```bash
# If you have the zip file:
# Unzip photovault.zip to a directory of your choice

cd photovault
```

### Start PostgreSQL & Redis (Docker)

```bash
docker-compose up -d
```

This starts:
- PostgreSQL on port `5432`
- Redis on port `6379`

### Backend Setup

```bash
cd backend
npm install
```

### Configure Environment

```bash
# Copy the example env file
copy .env.example .env    # Windows
# cp .env.example .env    # Mac/Linux
```

Open `backend/.env` and fill in your values:

```env
PORT=3001
DATABASE_URL=postgresql://postgres:password@localhost:5432/photovault
REDIS_URL=redis://localhost:6379
JWT_SECRET=replace-with-a-long-random-string-here
JWT_EXPIRES_IN=7d

AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=AKIA... (your key from IAM)
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_S3_BUCKET=photovault-photos
AWS_REKOGNITION_COLLECTION_ID=photovault-faces

FRONTEND_URL=http://localhost:5173
```

### Run Database Migrations

```bash
npm run migrate
```

### (Optional) Seed Demo Data

```bash
npm run seed
```

Creates a demo user: `demo@photovault.app` / `demo1234`

### Frontend Setup

```bash
cd ../frontend
npm install
```

---

## 3. Running the App

You need **3 terminals**:

### Terminal 1 — Backend API

```bash
cd backend
npm run dev
```

Runs on `http://localhost:3001`

### Terminal 2 — Background Worker

```bash
cd backend
npm run worker
```

Processes AI analysis jobs (face detection, labeling, etc.)

### Terminal 3 — Frontend

```bash
cd frontend
npm run dev
```

Runs on `http://localhost:5173`

---

## 4. First Run

1. Open **http://localhost:5173**
2. Click **Create an account** and register
3. Navigate to **Upload** and drag-drop some photos
4. Watch the AI processing happen automatically:
   - Face detection
   - Object/scene labeling (50+ labels per photo)
   - Content moderation
   - Aesthetic scoring
5. Browse your **Library**, check **People** for detected faces
6. Create **Albums** to organize your collection
7. **Share** photos with password-protected links

---

## 5. Features Overview

| Feature | Description |
|---------|-------------|
| 📤 Upload | Drag-drop, batch (20 files), progress bars |
| 🏷️ Auto-tagging | AWS Rekognition detects objects, scenes, labels |
| 👤 Face detection | Auto-detect and cluster faces, name people |
| 🔍 Smart search | Search by tags, people, camera, keywords |
| 📁 Albums | Organize photos into collections |
| 🔗 Share links | Password-protected, expiring share URLs |
| 📊 Dashboard | Stats, top tags, camera breakdown |
| ⭐ Aesthetic score | AI-calculated quality scoring |
| 🖼️ Masonry grid | Beautiful responsive photo layout |
| 🛡️ Moderation | Auto-flag sensitive content |

---

## 6. Production Deployment

### Using PM2 (Process Manager)

```bash
npm install -g pm2

# Start backend
cd backend
pm2 start src/index.js --name photovault-api

# Start worker
pm2 start src/services/worker.js --name photovault-worker

# Build frontend
cd ../frontend
npm run build
```

### Nginx Config (serve frontend + proxy API)

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Frontend
    root /path/to/photovault/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # API proxy
    location /api {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        client_max_body_size 50M;
    }
}
```

### Environment Variables in Production

- Set a **strong** `JWT_SECRET` (64+ random characters)
- Use **managed PostgreSQL** (AWS RDS, Supabase, etc.)
- Use **managed Redis** (AWS ElastiCache, Upstash, etc.)
- Set `FRONTEND_URL` to your production domain

---

## Project Structure

```
photovault/
├── backend/
│   ├── src/
│   │   ├── index.js          ← Express entry point
│   │   ├── db/               ← Pool + migrations
│   │   ├── middleware/        ← Auth + Upload
│   │   ├── routes/            ← All REST endpoints
│   │   ├── services/          ← S3, Rekognition, Sharp, BullMQ
│   │   └── migrations/       ← SQL schema
│   ├── package.json
│   └── .env.example
├── frontend/
│   └── src/
│       ├── pages/             ← 10 page components
│       ├── components/        ← Reusable UI components
│       ├── hooks/             ← React Query hooks
│       ├── store/             ← Zustand state
│       ├── api/               ← Axios client
│       └── styles/            ← Global, components, animations CSS
├── scripts/                   ← Setup + seed
├── docker-compose.yml         ← PostgreSQL + Redis
└── README.md
```

---

*Crafted by Rahul*
