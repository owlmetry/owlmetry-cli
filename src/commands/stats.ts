import { Command, Option } from "commander";
import chalk from "chalk";
import {
  STATS_KINDS,
  STATS_GRAINS,
  type StatsKind,
  type StatsGrain,
  type DataMode,
  type StatsBucketedResponse,
} from "../shared/index.js";
import { createClient } from "../config.js";
import { output, type OutputFormat } from "../formatters/index.js";

interface QueryFlags {
  projectId?: string;
  teamId?: string;
  appId?: string;
  days?: string;
  hours?: string;
  from?: string;
  to?: string;
  dataMode?: string;
  slug?: string;
  includeCurrent?: boolean;
}

function assertOneOfProjectOrTeam(opts: QueryFlags): { projectId?: string; teamId?: string } {
  if (opts.projectId && opts.teamId) {
    throw new Error("Pass exactly one of --project-id or --team-id, not both.");
  }
  if (!opts.projectId && !opts.teamId) {
    throw new Error("Pass --project-id or --team-id.");
  }
  return { projectId: opts.projectId, teamId: opts.teamId };
}

function formatSeriesTable(result: StatsBucketedResponse): string {
  if (result.data.length === 0) {
    return chalk.dim("No data");
  }
  const max = result.data.reduce((acc, p) => Math.max(acc, p.value), 0);
  const lines = [
    chalk.bold(
      "Bucket".padEnd(22) +
      "Value".padStart(12) +
      "  Trend",
    ),
    "─".repeat(60),
  ];
  for (const p of result.data) {
    const barWidth = max === 0 ? 0 : Math.round((p.value / max) * 20);
    const bar = chalk.dim("·".repeat(20 - barWidth)) + chalk.cyan("█".repeat(barWidth));
    lines.push(
      p.bucket.padEnd(22) +
      String(p.value).padStart(12) +
      "  " +
      bar,
    );
  }
  lines.push("");
  lines.push(
    chalk.dim(
      `kind=${result.kind} grain=${result.grain} from=${result.from} to=${result.to}`,
    ),
  );
  return lines.join("\n");
}

export const statsCommand = new Command("stats")
  .description(
    "Time-series rollups for events, users, sessions, metric / funnel completions, and questionnaire responses. " +
      "Backed by daily + hourly aggregation tables; survives raw-event retention pruning.",
  );

for (const kind of STATS_KINDS) {
  const sub = new Command(kind).description(`Query ${kind} aggregation series`);

  for (const grain of STATS_GRAINS) {
    sub
      .command(grain)
      .description(`${kind} ${grain}`)
      .option("--project-id <id>", "Scope to one project (mutually exclusive with --team-id)")
      .option("--team-id <id>", "Scope to one team (mutually exclusive with --project-id)")
      .option("--app-id <id>", "Narrow to a single app within the chosen scope")
      .option("--days <n>", "Trailing window in UTC days (grain=daily; default 30)")
      .option("--hours <n>", "Trailing window in UTC hours (grain=hourly; default 24)")
      .option("--from <iso>", "Explicit start (overrides --days/--hours; pair with --to)")
      .option("--to <iso>", "Explicit end (inclusive)")
      .addOption(
        new Option("--data-mode <mode>", "Data mode filter").choices(["production", "development", "all"]),
      )
      .option("--slug <slug>", "Narrow to one metric/funnel/questionnaire slug")
      .option("--include-current", "Include the in-progress bucket (default excludes it)")
      .action(async (opts: QueryFlags, cmd) => {
        const { client, globals } = createClient(cmd);
        let scope: { projectId?: string; teamId?: string };
        try {
          scope = assertOneOfProjectOrTeam(opts);
        } catch (e) {
          cmd.error((e as Error).message);
          return;
        }
        const result = await client.queryStatsBucketed(kind as StatsKind, grain as StatsGrain, {
          project_id: scope.projectId,
          team_id: scope.teamId,
          app_id: opts.appId,
          days: opts.days ? Number(opts.days) : undefined,
          hours: opts.hours ? Number(opts.hours) : undefined,
          from: opts.from,
          to: opts.to,
          data_mode: (opts.dataMode as DataMode | undefined),
          slug: opts.slug,
          excluding_current: opts.includeCurrent ? false : undefined,
        });
        output(globals.format as OutputFormat, result, () => formatSeriesTable(result));
      });
  }

  statsCommand.addCommand(sub);
}

// Backfilling the rollup tables is an operator action — run the
// `pnpm backfill` script in the monorepo against the production DB.
// No public CLI/API surface for it on purpose.
