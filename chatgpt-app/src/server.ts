import { createServer, type ServerResponse } from "node:http";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

import {
  getChronologicalGroupKeys,
  getChronologicalPerspectiveKeys,
  lensGroups,
  perspectives,
  type LensGroupKey,
  type PerspectiveKey,
} from "./deleometer-catalogue.js";
import { buildLensAnalysisGuidance } from "./lens-guidance.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const WIDGET_URI = "ui://widget/deleometer-v1.html";
const WIDGET_HTML = readFileSync(
  path.join(ROOT_DIR, "public", "widget.html"),
  "utf8"
);
const widgetDomain = normalizeWidgetDomain(process.env.WIDGET_DOMAIN);

const SAFETY_NOTICE =
  "The Deleometer is a reflective journaling tool. It is not a medical device, diagnosis, treatment, therapy substitute, crisis service, or authority on the author's life. Treat outputs as invitations to question, revise, and discuss.";

const readerLevels = {
  plain: "Plain language",
  undergraduate: "Undergraduate",
  postgraduate: "Postgraduate",
  expert: "Expert",
} as const;

const outputLanguages = {
  english: "English",
  french: "French",
  german: "German",
} as const;

const modes = {
  quick_reflection: "Quick reflection",
  multi_lens_analysis: "Multi-lens analysis",
  goal_drafting: "Goal drafting",
  perspective_chat: "Perspective chat",
} as const;

type Mode = keyof typeof modes;
type ReaderLevel = keyof typeof readerLevels;
type OutputLanguage = keyof typeof outputLanguages;

const chronologicalPerspectiveKeys = getChronologicalPerspectiveKeys();
const lensGroupKeys = getChronologicalGroupKeys();
const totalLensCount = chronologicalPerspectiveKeys.length;

const perspectivesByGroup = lensGroupKeys.reduce((accumulator, groupKey) => {
  accumulator[groupKey] = chronologicalPerspectiveKeys.filter(
    (key) => perspectives[key].group === groupKey
  );
  return accumulator;
}, {} as Record<LensGroupKey, PerspectiveKey[]>);

const modeDefaultGroups: Record<Mode, LensGroupKey[]> = {
  quick_reflection: [
    "philosophy_first_discipline",
    "narrative_media_frame",
    "psychoanalytic_clinical",
  ],
  multi_lens_analysis: [
    "philosophy_first_discipline",
    "social_spatial_research",
    "narrative_media_frame",
    "psychoanalytic_clinical",
    "strategy_method_organisation",
  ],
  goal_drafting: [
    "strategy_method_organisation",
    "family_care_guidance",
    "systems_ecology_food",
  ],
  perspective_chat: [
    "philosophy_first_discipline",
    "psychoanalytic_clinical",
    "archeo_genealogical_deconstruction",
  ],
};

const lensGroupSchema = z.enum(lensGroupKeys as [LensGroupKey, ...LensGroupKey[]]);
const perspectiveKeySchema = z.enum(
  chronologicalPerspectiveKeys as [PerspectiveKey, ...PerspectiveKey[]]
);
const modeKeys = Object.keys(modes) as Mode[];
const modeSchema = z.enum(modeKeys as [Mode, ...Mode[]]);
const readerLevelKeys = Object.keys(readerLevels) as ReaderLevel[];
const readerLevelSchema = z.enum(
  readerLevelKeys as [ReaderLevel, ...ReaderLevel[]]
);
const outputLanguageKeys = Object.keys(outputLanguages) as OutputLanguage[];
const outputLanguageSchema = z.enum(
  outputLanguageKeys as [OutputLanguage, ...OutputLanguage[]]
);

const lensSchema = z.object({
  id: z.string(),
  title: z.string(),
  groupTitle: z.string(),
  description: z.string(),
  questions: z.array(z.string()),
  analysisGuidance: z.object({
    basis: z.enum([
      "catalogue_protocol",
      "source_backed_protocol",
      "limited_construct",
    ]),
    method: z.string(),
    evidenceToNotice: z.array(z.string()),
    requiredMoves: z.array(z.string()),
    guardrails: z.array(z.string()),
    sourceNote: z.string().optional(),
  }),
});

const workspaceOutputSchema = {
  appTitle: z.string(),
  safetyNotice: z.string(),
  mode: z.string(),
  modeLabel: z.string(),
  readerLevel: z.string(),
  readerLevelLabel: z.string(),
  outputLanguage: z.string(),
  outputLanguageLabel: z.string(),
  focus: z.string(),
  wordCount: z.number().int().nonnegative(),
  entryExcerpt: z.string(),
  totalLensCount: z.number().int().nonnegative(),
  selectedLensCount: z.number().int().nonnegative(),
  lenses: z.array(lensSchema),
  reflectionPrompts: z.array(z.string()),
  goalPrompts: z.array(z.string()),
};

function countWords(value: string): number {
  return value.trim().split(/\s+/).filter(Boolean).length;
}

function excerpt(value: string, maxLength = 520): string {
  const compact = value.replace(/\s+/g, " ").trim();
  if (compact.length <= maxLength) return compact;
  return compact.slice(0, maxLength - 3).trimEnd() + "...";
}

function normalizeOptional(value: string | undefined): string {
  return value?.replace(/\s+/g, " ").trim() ?? "";
}

function normalizeWidgetDomain(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;

  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:") return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
}

function setPrivateResponseHeaders(res: ServerResponse): void {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
}

function uniquePerspectiveKeys(keys: PerspectiveKey[]): PerspectiveKey[] {
  return Array.from(new Set(keys));
}

function lensQuestions(title: string, focus: string): string[] {
  const focusClause = focus ? ` around "${focus}"` : "";
  return [
    `What does ${title} notice first${focusClause}?`,
    "Which details in the entry actually support that reading?",
    "What would this lens miss, distort, or need to hold more gently?",
  ];
}

function buildLens(key: PerspectiveKey, focus: string) {
  const perspective = perspectives[key];
  const groupKey = perspective.group as LensGroupKey;
  const group = lensGroups[groupKey];

  return {
    id: key,
    title: perspective.title,
    groupTitle: group?.title ?? groupKey,
    description: perspective.description,
    questions: lensQuestions(perspective.title, focus),
    analysisGuidance: buildLensAnalysisGuidance(key, perspective),
  };
}

function chooseLensKeys({
  mode,
  lensGroup,
  lensIds,
  includeAllLenses,
  lensLimit,
}: {
  mode: Mode;
  lensGroup?: LensGroupKey;
  lensIds?: PerspectiveKey[];
  includeAllLenses: boolean;
  lensLimit?: number;
}): PerspectiveKey[] {
  let keys: PerspectiveKey[];

  if (lensIds?.length) {
    keys = uniquePerspectiveKeys(lensIds);
  } else if (includeAllLenses) {
    keys = chronologicalPerspectiveKeys;
  } else if (lensGroup) {
    keys = perspectivesByGroup[lensGroup] ?? [];
  } else if (typeof lensLimit === "number") {
    keys = chronologicalPerspectiveKeys;
  } else {
    keys = modeDefaultGroups[mode].flatMap(
      (groupKey) => perspectivesByGroup[groupKey]?.slice(0, 1) ?? []
    );
  }

  if (typeof lensLimit === "number") {
    return keys.slice(0, lensLimit);
  }

  return keys;
}

function chooseLenses(
  mode: Mode,
  lensGroup: LensGroupKey | undefined,
  lensIds: PerspectiveKey[] | undefined,
  includeAllLenses: boolean,
  lensLimit: number | undefined,
  customLens: string | undefined,
  focus: string
) {
  const chosen = chooseLensKeys({
    mode,
    lensGroup,
    lensIds,
    includeAllLenses,
    lensLimit,
  }).map((key) => buildLens(key, focus));

  const custom = normalizeOptional(customLens);
  if (!custom) return chosen;

  return [
    {
      id: "custom_lens",
      title: custom,
      groupTitle: "Custom lens",
      description:
        "A user-specified interpretive frame. Keep it explicit, provisional, and grounded in the entry.",
      questions: lensQuestions(custom, focus),
    },
    ...chosen,
  ];
}

function buildReflectionPrompts(mode: Mode, focus: string): string[] {
  const focusClause = focus ? ` Keep special attention on ${focus}.` : "";
  const common = [
    `Separate observation, interpretation, and possible action.${focusClause}`,
    "Name the strongest reading and one serious alternative reading.",
    "Quote or paraphrase the concrete details that support each claim.",
    "End with questions the journal author could argue with or revise.",
  ];

  if (mode === "perspective_chat") {
    return [
      "Stay inside the selected perspective first, then name its blind spots.",
      "Ask one follow-up question that would change the interpretation if answered differently.",
      ...common.slice(0, 2),
    ];
  }

  if (mode === "goal_drafting") {
    return [
      "Convert the reflection into a small number of concrete, reversible next steps.",
      "Keep goals under the author's control and avoid treating the AI reading as final truth.",
      ...common.slice(0, 2),
    ];
  }

  return common;
}

function buildGoalPrompts(includeGoalPrompts: boolean, mode: Mode): string[] {
  if (!includeGoalPrompts && mode !== "goal_drafting") return [];

  return [
    "Draft one small action for the next 24 hours.",
    "Draft one medium action for the next two weeks.",
    "Name one support, boundary, or resource that would make the action safer.",
    "Name one sign that the goal should be revised rather than pushed harder.",
  ];
}

function listGroups() {
  return lensGroupKeys.map((id) => ({
    id,
    title: lensGroups[id].title,
    description: lensGroups[id].description,
    lensCount: perspectivesByGroup[id]?.length ?? 0,
    lenses: (perspectivesByGroup[id] ?? []).map((key) => ({
      id: key,
      title: perspectives[key].title,
      description: perspectives[key].description,
    })),
  }));
}

function createAppServer(): McpServer {
  const server = new McpServer(
    {
      name: "the-deleometer",
      version: "0.1.0",
    },
    {
      instructions:
        "The Deleometer supports reflective journaling through multiple interpretive lenses. It is not clinical care or diagnosis. When a user shares a journal entry, call create_reflection_workspace, then write one clearly titled section per selected lens. Follow each lens's analysisGuidance, use its distinctive concepts explicitly, ground at least two claims in concrete details from the entry, and name a limitation or serious alternative. Do not collapse different lenses into generic psychology or generic self-help. Keep claims provisional and open to challenge.",
    }
  );

  registerAppResource(
    server,
    "deleometer-workspace",
    WIDGET_URI,
    {},
    async () => ({
      contents: [
        {
          uri: WIDGET_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: WIDGET_HTML,
          _meta: {
            ui: {
              prefersBorder: true,
              ...(widgetDomain ? { domain: widgetDomain } : {}),
              csp: {
                connectDomains: [],
                resourceDomains: [],
              },
            },
            "openai/widgetDescription":
              "Shows a Deleometer reflection workspace with selected lenses, grounding prompts, and goal prompts.",
          },
        },
      ],
    })
  );

  server.registerTool(
    "list_deleometer_lenses",
    {
      title: "List Deleometer lenses",
      description:
        "Use this when the user wants to see the complete Deleometer catalogue before choosing how to reflect on a journal entry.",
      inputSchema: {},
      outputSchema: {
        totalLensCount: z.number().int().nonnegative(),
        groupCount: z.number().int().nonnegative(),
        groups: z.array(
          z.object({
            id: z.string(),
            title: z.string(),
            description: z.string(),
            lensCount: z.number().int().nonnegative(),
            lenses: z.array(
              z.object({
                id: z.string(),
                title: z.string(),
                description: z.string(),
              })
            ),
          })
        ),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
        idempotentHint: true,
      },
    },
    async () => {
      const groups = listGroups();

      return {
        content: [
          {
            type: "text" as const,
            text: `The Deleometer has ${totalLensCount} lenses across ${groups.length} groups.`,
          },
        ],
        structuredContent: {
          totalLensCount,
          groupCount: groups.length,
          groups,
        },
      };
    }
  );

  registerAppTool(
    server,
    "create_reflection_workspace",
    {
      title: "Create reflection workspace",
      description:
        "Use this when the user provides a journal entry or wants Deleometer-style reflection. This prepares the widget and lens prompts; after calling it, write the actual reflection in chat using the user's entry and selected lenses.",
      inputSchema: {
        entry: z
          .string()
          .min(1)
          .max(30000)
          .describe("The journal entry, note excerpt, or reflective text to examine."),
        focus: z
          .string()
          .max(240)
          .optional()
          .describe("Optional focus such as a decision, relationship, feeling, recurring pattern, or goal."),
        mode: modeSchema
          .optional()
          .describe("The reflection workflow to prepare."),
        lensGroup: lensGroupSchema
          .optional()
          .describe("Optional single lens group to emphasize. When set, every lens in that group is selected unless lensLimit is provided."),
        lensIds: z
          .array(perspectiveKeySchema)
          .max(totalLensCount)
          .optional()
          .describe("Optional exact Deleometer lens IDs to use."),
        lensLimit: z
          .number()
          .int()
          .min(1)
          .max(totalLensCount)
          .optional()
          .describe("Optional maximum number of lenses to select. Without a group, this selects from the full chronological catalogue."),
        includeAllLenses: z
          .boolean()
          .optional()
          .describe("Set true when the user explicitly asks to use all Deleometer lenses."),
        customLens: z
          .string()
          .max(120)
          .optional()
          .describe("Optional user-provided interpretive lens."),
        readerLevel: readerLevelSchema
          .optional()
          .describe("How technically the reflection should be explained."),
        outputLanguage: outputLanguageSchema
          .optional()
          .describe("Preferred output language."),
        includeGoalPrompts: z
          .boolean()
          .optional()
          .describe("Whether to include goal-drafting prompts."),
      },
      outputSchema: workspaceOutputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
        idempotentHint: true,
      },
      _meta: {
        ui: { resourceUri: WIDGET_URI },
        "openai/toolInvocation/invoking": "Preparing Deleometer workspace",
        "openai/toolInvocation/invoked": "Deleometer workspace ready",
      },
    },
    async ({
      entry,
      focus,
      mode = "multi_lens_analysis",
      lensGroup,
      lensIds,
      lensLimit,
      includeAllLenses = false,
      customLens,
      readerLevel = "undergraduate",
      outputLanguage = "english",
      includeGoalPrompts = false,
    }) => {
      const normalizedEntry = entry.trim();
      const normalizedFocus = normalizeOptional(focus);
      const lenses = chooseLenses(
        mode,
        lensGroup,
        lensIds,
        includeAllLenses,
        lensLimit,
        customLens,
        normalizedFocus
      );
      const goalPrompts = buildGoalPrompts(includeGoalPrompts, mode);

      return {
        content: [
          {
            type: "text" as const,
            text:
              `Prepared a ${modes[mode].toLowerCase()} workspace with ${lenses.length} of ${totalLensCount} Deleometer lenses. ` +
              "Write a clearly titled section for every selected lens. Follow each lens's analysisGuidance: use its distinctive concepts explicitly, connect at least two claims to concrete entry details, distinguish evidence from inference, and name a blind spot or serious alternative. Do not collapse the lenses into generic psychology or self-help. Avoid diagnosis and keep conclusions provisional.",
          },
        ],
        structuredContent: {
          appTitle: "The Deleometer",
          safetyNotice: SAFETY_NOTICE,
          mode,
          modeLabel: modes[mode],
          readerLevel,
          readerLevelLabel: readerLevels[readerLevel],
          outputLanguage,
          outputLanguageLabel: outputLanguages[outputLanguage],
          focus: normalizedFocus,
          wordCount: countWords(normalizedEntry),
          entryExcerpt: excerpt(normalizedEntry),
          totalLensCount,
          selectedLensCount: lenses.length,
          lenses,
          reflectionPrompts: buildReflectionPrompts(mode, normalizedFocus),
          goalPrompts,
        },
        _meta: {
          allLensGroups: lensGroupKeys.map((id) => ({
            id,
            title: lensGroups[id].title,
            lensCount: perspectivesByGroup[id]?.length ?? 0,
          })),
          totalLensCount,
          "openai/outputTemplate": WIDGET_URI,
        },
      };
    }
  );

  return server;
}

const port = Number(process.env.PORT ?? "8787");
const MCP_PATH = "/mcp";

createServer(async (req, res) => {
  if (!req.url) {
    res.writeHead(400).end("Missing URL");
    return;
  }

  const url = new URL(req.url, "http://" + (req.headers.host ?? "localhost"));
  setPrivateResponseHeaders(res);
  const isMcpRoute =
    url.pathname === MCP_PATH || url.pathname.startsWith(MCP_PATH + "/");

  if (req.method === "OPTIONS" && isMcpRoute) {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, GET, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "content-type, mcp-session-id",
      "Access-Control-Expose-Headers": "Mcp-Session-Id",
    });
    res.end();
    return;
  }

  if (req.method === "GET" && url.pathname === "/") {
    res
      .writeHead(200, { "content-type": "text/plain" })
      .end("The Deleometer MCP server");
    return;
  }

  const transportMethods = new Set(["GET", "POST", "DELETE"]);
  if (isMcpRoute && req.method && transportMethods.has(req.method)) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Expose-Headers", "Mcp-Session-Id");

    const server = createAppServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });

    res.on("close", () => {
      transport.close();
      server.close();
    });

    try {
      await server.connect(transport);
      await transport.handleRequest(req, res);
    } catch (error) {
      console.error("Failed to handle MCP request:", error);
      if (!res.headersSent) {
        res.writeHead(500).end("Internal server error");
      }
    }
    return;
  }

  res.writeHead(404).end("Not Found");
}).listen(port, () => {
  console.log(
    "The Deleometer MCP server listening on http://localhost:" + port + MCP_PATH
  );
});
