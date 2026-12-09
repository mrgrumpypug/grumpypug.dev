import { createHash, timingSafeEqual } from "node:crypto";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

export async function serveHttp(createServer: () => McpServer) {
  const token = process.env.GRUMPYPUG_MCP_TOKEN;
  if (!token || token.length < 32 || token === process.env.GRUMPYPUG_GH_TOKEN)
    throw Error(
      "Set a separate GRUMPYPUG_MCP_TOKEN of at least 32 characters.",
    );
  const port = Number(process.env.GRUMPYPUG_MCP_PORT || 8787);
  const digest = (value: string) => createHash("sha256").update(value).digest();
  const expected = digest("Bearer " + token);
  const app = createMcpExpressApp({ host: "127.0.0.1" });
  app.use("/mcp", (req, res, next) => {
    if (!timingSafeEqual(expected, digest(req.headers.authorization || ""))) {
      res.set("WWW-Authenticate", "Bearer").sendStatus(401);
      return;
    }
    const origin = req.headers.origin;
    if (
      origin &&
      !["http://127.0.0.1:" + port, "http://localhost:" + port].includes(origin)
    ) {
      res.sendStatus(403);
      return;
    }
    next();
  });
  app.post("/mcp", async (req, res) => {
    const server = createServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    res.once("close", () => {
      void server.close();
    });
    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch {
      if (!res.headersSent)
        res
          .status(500)
          .json({
            jsonrpc: "2.0",
            id: null,
            error: { code: -32603, message: "Request failed" },
          });
    }
  });
  app.all("/mcp", (_req, res) => {
    res.set("Allow", "POST").sendStatus(405);
  });
  app.listen(port, "127.0.0.1", () =>
    console.error("Publisher listening on http://127.0.0.1:" + port + "/mcp"),
  );
}
