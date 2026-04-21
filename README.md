# MCPSpy ⚡

> **The autonomous Model Context Protocol (MCP) Performance Analyzer.**

MCPSpy is a CLI tool that connects to any MCP server and autonomously profiles its performance, identifying latency bottlenecks and reliability issues at the protocol level.

As MCP adoption explodes, standardizing and monitoring performance is critical. MCPSpy is the first agent specifically designed to benchmark and diagnose MCP tools.

## Features

- 🔬 **Protocol-level profiling** — Measures raw end-to-end latency for individual tools.
- ⏱️ **Latency heatmaps** — Automatically flags tools with degraded or slow performance.
- 📊 **Success/Error rate tracking** — Identifies unreliable tools out-of-the-box.
- 🔁 **Iteration testing** — Run multiple executions to track latency jitter.

## Installation

```bash
git clone https://github.com/your-username/mcpspy.git
cd mcpspy
npm install
npm run build
npm link
```

## Usage

MCPSpy connects to an MCP server exactly like an MCP client (e.g., Claude Desktop). Simply pass the command you use to run your server.

```bash
mcpspy "node build/index.js"
```

### Options

- `-i, --iterations <number>`: Number of times to stress-test each tool (default: 5)

## Example

```bash
mcpspy "npx -y @modelcontextprotocol/server-sqlite --db test.db" -i 10
```

*Output:*
```
✔ Connected to MCP server
✔ Found 3 tools
✔ Profiled tool: execute_query (Avg: 10.45ms)
✔ Profiled tool: list_tables (Avg: 8.21ms)
✔ Profiled tool: get_schema (Avg: 9.10ms)

🚀 MCPSpy Diagnostic Report

┌───────────────┬──────────────────┬──────────────┬────────────┬────────┐
│ Tool Name     │ Avg Latency (ms) │ Success Rate │ Error Rate │ Health │
├───────────────┼──────────────────┼──────────────┼────────────┼────────┤
│ execute_query │ 10.45            │ 0%           │ 100%       │ Good   │
├───────────────┼──────────────────┼──────────────┼────────────┼────────┤
│ list_tables   │ 8.21             │ 100%         │ 0%         │ Good   │
├───────────────┼──────────────────┼──────────────┼────────────┼────────┤
│ get_schema    │ 9.10             │ 0%           │ 100%       │ Good   │
└───────────────┴──────────────────┴──────────────┴────────────┴────────┘
```
*(Note: Errors during basic profiling are expected if tools require complex arguments. MCPSpy measures event loop and protocol overhead).*
