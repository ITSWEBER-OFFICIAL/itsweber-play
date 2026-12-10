# Unraid Installation

> 🇩🇪 [Deutsche Version](de/02-installation-unraid.md)

---

## Community Apps (Recommended)

The easiest way to install ITSWEBER Play on Unraid is through the Community Apps plugin.

1. Open the Unraid web UI and go to the **Apps** tab.
2. Search for **ITSWEBER Play**.
3. Click **Install** on the ITSWEBER Play card.
4. The template editor opens. Configure the following fields:

| Variable | Default | Description |
|----------|---------|-------------|
| `BASE_URL` | `http://tower:3000` | Public URL of your instance. Use the real domain if behind a reverse proxy. |
| `INITIAL_ADMIN_EMAIL` | *(your email)* | Email address for the admin account created on first run. |
| `Host Port` | `3000` | Port on the Unraid host that maps to the container's port 3000. |

5. Click **Apply**. Unraid pulls the image and starts the container.

---

## Manual Template Installation

If ITSWEBER Play is not yet available in the Community Apps store, you can install the template manually:

1. Download `itsweber-play.xml` from the [GitHub repository](https://github.com/ITSWEBER-OFFICIAL/itsweber-play/tree/main/docker/unraid).
2. Copy it to `/boot/config/plugins/dockerMan/templates-user/` on your Unraid server.
3. Go to **Docker** tab → **Add Container** — the ITSWEBER Play template will now appear in the template dropdown.
4. Proceed with the configuration as described above.

---

## Data Persistence

All application data (database, video files, thumbnails, configuration) is stored inside the container at `/data`. Unraid maps this to the appdata share by default:

```
/mnt/user/appdata/itsweber-play/
```

Do not delete this folder — it contains your Postgres database and all MinIO object storage. Back it up regularly using Unraid's built-in backup tools or the scripts in `scripts/` of the repository.

---

## First Run

After the container starts (allow 20–30 seconds for internal services to initialize):

1. Navigate to `http://[unraid-ip]:3000` in your browser.
2. The first-run wizard will guide you through admin account creation and basic instance setup.

---

## Updating

ITSWEBER Play uses the `:main` tag which tracks the latest stable release.

1. Go to the **Docker** tab in Unraid.
2. Click the container name **itsweber-play**.
3. Select **Check for Updates**.
4. If an update is available, click **Update**.

The container restarts with the new image. Prisma migrations run automatically on startup — no manual steps required.

---

## Reverse Proxy

For HTTPS and a clean domain name, place ITSWEBER Play behind a reverse proxy.

### Nginx Proxy Manager

Add a new proxy host:

- **Domain name:** `play.example.com`
- **Scheme:** `http`
- **Forward hostname:** `[unraid-ip]`
- **Forward port:** `3000`
- Enable **Block Common Exploits** and **Websockets Support**
- Request a Let's Encrypt certificate on the SSL tab

Set `BASE_URL=https://play.example.com` in the container template and restart.

### Traefik (Unraid community Traefik plugin)

Add these labels to the container via the Extra Parameters field:

```
--label traefik.enable=true
--label traefik.http.routers.play.rule=Host(`play.example.com`)
--label traefik.http.routers.play.entrypoints=websecure
--label traefik.http.routers.play.tls.certresolver=letsencrypt
--label traefik.http.services.play.loadbalancer.server.port=3000
```
