import { serve } from "mcp-core";

await serve({
  name: "pages-helper",
  version: "1.0.0",
  serverDir: import.meta.dir,
});
