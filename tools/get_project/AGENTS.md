# Get Project

Get details about a specific Cloudflare Pages project.

## Signature

```
get_project(project_name: ProjectName)
  → {name, url, created_at}
```

## Usage

```
get_project(project_name="my-site")
→ {
  name: "my-site",
  url: "https://my-site.pages.dev",
  created_at: "2026-03-08T20:30:00Z"
}
```

## Environment Requirements

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN` with read access
