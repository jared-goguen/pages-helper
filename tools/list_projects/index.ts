/**
 * List all Cloudflare Pages projects in the account.
 * 
 * Requires environment variables:
 * - CLOUDFLARE_ACCOUNT_ID: Your account ID (find at https://dash.cloudflare.com)
 * - CLOUDFLARE_API_TOKEN: API token with "Account.Pages:Write" permission
 * 
 * If either is missing, handler throws immediately with clear error instructions.
 */

import { getConfig, cfFetch } from "../../src/cf.js";

export async function handler() {
  const { accountId } = getConfig();

  const projects = await cfFetch<Array<{
    name: string;
    domains: string[];
  }>>(`/accounts/${accountId}/pages/projects`);

  const result = projects.map((p) => ({
    name: p.name,
    url: p.domains[0] || `https://${p.name}.pages.dev`,
  }));

  return {
    content: [{
      type: "text" as const,
      text: JSON.stringify({ projects: result }),
    }],
  };
}
