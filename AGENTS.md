# Pages Helper — Cloudflare Pages Publishing MCP

Publish rendered HTML to Cloudflare Pages. Handles project management, file deployment with smart deduplication, and live URL generation. The final step in the Gutenberg publishing pipeline.

## Architecture & Purpose

Pages Helper is the **deployment layer** of the Gutenberg rendering system:

```
┌─────────────────────────────────────────────────────────────┐
│ Gutenberg (Rendering Layer)                                  │
│ ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│ │ validate     │→ │ render       │→ │ snapshot     │       │
│ │ _schema      │  │ _page        │  │ _html        │       │
│ └──────────────┘  └──────────────┘  └──────────────┘       │
│ YAML → HTML      Spec → HTML      HTML → PNG               │
└────────────────────────────────────────────────┬────────────┘
                                                 │
                                          {html_path}
                                                 ↓
┌─────────────────────────────────────────────────────────────┐
│ Pages Helper (Deployment Layer) ← YOU ARE HERE              │
│ ┌──────────────┐  ┌──────────────────┐  ┌──────────────┐  │
│ │ create       │  │ deploy           │  │ list/get     │  │
│ │ _project     │→ │ _directory       │→ │ _projects    │  │
│ └──────────────┘  └──────────────────┘  └──────────────┘  │
│ Project Mgmt     File Upload         Project Discovery     │
└────────────────────────────────────────────┬───────────────┘
                                             │
                                     {CloudflareURL}
                                             ↓
                        🌍 https://short-id.project.pages.dev
```

## Tools Overview

### 1. create_project
**Setup step:** Create or verify a Cloudflare Pages project exists.

**Type Signature:**
```typescript
create_project(project_name: ProjectName) 
  → {project_name, url, created_at, status}
```

**Idempotent:** Safe to call multiple times. Returns existing project if already created.

### 2. deploy_directory
**Main step:** Upload directory of files to Cloudflare Pages and create live deployment.

**Type Signature:**
```typescript
deploy_directory(
  project_name: ProjectName,
  directory: DirectoryPath,
  branch?: string
) → {id, short_id, project_name, url, created_on, latest_stage}
```

**Smart features:**
- ✅ Reads all files recursively (no manual file listing)
- ✅ Computes MD5 hashes for deduplication
- ✅ Uploads only NEW files (saves bandwidth)
- ✅ Creates atomic deployment (all or nothing)
- ✅ Returns live HTTPS URL immediately
- ⚠️ **Important:** Directory must include `index.html` for root URL

### 3. list_projects
**Discovery step:** List all accessible Cloudflare Pages projects.

**Type Signature:**
```typescript
list_projects() 
  → {projects: Array<{name, url}>}
```

Returns all projects in the account with their base URLs.

### 4. get_project
**Introspection step:** Get details about a specific project.

**Type Signature:**
```typescript
get_project(project_name: ProjectName)
  → {name, url, created_at}
```

Returns metadata about a single project.

## Environment Variables

Required:
- `CLOUDFLARE_ACCOUNT_ID` - Your Cloudflare account ID
- `CLOUDFLARE_API_TOKEN` - API token with `Account.Pages:Write` permission

## Configuration

To find your Account ID:
1. Go to https://dash.cloudflare.com
2. Click profile → Account Settings
3. Copy Account ID

To create an API Token:
1. Go to https://dash.cloudflare.com/profile/api-tokens
2. Click "Create Token"
3. Use template: "Edit Cloudflare Workers" (includes Pages permissions)
4. Create and copy token

## Usage in Gutenberg Pipeline

```
pages/specs/demo.yaml (GutenbergSpecPath)
  ↓ gutenberg/validate
pages/rendered/demo.html (HTMLFilePath)
  ↓ gutenberg/render
pages/snapshots/demo.png (ImageFilePath)
  ↓ gutenberg/snapshot
pages/rendered (DirectoryPath)
  ↓ pages-helper/deploy_directory
https://{id}.project.pages.dev (URL)
```

## Architecture

Pages Helper enables Gutenberg to have **zero Cloudflare dependencies**:
- Gutenberg focuses on rendering (validate → render → snapshot)
- Pages Helper handles Cloudflare integration (create_project → deploy_directory)
- Type system enforces correct data flow (GutenbergSpecPath → ... → URL)

## Under the Hood

All tools use the **Cloudflare Pages Direct Upload API**:
1. Get upload JWT token
2. Compute file hashes
3. Upload only missing files (deduplication)
4. Create deployment manifest (paths → hashes)
5. Initiate atomic deployment
6. Return deployment URL

This is exactly how `wrangler pages deploy` works internally.
