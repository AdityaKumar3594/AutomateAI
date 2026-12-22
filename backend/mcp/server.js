
import "dotenv/config";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { TavilySearch } from "@langchain/tavily";
import { z } from "zod";

const server = new McpServer({
    name: "automate",
    version: "1.0.0",
});

// Initialize LangChain Tavily Search
const tavilySearch = new TavilySearch({
    maxResults: 5,
    topic: "general",
    searchDepth: "basic",
});

// Register MCP tool
server.tool(
    "web_search",
    "Search the internet for current information, news, tutorials, and documentation.",
    {
        query: z.string().describe("Search query"),
    },
    async ({ query }) => {
        try {
            const result = await tavilySearch.invoke({
                query,
            });

            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(result, null, 2),
                    },
                ],
            };
        } catch (error) {
            return {
                content: [
                    {
                        type: "text",
                        text: `Search error: ${error.message}`,
                    },
                ],
                isError: true,
            };
        }
    }
);

// Start MCP server
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
