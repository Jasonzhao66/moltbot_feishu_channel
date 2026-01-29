/**
 * Feishu (Lark) channel plugin for Moltbot.
 *
 * Connects Feishu bots via WebSocket long-connection (no public server required).
 */

import { z } from "zod";

import { feishuDock, feishuPlugin } from "./src/channel.js";
import { setFeishuRuntime } from "./src/runtime.js";

// Define PluginRuntime type locally (will be replaced by clawdbot/plugin-sdk import when published)
export interface PluginRuntime {
  log?: { info?: (msg: string) => void; error?: (msg: string) => void };
}

// Define MoltbotPluginApi type locally (will be replaced by clawdbot/plugin-sdk import when published)
export interface MoltbotPluginApi {
  runtime: PluginRuntime;
  pluginConfig?: unknown;
  registerChannel(opts: { plugin: unknown; dock: unknown }): void;
}

// Define Zod schema for plugin config
const feishuPluginConfigSchema = z.object({
  appId: z.string().min(1, "App ID is required"),
  appSecret: z.string().min(1, "App Secret is required"),
  dmPolicy: z.enum(["pairing", "allowlist", "open", "disabled"]).optional(),
  thinkingThresholdMs: z.number().optional(),
}).partial();

// Convert Zod schema to Moltbot's expected format
function createConfigSchema() {
  return {
    safeParse(value: unknown) {
      const result = feishuPluginConfigSchema.safeParse(value);
      if (result.success) {
        return { success: true, data: result.data };
      }
      return {
        success: false,
        error: {
          issues: result.error.issues.map((issue) => ({
            path: issue.path,
            message: issue.message,
          })),
        },
      };
    },
    jsonSchema: {
      type: "object",
      properties: {
        appId: { type: "string", description: "Feishu App ID (cli_xxx)" },
        appSecret: { type: "string", description: "Feishu App Secret" },
        dmPolicy: {
          type: "string",
          enum: ["pairing", "allowlist", "open", "disabled"],
          description: "Direct message access policy",
        },
        thinkingThresholdMs: {
          type: "number",
          description: "Delay in ms before showing 'Thinking...' placeholder",
        },
      },
      required: [],
      additionalProperties: true,
    },
  };
}

const plugin = {
  id: "moltbot-feishu",
  name: "Feishu",
  description: "Feishu (Lark) channel plugin — WebSocket long-connection bot",
  configSchema: createConfigSchema(),
  register(api: MoltbotPluginApi) {
    setFeishuRuntime(api.runtime);

    // If plugin-level config has appId/appSecret, log it
    const pluginCfg = api.pluginConfig as { appId?: string; appSecret?: string } | undefined;
    if (pluginCfg?.appId && pluginCfg?.appSecret) {
      api.runtime.log?.info?.(
        `[feishu] Plugin config detected (appId=${pluginCfg.appId.slice(0, 8)}...)`,
      );
    }

    api.registerChannel({ plugin: feishuPlugin, dock: feishuDock });
  },
};

export default plugin;
