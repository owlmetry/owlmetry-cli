import { Command } from "commander";
import { appsCommand } from "../../commands/apps.js";
import { mockFetchJson, getLastFetchCall, resetFetchMock } from "../helpers/mock-fetch.js";
import { APP } from "../helpers/fixtures.js";

beforeEach(() => {
  resetFetchMock();
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("apps create", () => {
  it("sends the bundle ID trimmed", async () => {
    mockFetchJson(APP);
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
        "--platform", "web",
        "--bundle-id", "  app.example.com ",
      ],
      { from: "user" },
    );

    expect(getLastFetchCall().body).toEqual({
      project_id: "p-1",
      name: "My Site",
      platform: "web",
      bundle_id: "app.example.com",
    });
  });
});
