#!/usr/bin/env node

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { Command } from "commander";
import Table from "cli-table3";
import chalk from "chalk";
import ora from "ora";

const program = new Command();

program
  .name("mcpspy")
  .description("Profile and benchmark Model Context Protocol (MCP) servers")
  .version("1.0.0")
  .argument("<command>", "Command to run the MCP server (e.g., 'node server.js')")
  .option("-i, --iterations <number>", "Number of times to call each tool", "5")
  .action(async (command, options) => {
    const spinner = ora("Starting MCP server for profiling...").start();

    // Split command and arguments
    const [cmd, ...args] = command.split(" ");
    
    // Setup transport
    const transport = new StdioClientTransport({
      command: cmd,
      args: args
    });

    const client = new Client({
      name: "mcpspy-profiler",
      version: "1.0.0"
    }, {
      capabilities: {}
    });

    try {
      await client.connect(transport);
      spinner.succeed("Connected to MCP server");
      
      spinner.start("Fetching tools...");
      const listToolsResponse = await client.listTools();
      const tools = listToolsResponse.tools;
      spinner.succeed(`Found ${tools.length} tools`);

      const iterations = parseInt(options.iterations);
      const results: any[] = [];

      for (const tool of tools) {
        spinner.start(`Profiling tool: ${chalk.cyan(tool.name)} (${iterations} iterations)...`);
        
        let totalTime = 0;
        let successful = 0;
        let failed = 0;
        
        // This is a naive profile. A real tool would generate complex inputs using an LLM.
        // For MCPSpy MVP, we will try to pass minimal empty args and measure response time and error rate.
        for (let i = 0; i < iterations; i++) {
          const startTime = performance.now();
          try {
            // We pass empty arguments. Many tools will error, which is fine! 
            // The goal is to measure the roundtrip overhead and how quickly the server responds (even w/ errors).
            await client.callTool({
              name: tool.name,
              arguments: {}
            });
            successful++;
          } catch (e) {
            // Even if it errors about missing args, we count it to measure error latency
            failed++;
          }
          const endTime = performance.now();
          totalTime += (endTime - startTime);
        }

        const avgTime = totalTime / iterations;
        spinner.succeed(`Profiled tool: ${chalk.cyan(tool.name)} (Avg: ${avgTime.toFixed(2)}ms)`);
        
        results.push({
          name: tool.name,
          avgLatency: avgTime.toFixed(2),
          successRate: `${Math.round((successful / iterations) * 100)}%`,
          errorRate: `${Math.round((failed / iterations) * 100)}%`
        });
      }

      spinner.info(chalk.bold("\n🚀 MCPSpy Diagnostic Report"));
      
      const table = new Table({
        head: [
          chalk.bold("Tool Name"), 
          chalk.bold("Avg Latency (ms)"), 
          chalk.bold("Success Rate"), 
          chalk.bold("Error Rate"),
          chalk.bold("Health")
        ]
      });

      for (const res of results) {
        const latency = parseFloat(res.avgLatency);
        let health = chalk.green("Good");
        if (latency > 500) health = chalk.red("Slow");
        else if (latency > 200) health = chalk.yellow("Degraded");

        table.push([
          chalk.cyan(res.name),
          latency > 500 ? chalk.red(res.avgLatency) : res.avgLatency,
          res.successRate,
          res.errorRate,
          health
        ]);
      }

      console.log(table.toString());
      console.log(chalk.gray("\nNote: Error rate may be high if tools require specific parameters."));
      console.log(chalk.gray("MCPSpy measures the baseline protocol latency and event-loop blocking.\n"));

    } catch (e: any) {
      spinner.fail(`Error profiling server: ${e.message}`);
    } finally {
      process.exit(0);
    }
  });

program.parse();
