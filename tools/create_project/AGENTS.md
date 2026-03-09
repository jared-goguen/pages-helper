# Create Project

Create or verify a Cloudflare Pages project. Idempotent — returns existing project if it already exists.

## Signature

```
create_project(project_name: ProjectName) 
  → {project_name, url, created_at, status}
```

## Usage

```
create_project(project_name="my-site")
→ {
  project_name: "my-site",
  url: "https://my-site.pages.dev",
  created_at: "2026-03-08T20:30:00Z",
  status: "created"
}
```

## Behavior

- If project doesn't exist: Creates it, returns `status: "created"`
- If project exists: Returns it as-is, returns `status: "existing"`
- Idempotent: Safe to call multiple times

## Environment Requirements

- `CLOUDFLARE_ACCOUNT_ID` - Your Cloudflare account ID
- `CLOUDFLARE_API_TOKEN` - API token with `Account.Pages:Write`
