# Free hosting: Oracle Cloud "Always Free" VM

One free virtual server runs the website **and** the API from a single process, with a real disk so the
database and uploads survive restarts. You stop using Vercel for this project.

**Honest caveats:** Oracle asks for a bank card to verify your identity (Always Free resources are not
charged, but check the Oracle console says "Always Free" on everything you create); creating the VM sometimes
fails with "out of host capacity" (just retry later or try another availability domain); Oracle can reclaim a
VM that sits almost idle for 7 days, so keep the nightly backups and download a copy now and then.
If you cannot get an Oracle account, the other free route is an old PC/laptop at the school plus a free
Cloudflare Tunnel (ask and I will write that guide).

## 1. Free domain name (2 minutes)
Go to duckdns.org, sign in, create a name such as `awutumanprep` → `awutumanprep.duckdns.org`. You will point it at
the server's IP in step 3.

## 2. Create the VM
1. Sign up at cloud.oracle.com (choose the nearest home region – you cannot change it later).
2. Compute → Instances → Create instance. Image: **Ubuntu 24.04**. Shape: **Ampere (VM.Standard.A1.Flex)**
   with 1–2 OCPU and 6–12 GB RAM (all within Always Free). Add your SSH public key (or let Oracle generate and
   download one).
3. After it starts, copy the **public IP**.
4. Open the web ports: Networking → your VCN → Security Lists → Default → **Add ingress rules**: source `0.0.0.0/0`,
   TCP, destination ports `80` and `443`.

## 3. Point the domain
In duckdns.org put the public IP next to your name and click update.

## 4. Install (about 10 minutes)
Push this project to GitHub first (the `deploy/` folder must be in it). Then:
```bash
ssh ubuntu@YOUR_IP
git clone https://github.com/YOUR_USER/school-website.git /tmp/s && sudo bash /tmp/s/deploy/setup.sh awutumanprep.duckdns.org https://github.com/YOUR_USER/school-website.git
```
(For a private repo use a URL with a personal access token: `https://TOKEN@github.com/YOUR_USER/school-website.git`.)
The script prints the first admin login. Open `https://awutumanprep.duckdns.org` – HTTPS is automatic.

## 5. Afterwards
- **Update the site:** push to GitHub, then `sudo bash /opt/school/deploy/update.sh`.
- **Logs:** `journalctl -u school-api -f` (password-reset links appear here until SMTP is configured).
- **Email:** edit `/opt/school/server/.env`, add the `SMTP_*` lines from `server/.env.example`, then `sudo systemctl restart school-api`.
  A free option is a Gmail account with an App Password (`SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_SECURE=true`).
- **Backups:** run nightly into `/opt/school/server/data/backups/`. Download them with
  `scp ubuntu@YOUR_IP:/opt/school/server/data/backups/* .`
- **Vercel:** delete or ignore the Vercel project; `REACT_APP_API_URL` stays empty because site and API share one address.
