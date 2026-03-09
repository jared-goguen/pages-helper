# List Projects

List all Cloudflare Pages projects in the account.

## Signature

```
list_projects() 
  → {projects: Array<{name, url}>}
```

## Usage

```
list_projects()
→ {
  projects: [
    { name: "my-site", url: "https://my-site.pages.dev" },
    { name: "blog", url: "https://blog.pages.dev" }
  ]
}
```

## Environment Requirements

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN` with read access
