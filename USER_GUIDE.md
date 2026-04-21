# MCPSpy User Guide

Welcome to the **MCPSpy User Guide**! 

MCPSpy is a lightweight, autonomous CLI agent designed specifically for developers building Model Context Protocol (MCP) servers. Its primary goal is to **connect to your local MCP server** and automatically profile the latency and reliability of the tools it exposes.

This guide will cover everything you need to start profiling your codebase.

---

## 1. Installation

Since MCPSpy acts as a Node.js CLI tool, make sure you have Node > 18.x installed.

### Option A: Local execution (Recommended for now)
If you cloned the source code, you can build and link it globally on your machine:
```bash
git clone https://github.com/e2b-dev/awesome-ai-agents.git  # Or your fork
cd mcpspy
npm install
npm run build
npm link
```
*(`npm link` exposes the `mcpspy` command globally in your terminal).*

---

## 2. Using MCPSpy

Using MCPSpy is exactly like interacting with Claude Desktop or Cursor—you simply tell MCPSpy what command is used to launch your server. 

Because the MCP protocol relies on Standard I/O (Stdio), MCPSpy boots up your server as a subprocess and talks directly to it.

### Basic Syntax
```bash
mcpspy "<YOUR_SERVER_COMMAND_HERE>"
```

### Examples by Framework:

- **Testing a Node.js / TypeScript Server:**
  ```bash
  mcpspy "node dist/index.js"
  ```
- **Testing a Python Server (using UV):**
  ```bash
  mcpspy "uv run main.py"
  ```
- **Testing an NPX module directly:**
  ```bash
  mcpspy "npx -y @modelcontextprotocol/server-sqlite --db /tmp/test.db"
  ```

---

## 3. Options and Flags

MCPSpy allows you to configure how aggressive the profiling should be.

| Flag | Name | Default | Description |
|---|---|---|---|
| `-i` | `--iterations` | `5` | The number of rapid, consecutive times MCPSpy will invoke *each tool*. Useful for finding concurrency bottlenecks. |

**Example of a heavy stress test (50 iterations per tool):**
```bash
mcpspy "node server.js" -i 50
```

---

## 4. Understanding the Report

When the execution finishes, MCPSpy will print a `Diagnostic Report` matrix directly in your terminal. Here's how to interpret the four key columns.

```
┌──────────────────┬──────────────────┬──────────────┬────────────┬──────────┐
│ Tool Name        │ Avg Latency (ms) │ Success Rate │ Error Rate │ Health   │
├──────────────────┼──────────────────┼──────────────┼────────────┼──────────┤
│ query_database   │ 328.22           │ 30%          │ 70%        │ Degraded │
```

### ⏱️ Avg Latency (ms)
MCPSpy calculates the raw wall-clock time it took for the request to travel from the client, through Stdio, be processed by your server's event loop, and travel back.
- **Why it matters:** Fast operations (like generating a hash) should sit below `20ms`. If they take `800ms`, you have blocking code slowing down your server.

### 🛡️ Success & Error Rate
MCPSpy intentionally sends empty payloads (`arguments: {}`) when testing the tools to ensure they handle hallucinated inputs safely.
- **Success Rate:** Means the server happily executed the operation even with missing inputs (common for simple `list_files` tools).
- **Error Rate:** Means the server cleanly caught the bad input and gracefully returned an error string via the protocol.
- **Crashes:** If `mcpspy` throws a `Connection closed` error and exits completely, it means **your server fatally crashed** instead of cleanly handling the bad input. *This is a critical bug you must fix before exposing it!*

### 🩺 Health Category
To save you time, MCPSpy automatically categorizes the average latency of your logic:
- 🟢 **Good:** Under 200ms. Keep up the good work!
- 🟡 **Degraded:** Between 200ms and 500ms. Slightly slow, perhaps due to missing indices in a DB request.
- 🔴 **Slow:** Over 500ms. An LLM invoking this repeatedly will degrade the user experience significantly.
