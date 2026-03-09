export function getConfig() {
    const accountId = Bun.env.CLOUDFLARE_ACCOUNT_ID;
    const apiToken = Bun.env.CLOUDFLARE_API_TOKEN;
    if (!accountId)
        throw new Error("CLOUDFLARE_ACCOUNT_ID environment variable is not set");
    if (!apiToken)
        throw new Error("CLOUDFLARE_API_TOKEN environment variable is not set");
    return { accountId, apiToken };
}
export async function cfFetch(path, options = {}) {
    const { apiToken } = getConfig();
    const url = `https://api.cloudflare.com/client/v4${path}`;
    const res = await fetch(url, {
        ...options,
        headers: {
            Authorization: `Bearer ${apiToken}`,
            ...(options.headers ?? {}),
        },
    });
    const json = (await res.json());
    if (!json.success) {
        const msg = json.errors?.map((e) => e.message).join(", ") ?? "Unknown Cloudflare API error";
        throw new Error(msg);
    }
    return json.result;
}
//# sourceMappingURL=cf.js.map