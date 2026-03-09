/**
 * Deploy a directory to Cloudflare Pages with automatic project creation.
 * 
 * Requires environment variables:
 * - CLOUDFLARE_ACCOUNT_ID: Your account ID (find at https://dash.cloudflare.com)
 * - CLOUDFLARE_API_TOKEN: API token with "Account.Pages:Write" permission
 * 
 * If either is missing, function throws immediately with clear error instructions.
 * Check cf.ts getConfig() function for detailed error messages.
 */

import { createHash } from "crypto";
import { getConfig, cfFetch } from "../../src/cf.js";
import { promises as fs } from "fs";
import { join } from "path";

function mimeType(path: string): string {
  if (path.endsWith(".css")) return "text/css";
  if (path.endsWith(".js")) return "application/javascript";
  if (path.endsWith(".json")) return "application/json";
  if (path.endsWith(".png")) return "image/png";
  if (path.endsWith(".svg")) return "image/svg+xml";
  return "text/html";
}

async function readDirectory(dirPath: string): Promise<Record<string, string>> {
  const files: Record<string, string> = {};

  async function walkDir(currentPath: string, relativePath: string = "") {
    const entries = await fs.readdir(currentPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = join(currentPath, entry.name);
      const relPath = relativePath ? `${relativePath}/${entry.name}` : entry.name;

      if (entry.isDirectory()) {
        await walkDir(fullPath, relPath);
      } else if (entry.isFile()) {
        const content = await fs.readFile(fullPath, "utf8");
        const normalizedPath = `/${relPath.replace(/\\/g, "/")}`;
        files[normalizedPath] = content;
      }
    }
  }

  await walkDir(dirPath);
  return files;
}

async function cfAssetFetch(path: string, jwt: string, options: RequestInit = {}): Promise<unknown> {
  const url = `https://api.cloudflare.com/client/v4${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${jwt}`,
      ...(options.headers ?? {}),
    },
  });
  const json = (await res.json()) as { success: boolean; result: unknown; errors: { message: string }[] };
  if (!json.success) {
    const msg = json.errors?.map((e) => e.message).join(", ") ?? "Unknown error";
    throw new Error(msg);
  }
  return json.result;
}

export async function handler(input: Record<string, unknown>) {
  const { accountId, apiToken } = getConfig();

  const projectName = input.project_name as string;
  const directory = input.directory as string;
  const branch = input.branch as string | undefined;

  if (!projectName) throw new Error("'project_name' is required");
  if (!directory) throw new Error("'directory' is required");

  // Ensure project exists
  try {
    await cfFetch(`/accounts/${accountId}/pages/projects/${projectName}`);
  } catch {
    // Create if doesn't exist
    await cfFetch(`/accounts/${accountId}/pages/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: projectName, production_branch: "main" }),
    });
  }

  // Read all files
  const files = await readDirectory(directory);

  if (Object.keys(files).length === 0) {
    throw new Error(`No files found in directory: ${directory}`);
  }

  // Build file entries with hashes
  const fileEntries = Object.entries(files).map(([rawPath, content]) => {
    const path = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
    const hash = createHash("md5").update(content, "utf8").digest("hex");
    const base64 = Buffer.from(content, "utf8").toString("base64");
    return { path, hash, base64, content };
  });

  // Get upload JWT
  const { jwt } = await cfFetch<{ jwt: string }>(
    `/accounts/${accountId}/pages/projects/${projectName}/upload-token`
  );

  // Check missing hashes
  const allHashes = fileEntries.map((f) => f.hash);
  const missingHashes = await cfAssetFetch(
    `/pages/assets/check-missing`,
    jwt,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hashes: allHashes }),
    }
  ) as string[];

  // Upload missing files
  if (missingHashes.length > 0) {
    const payload = fileEntries
      .filter((f) => missingHashes.includes(f.hash))
      .map((f) => ({
        key: f.hash,
        value: f.base64,
        metadata: { contentType: mimeType(f.path) },
        base64: true,
      }));

    await cfAssetFetch(`/pages/assets/upload`, jwt, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }

  // Upsert hashes
  await cfAssetFetch(`/pages/assets/upsert-hashes`, jwt, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ hashes: allHashes }),
  });

  // Create deployment
  const manifest: Record<string, string> = {};
  for (const { path, hash } of fileEntries) {
    manifest[path] = hash;
  }

  const formData = new FormData();
  formData.append("manifest", JSON.stringify(manifest));
  if (branch) formData.append("branch", branch);

  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/pages/projects/${projectName}/deployments`;
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiToken}` },
    body: formData,
  });

  const json = (await res.json()) as {
    success: boolean;
    result: unknown;
    errors: { message: string }[];
  };

  if (!json.success) {
    const msg = json.errors?.map((e) => e.message).join(", ") ?? "Unknown error";
    throw new Error(msg);
  }

  return {
    content: [{ type: "text" as const, text: JSON.stringify(json.result, null, 2) }],
  };
}
