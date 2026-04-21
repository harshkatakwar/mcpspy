#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const server = new Server({
  name: "example-mcp-server",
  version: "1.0.0"
}, {
  capabilities: {
    tools: {}
  }
});

import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";

// Mock some generic tools
const tools = [
  { name: "get_weather", latency: 50, errorRate: 0.1 },
  { name: "query_database", latency: 300, errorRate: 0.5 },
  { name: "compute_hash", latency: 15, errorRate: 0.05 },
  { name: "slow_legacy_tool", latency: 1200, errorRate: 0.8 } // Always very slow and faulty
];

server.setRequestHandler(
  ListToolsRequestSchema,
  async () => {
    return {
      tools: tools.map(t => ({
        name: t.name,
        description: `A sample tool named ${t.name}`,
        inputSchema: { type: "object", properties: {} }
      }))
    };
  }
);

server.setRequestHandler(
  CallToolRequestSchema,
  async (request: any) => {
    const tool = tools.find(t => t.name === request.params.name);
    
    if (!tool) {
      throw new Error(`Tool ${request.params.name} not found`);
    }

    // Simulate artificial latency
    const delay = tool.latency + (Math.random() * tool.latency * 0.2); // ±20% jitter
    await new Promise(resolve => setTimeout(resolve, delay));

    // Simulate intermittent failure based on error rate
    if (Math.random() < tool.errorRate) {
      throw new Error(`Simulated error executing ${tool.name}`);
    }

    return {
      content: [{ type: "text", text: `Success: ${tool.name} executed.` }]
    };
  }
);

const transport = new StdioServerTransport();
server.connect(transport).catch(console.error);
