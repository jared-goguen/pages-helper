# Pages Helper

Cloudflare Pages helper MCP for publishing rendered content with automatic project management and deployment.

## Installation

```bash
cd pages-helper
bun install
```

## Development

Start the server:
```bash
bun run src/index.ts
```

Run tests:
```bash
bun test
```

## Tools

- **create_project** - Create or verify a Cloudflare Pages project
- **deploy** - Deploy a directory to Cloudflare Pages
- **list_projects** - List all projects in the account
- **get_project** - Get details about a specific project

See [AGENTS.md](./AGENTS.md) for complete documentation.

## Configuration

Set environment variables:
```bash
export CLOUDFLARE_ACCOUNT_ID="your-account-id"
export CLOUDFLARE_API_TOKEN="your-api-token"
```

The API token needs `Account.Pages:Write` permission.

## Integration with Gutenberg

Pages Helper completes the Gutenberg publishing pipeline:

1. **Gutenberg** handles rendering:
   - `validate` - Check YAML spec
   - `render` - Generate HTML
   - `snapshot` - Capture screenshot

2. **Pages Helper** handles publishing:
   - `create_project` - Set up Pages project
   - `deploy` - Publish rendered files
   - `list_projects` - Discover projects
   - `get_project` - Get project details

## Type Flow

```
GutenbergSpecPath (YAML)
  ↓ validate (gutenberg)
HTMLFilePath (rendered HTML)
  ↓ render (gutenberg)
ImageFilePath (screenshot)
  ↓ snapshot (gutenberg)
DirectoryPath (pages/rendered/)
  ↓ deploy (pages-helper)
URL (live website)
```

## Architecture

Pages Helper separates concerns:
- **Gutenberg**: Rendering only (no Cloudflare dependency)
- **Pages Helper**: Cloudflare integration only
- **Type System**: Enforces correct pipeline sequencing

See [AGENTS.md](./AGENTS.md) for architectural details.
