
import { MCPAdapter } from "@langchain/mcp-adapters";
import { fileURLToPath } from "node:url";
import path from "node:path";

const _fileName = fileURLToPath(import.meta.url);
const _dirName = path.dirname(_fileName);

const serverPath = path.join(_dirName, "server.js");

const adapter = new MCPAdapter({
    servers: {
        automate: {
            transport: "stdio",
            command: process.execPath,
            args: [serverPath],
        },
    },
});


export const getMcpTools=async () => {
    const tools = await adapter.listTools();
    return tools;
};