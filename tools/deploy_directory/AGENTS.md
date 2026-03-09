# Deploy Directory

Deploy a directory to Cloudflare Pages using Direct Upload API. Auto-creates project if needed. This is the final step in the Gutenberg → Pages Helper publishing pipeline.

## Type Signature

```
deploy_directory(
  project_name: ProjectName,           # Cloudflare Pages project (creates if needed)
  directory: DirectoryPath,             # Directory with files to deploy (recursive)
  branch?: string                       # Optional preview branch (defaults to main)
) → {
  id: string,                           # Full deployment UUID
  short_id: string,                     # Short ID used in URL
  project_name: string,
  url: CloudflareURL,                   # Live HTTPS URL
  created_on: ISO8601,                  # Deployment timestamp
  latest_stage: {name, status}          # Current pipeline stage
}
```

## Usage Example

```javascript
deploy_directory(
  project_name="my-site",
  directory="/home/jared/source/pages/rendered",
  branch="main"
)
→ {
  id: "fc6247ae-8b5e-42c6-9b75-a401c35cebd9",
  short_id: "fc6247ae",
  project_name: "my-site",
  url: "https://fc6247ae.my-site.pages.dev",
  created_on: "2026-03-09T00:42:28.137766Z",
  latest_stage: {name: "deploy", status: "success"}
}
```

## Key Behaviors

**Idempotent:** Safe to call multiple times. Same inputs = same deployment (or reuses existing).

**Auto-project-creation:** If project doesn't exist, creates it automatically.

**Smart file handling:**
1. Reads all files from directory recursively
2. Computes MD5 hashes for each file
3. Uploads only NEW files (Cloudflare deduplicates via hashes)
4. Creates atomic deployment manifest (all or nothing)

**Important:** Directory must include `index.html` for root URL access. Without it, accessing the deployment URL returns 404.

## Pipeline Context

Complete Gutenberg → Pages Helper publishing flow:

```
YAML Spec
  ↓ gutenberg_validate_schema
Validated spec
  ↓ gutenberg_render_page
HTML files (rendered/)
  ↓ gutenberg_snapshot_html
PNG screenshots (snapshots/)
  ↓ pages_helper_deploy_directory ← YOU ARE HERE
🌍 https://{short_id}.{project}.pages.dev
```

## Output Field Reference

| Field | Meaning |
|-------|---------|
| `id` | Full UUID of this deployment |
| `short_id` | 8-char short ID (used in URL) |
| `url` | Live, publicly accessible HTTPS URL |
| `created_on` | ISO 8601 timestamp |
| `latest_stage` | Current pipeline status (queued → deploy → success/failure) |

## Environment Requirements

- `CLOUDFLARE_ACCOUNT_ID` - Your Cloudflare account ID (find at dash.cloudflare.com)
- `CLOUDFLARE_API_TOKEN` - API token with `Account.Pages:Write` permission

## Troubleshooting

**Q: Deployment URL returns 404**  
A: Your directory is missing `index.html`. Cloudflare Pages serves this at the root URL. Ensure it exists in the directory being deployed.

**Q: What if deployment fails?**  
A: Check `latest_stage.status`. Possible values: idle, active, success, failure. API will throw error with Cloudflare error message.

**Q: Can I deploy multiple times per project?**  
A: Yes! Each call creates a new deployment with a new short_id. Previous deployments remain accessible at their URLs.
