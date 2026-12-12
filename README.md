# Bare-Minimum MERN Notes App (AWS Free Tier Starter)

A minimal **MongoDB + Express + React + Node.js** app designed to practice deploying a full-stack app to AWS for free.

## Structure

- `server/` — Express API (`/api/health`, `/api/notes`) + Mongoose, and serves `client/dist` in production.
- `client/` — Minimal React (Vite) UI to add and delete notes.

---

## Run Locally

### 1. Get a free MongoDB database
1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create an **M0 Free** cluster.
3. Under **Database Access**, create a database user + password.
4. Under **Network Access**, allow `0.0.0.0/0` (for testing / dynamic EC2 IP).
5. Copy the connection string.

### 2. Configure and start the backend
```bash
cd server
cp .env.example .env
# Edit .env and paste your MONGO_URI
npm install
npm run dev
```

### 3. Start the frontend (in a second terminal)
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:5000`.

---

## Deploy on AWS for Free (EC2 + MongoDB Atlas)

> **Free Tier note:** AWS gives 750 hours/month of `t2.micro` or `t3.micro` EC2 for 12 months (free tier eligible accounts).

### 1. Launch an EC2 Instance
1. Go to **AWS Console → EC2 → Launch Instance**.
2. Choose **Ubuntu Server 24.04 LTS** and instance type **`t2.micro`** (or `t3.micro` if `t2.micro` isn't available in your region — check the "Free tier eligible" badge).
3. Create/select a **Key pair (`.pem`)** to SSH in.
4. Under **Network settings**, allow:
   - **SSH (22)** from My IP
   - **HTTP (80)** from Anywhere (`0.0.0.0/0`)
   - *(Optional for direct testing)* Custom TCP **5000** from Anywhere
5. Launch the instance and note its **Public IPv4 address**.

### 2. Connect via SSH and install Node.js + PM2 + Nginx
```bash
ssh -i /path/to/your-key.pem ubuntu@<EC2_PUBLIC_IP>

# Install Node.js 22 LTS
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs git nginx

# Install PM2 to keep the Node server running in the background
sudo npm install -g pm2
```

### 3. Clone & build the app on EC2
```bash
git clone <your-repo-url> app
cd app

# Build React frontend
cd client
npm install
npm run build

# Setup backend
cd ../server
npm install
cp .env.example .env
nano .env   # Paste your MONGO_URI and set PORT=5000
```

### 4. Start the server with PM2
```bash
pm2 start index.js --name mern-app
pm2 save
pm2 startup   # Run the command it prints so the app restarts on reboot
```

### 5. Point Nginx (Port 80) to Express (Port 5000)
Edit the default Nginx site:
```bash
sudo tee /etc/nginx/sites-available/default > /dev/null <<'EOF'
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF

sudo nginx -t
sudo systemctl restart nginx
```

Now open `http://<EC2_PUBLIC_IP>` in your browser!

*(Tip: Remember to **Stop** or **Terminate** the EC2 instance when you finish practicing if you want to avoid charges after your free tier ends.)*


