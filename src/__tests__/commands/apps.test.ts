import { Command } from "commander";
import { appsCommand } from "../../commands/apps.js";
import { mockFetchJson, getLastFetchCall, getAllFetchCalls, resetFetchMock } from "../helpers/mock-fetch.js";
import { APP } from "../helpers/fixtures.js";

beforeEach(() => {
  resetFetchMock();
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  resetFetchMock();
});

// appsCommand is a singleton that keeps option values between parses, so every
// case must pass every option explicitly.
async function runAppsCreate(platform: string, bundleId: string): Promise<void> {
  const program = new Command()
    .option("--format <format>", "", "json")
    .option("--endpoint <url>")
    .option("--api-key <key>")
    .addCommand(appsCommand);

  await program.parseAsync(
    [
      "--endpoint", "http://localhost:4000",
      "--api-key", "owl_agent_testkey123",
      "apps", "create",
      "--project-id", "p-1",
      "--name", "My Site",
      "--platform", platform,
      "--bundle-id", bundleId,
    ],
    { from: "user" },
  );
}

describe("apps create", () => {
  it("sends the bundle ID trimmed", async () => {
    mockFetchJson(APP);

    await runAppsCreate("web", "  app.example.com ");

    expect(getLastFetchCall().body).toEqual({
      project_id: "p-1",
      name: "My Site",
      platform: "web",
      bundle_id: "app.example.com",
    });
  });

  it("rejects a whitespace-only bundle ID for a non-backend platform", async () => {
    mockFetchJson(APP);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const exitSpy = vi.spyOn(process, "exit").mockImplementation((code) => {
      throw new Error(`process.exit(${code})`);
    });

    await expect(runAppsCreate("web", "   ")).rejects.toThrow("process.exit(1)");

    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(errorSpy).toHaveBeenCalledWith("Error: --bundle-id is required for non-backend platforms");
    expect(getAllFetchCalls()).toEqual([]);
  });

  it("omits a whitespace-only bundle ID for the backend platform", async () => {
    mockFetchJson(APP);

    await runAppsCreate("backend", "  ");

    expect(getLastFetchCall().body).toEqual({
      project_id: "p-1",
      name: "My Site",
      platform: "backend",
    });
  });
});
