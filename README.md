# MP4 Browser

Web app to browse and search `.mp4` files on your SSD.

## Run with Docker Compose

```bash
cd mp4-browser
docker compose up -d --build
```

App URL:

- http://localhost:5891

## What it does

- Lists all `.mp4` files recursively under the mounted SSD path
- Search by partial filename/path
- Quick existence check endpoint/UI

## Host path mapping

Current compose maps:

- Host: `/Volumes/X10 Pro`
- Container: `/media`

Edit `docker-compose.yml` if your SSD path changes.

## GitHub deploy (repo source)

This app reads local files from your SSD, so GitHub Pages is not suitable for running it.
Use GitHub to host source code, then run via Docker on your machine/server.

Example:

```bash
git init
git add .
git commit -m "Initial mp4 browser"
gh repo create open-chowdah/mp4-browser --public --source=. --remote=origin --push
```
