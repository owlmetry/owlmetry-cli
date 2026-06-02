import { Command, Option } from "commander";
import chalk from "chalk";
import { countryName, countryFlag } from "../shared/index.js";
import { createClient } from "../config.js";
import { output, type OutputFormat } from "../formatters/index.js";

export const localesCommand = new Command("locales")
  .description(
    "Locale demand: which languages users want (by preferred language + country), and which " +
      "the app doesn't ship yet — to decide where to localize next",
  )
  .option("--team-id <id>", "Filter to a team")
  .option("--project-id <id>", "Narrow to a project (enables shipped/gap flags)")
  .option("--app-id <id>", "Narrow to an app (enables shipped/gap flags)")
  .addOption(
    new Option("--data-mode <mode>", "Data mode: production, development, or all")
      .choices(["production", "development", "all"])
      .default("production"),
  )
  .action(async (opts: { teamId?: string; projectId?: string; appId?: string; dataMode: string }, cmd) => {
    const { client, globals } = createClient(cmd);
    const result = await client.listUserLocales({
      team_id: opts.teamId,
      project_id: opts.projectId,
      app_id: opts.appId,
      data_mode: opts.dataMode,
    });

    output(globals.format as OutputFormat, result, () => {
      const lines: string[] = [];
      const coverage =
        result.total_users > 0
          ? Math.round((result.users_with_preferred_language / result.total_users) * 100)
          : 0;
      lines.push(
        chalk.bold(`${result.total_users.toLocaleString()} users`) +
          chalk.dim(
            `  ·  ${result.users_with_preferred_language.toLocaleString()} report a preferred language (${coverage}%)`,
          ),
      );
      if (result.supported_languages && result.supported_languages.length > 0) {
        lines.push(chalk.dim(`Ships: ${result.supported_languages.join(", ")}`));
      }

      lines.push("", chalk.bold("By language (what users want)"), "─".repeat(60));
      if (result.by_locale.length === 0) {
        lines.push(chalk.dim("  No preferred-language data yet — users need the latest SDK."));
      } else {
        for (const r of result.by_locale) {
          const gap =
            r.shipped === false
              ? chalk.red("  NOT SHIPPED")
              : r.shipped === true
                ? chalk.green("  shipped")
                : "";
          lines.push(r.locale.padEnd(14) + r.user_count.toLocaleString().padStart(8) + gap);
        }
      }

      lines.push("", chalk.bold("By country (works for everyone today)"), "─".repeat(60));
      if (result.by_country.length === 0) {
        lines.push(chalk.dim("  No country data yet."));
      } else {
        for (const c of result.by_country) {
          const country = `${countryFlag(c.country_code)} ${countryName(c.country_code)}`;
          lines.push(country.padEnd(28) + c.user_count.toLocaleString().padStart(8));
        }
      }
      return lines.join("\n");
    });
  });
