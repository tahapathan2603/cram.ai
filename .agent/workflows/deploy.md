---
description: Deploy frontend to Vercel with Cloudflare Tunnel for backend
---

# Vercel + Cloudflare Tunnel Deployment

This workflow deploys your frontend to Vercel (free) while exposing your local Mac M4 backend via Cloudflare Tunnel (free).

## Architecture

```
[Users] --> [Vercel (Frontend)] --> [Cloudflare Tunnel] --> [Your Mac (Backend)]
```

---

## Step 1: Install Cloudflare Tunnel

// turbo
```bash
brew install cloudflared
```

---

## Step 2: Start Your Local Backend

Make sure your backend is running:

```bash
cd /Users/tahapathan/Downloads/Projects/ratta.ai/backendapp
python3 run_local.py --server
```

The server should be running on `http://localhost:8000`

---

## Step 3: Create Cloudflare Tunnel

Open a **new terminal** and run:

```bash
cloudflared tunnel --url http://localhost:8000
```

This will output a URL like:
```
https://random-name-here.trycloudflare.com
```

**Copy this URL** - you'll need it for Vercel.

> **Note**: This is a "quick tunnel" - no account needed! The URL changes each time you restart cloudflared.

---

## Step 4: Deploy Frontend to Vercel

### Option A: Using Vercel CLI (Recommended)

// turbo
```bash
cd /Users/tahapathan/Downloads/Projects/ratta.ai/frontend
npm i -g vercel
```

Then deploy:

```bash
vercel
```

During the prompts:
- Link to existing project? **No**
- Project name: **ratta-ai** (or your choice)
- Directory: **./** (current directory)
- Detected framework: **Vite** ✓

### Option B: GitHub Integration

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Import your repository
4. Vercel auto-detects Vite and configures build

---

## Step 5: Configure Environment Variable on Vercel

1. Go to your Vercel project dashboard
2. Navigate to **Settings → Environment Variables**
3. Add:
   - **Name**: `VITE_BACKEND_URL`
   - **Value**: `https://your-tunnel.trycloudflare.com` (your Cloudflare URL)
4. **Redeploy** your project for changes to take effect

---

## Step 6: Using a Persistent Tunnel (Optional)

For a permanent URL that doesn't change:

1. Create a free Cloudflare account at [cloudflare.com](https://cloudflare.com)
2. Authenticate: `cloudflared login`
3. Create a named tunnel: `cloudflared tunnel create ratta-backend`
4. Run with fixed name: `cloudflared tunnel run ratta-backend`

This gives you a stable URL: `https://ratta-backend.your-account.cloudflareaccess.com`

---

## Daily Workflow

When you want your deployed app to work:

1. Start backend: `python3 run_local.py --server`
2. Start tunnel: `cloudflared tunnel --url http://localhost:8000`
3. If URL changed, update `VITE_BACKEND_URL` in Vercel and redeploy

---

## Troubleshooting

### CORS Errors
Your backend already has CORS configured for `*` origins, so this should work.

### Tunnel Not Working
- Check if backend is running: `curl http://localhost:8000/`
- Check tunnel status in the cloudflared terminal output

### Changes Not Reflecting
- Run `vercel --prod` to force production deployment
- Clear browser cache

---

## Costs

| Service | Cost |
|---------|------|
| Vercel (Hobby) | **Free** |
| Cloudflare Tunnel | **Free** |
| Your Mac running backend | Electricity only |

**Total: $0/month** ✅
