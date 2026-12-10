# Docker Installation

> 🇩🇪 [Deutsche Version](de/03-installation-docker.md)

---

## docker-compose.yml

Create a `docker-compose.yml` file with the following content:

```yaml
services:
  play:
    image: ghcr.io/itsweber-official/itsweber-play:main
    container_name: itsweber-play
    restart: unless-stopped
    ports:
      - "3000:3000"
    volumes:
      - play-data:/data
    environment:
      BASE_URL: "https://play.example.com"
      INITIAL_ADMIN_EMAIL: "admin@example.com"

volumes:
  play-data:
```

Replace `BASE_URL` with your actual public URL and `INITIAL_ADMIN_EMAIL` with your real email address. See [Configuration](30-configuration.md) for additional environment variables (SMTP, S3 overrides, etc.).

---

## Start

```bash
docker compose up -d
```

The container starts all internal services via s6-overlay. Allow 20–30 seconds on the first run while Postgres initializes and Prisma migrations run.

---

## Logs

```bash
docker compose logs -f play
```

To inspect a specific internal service:

```bash
docker compose exec play s6-log /run/service/api
```

---

## Stop / Remove

```bash
# Stop (keeps data)
docker compose down

# Stop and remove volumes (DESTROYS ALL DATA)
docker compose down -v
```

---

## Reverse Proxy Configs

HTTPS is required for production use. Run ITSWEBER Play on port 3000 and terminate TLS at the reverse proxy.

### Nginx

```nginx
server {
    listen 443 ssl;
    server_name play.example.com;

    ssl_certificate     /etc/letsencrypt/live/play.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/play.example.com/privkey.pem;

    client_max_body_size 0;  # Allow large video uploads

    location / {
        proxy_pass         http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade $http_upgrade;
        proxy_set_header   Connection "upgrade";
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_read_timeout 300s;
    }
}
```

### Traefik

Add these labels to the `play` service in your compose file:

```yaml
labels:
  - "traefik.enable=true"
  - "traefik.http.routers.play.rule=Host(`play.example.com`)"
  - "traefik.http.routers.play.entrypoints=websecure"
  - "traefik.http.routers.play.tls.certresolver=letsencrypt"
  - "traefik.http.services.play.loadbalancer.server.port=3000"
```

Remove the `ports` mapping from the compose file when Traefik manages routing.

### Caddy

```
play.example.com {
    reverse_proxy localhost:3000 {
        header_up X-Forwarded-Proto {scheme}
    }
}
```

Caddy handles HTTPS automatically via Let's Encrypt.

---

## HTTPS

HTTPS is strongly recommended for any production deployment:

- Browser upload APIs (`fetch` with `ReadableStream`) require a secure context.
- Session cookies with `SameSite=Lax` behave correctly only over HTTPS.
- HLS stream signing relies on the `BASE_URL` scheme being `https`.

Set `BASE_URL` to your `https://` URL and restart the container after configuring TLS at the reverse proxy.

---

## Updates

```bash
docker compose pull
docker compose up -d
```

The container runs Prisma migrations automatically on startup. No manual database steps are required between versions.
