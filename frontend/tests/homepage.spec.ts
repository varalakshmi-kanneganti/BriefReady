
import { test, expect } from "@playwright/test";

const MOCK_ANALYSIS = {
    schema_version: "1.0",
    requirements: [
        {
            id: "REQ-001",
            title: "Product browsing",
            description: "Customers can browse products.",
            classification: "confirmed",
            evidence: {
                quote: "Customers can browse products.",
                quote_status: "found",
            },
            review_status: "not_reviewed",
        },
    ],
    potential_assumptions: [
        {
            id: "ASM-001",
            title: "Standard account security",
            description: "Accounts may use email and password authentication.",
            rationale:
                "The request mentions account creation but does not specify authentication.",
            evidence: {
                quote: "create accounts and log in",
                quote_status: "found",
            },
            status: "awaiting_review",
        },
    ],
    future_possibilities: [
        {
            id: "FUT-001",
            title: "Payment integration",
            description: "Payment integration may be considered in a later phase.",
            evidence: {
                quote: "Payment integration may be required in a later phase.",
                quote_status: "found",
            },
        },
    ],
    clarification_questions: [
        {
            id: "Q-001",
            question: "Which payment provider should be considered?",
            rationale: "The payment provider has not yet been decided.",
            priority: "high",
            related_requirement_ids: [],
        },
    ],
    project_brief: {
        overview: "An e-commerce website for browsing and managing products.",
        confirmed_requirements: ["Customers can browse products."],
        unclear_or_missing_items: [],
        potential_assumptions: [
            "Account authentication method needs confirmation.",
        ],
        future_possibilities: ["Payment integration in a later phase."],
        open_questions: ["Which payment provider should be considered?"],
        scope_boundaries: [
            "Payment integration is not confirmed for the current phase.",
        ],
    },
    analysis_metadata: {
        model: "playwright-mock",
        schema_version: "1.0",
        evidence_validation: "exact_quote_presence_only",
        human_review_required: true,
    },
};

test.describe("BriefReady homepage", () => {
    test("displays the client request input and analysis controls", async ({ page }) => {
        await page.goto("/");

        await expect(
            page.getByPlaceholder("Paste the client's original project request here..."),
        ).toBeVisible();

        await expect(
            page.getByRole("button", { name: "Use sample request" }),
        ).toBeVisible();

        await expect(
            page.getByRole("button", { name: "Analyse requirements" }),
        ).toBeDisabled();
    });

    test("loads the sample request and enables analysis", async ({ page }) => {
        await page.goto("/");

        await page.getByRole("button", { name: "Use sample request" }).click();

        await expect(
            page.getByPlaceholder("Paste the client's original project request here..."),
        ).not.toBeEmpty();

        await expect(
            page.getByRole("button", { name: "Analyse requirements" }),
        ).toBeEnabled();
    });

    test("analyses a request and displays the evidence-backed results", async ({ page }) => {
        await page.route("**/api/v1/analysis", async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify(MOCK_ANALYSIS),
            });
        });

        await page.goto("/");

        await page.getByRole("button", { name: "Use sample request" }).click();
        await page.getByRole("button", { name: "Analyse requirements" }).click();

        await expect(page.getByText("Product browsing", { exact: true })).toBeVisible();
        await expect(page.getByText("Priority clarification questions")).toBeVisible();
        await expect(page.getByText("Editable project brief")).toBeVisible();
        await expect(page.getByLabel("Editable project brief")).toBeVisible();
    });

    test("allows a requirement to be marked as reviewed", async ({ page }) => {
        await page.route("**/api/v1/analysis", async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify(MOCK_ANALYSIS),
            });
        });

        await page.goto("/");
        await page.getByRole("button", { name: "Use sample request" }).click();
        await page.getByRole("button", { name: "Analyse requirements" }).click();

        await page.getByRole("button", { name: "Mark reviewed" }).click();

        await expect(page.getByText("Human review: reviewed")).toBeVisible();
    });

    test("allows the project brief to be edited", async ({ page }) => {
        await page.route("**/api/v1/analysis", async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify(MOCK_ANALYSIS),
            });
        });

        await page.goto("/");
        await page.getByRole("button", { name: "Use sample request" }).click();
        await page.getByRole("button", { name: "Analyse requirements" }).click();

        const brief = page.getByLabel("Editable project brief");

        await brief.fill("Edited project brief for Playwright verification.");

        await expect(brief).toHaveValue(
            "Edited project brief for Playwright verification.",
        );
    });

    test("allows starting a new analysis after results are displayed", async ({ page }) => {
        await page.route("**/api/v1/analysis", async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify(MOCK_ANALYSIS),
            });
        });

        await page.goto("/");
        await page.getByRole("button", { name: "Use sample request" }).click();
        await page.getByRole("button", { name: "Analyse requirements" }).click();

        await expect(page.getByText("Product browsing", { exact: true })).toBeVisible();

        await page.getByRole("button", { name: "New analysis" }).click();

        await expect(
            page.getByPlaceholder("Paste the client's original project request here..."),
        ).toBeVisible();

        await expect(
            page.getByRole("button", { name: "Analyse requirements" }),
        ).toBeDisabled();
    });

    test("shows a timeout error and re-enables analysis when the API takes too long", async ({ page }) => {
        await page.clock.install();

        await page.addInitScript(() => {
            window.fetch = (_input, init) =>
                new Promise((_resolve, reject) => {
                    const signal = init?.signal;

                    if (signal?.aborted) {
                        reject(new DOMException("Request aborted", "AbortError"));
                        return;
                    }

                    signal?.addEventListener(
                        "abort",
                        () => {
                            reject(new DOMException("Request aborted", "AbortError"));
                        },
                        { once: true },
                    );
                });
        });

        await page.goto("/");

        await page.getByRole("button", { name: "Use sample request" }).click();

        await page.getByRole("button", { name: "Analyse requirements" }).click();

        await expect(
            page.getByRole("button", { name: "Analysing request..." }),
        ).toBeDisabled();

        await page.clock.fastForward(90_001);

        await expect(
            page.getByText(
                "Analysis is taking longer than expected. Please check your connection and try again.",
            ),
        ).toBeVisible();

        await expect(
            page.getByRole("button", { name: "Analyse requirements" }),
        ).toBeEnabled();
    });

    test("displays evidence quote status on assumptions and future possibilities", async ({ page }) => {
        const analysisWithMixedEvidence = {
            ...MOCK_ANALYSIS,
            potential_assumptions: [
                {
                    ...MOCK_ANALYSIS.potential_assumptions[0],
                    evidence: {
                        quote: "nonexistent quote text",
                        quote_status: "not_found",
                    },
                },
            ],
            future_possibilities: [
                {
                    ...MOCK_ANALYSIS.future_possibilities[0],
                    evidence: {
                        quote: "",
                        quote_status: "not_applicable",
                    },
                },
            ],
        };

        await page.route("**/api/v1/analysis", async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify(analysisWithMixedEvidence),
            });
        });

        await page.goto("/");
        await page.getByRole("button", { name: "Use sample request" }).click();
        await page.getByRole("button", { name: "Analyse requirements" }).click();

        await expect(page.getByText("REQ-001")).toBeVisible();
        await expect(page.locator("#assumptions").getByText("not found")).toBeVisible();
        await expect(page.locator("#assumptions").getByText("nonexistent quote text")).toBeVisible();
        await expect(page.locator("#possibilities").getByText("not applicable")).toBeVisible();
        await expect(
            page.getByText("Exact quotation presence only (not semantic verification)"),
        ).toBeVisible();
    });

    test("supports reversible assumption approval and rejection", async ({ page }) => {
        await page.route("**/api/v1/analysis", async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify(MOCK_ANALYSIS),
            });
        });

        await page.goto("/");
        await page.getByRole("button", { name: "Use sample request" }).click();
        await page.getByRole("button", { name: "Analyse requirements" }).click();

        const approveButton = page.getByRole("button", { name: "Approve assumption" });
        const rejectButton = page.getByRole("button", { name: "Reject assumption" });
        const assumptionsSection = page.locator("#assumptions");

        await approveButton.click();
        await expect(approveButton).toHaveAttribute("aria-pressed", "true");
        await expect(assumptionsSection.getByText("approved", { exact: true })).toBeVisible();

        // Clicking active button toggles back to awaiting review
        await approveButton.click();
        await expect(approveButton).toHaveAttribute("aria-pressed", "false");
        await expect(assumptionsSection.getByText("awaiting review", { exact: true })).toBeVisible();

        await rejectButton.click();
        await expect(rejectButton).toHaveAttribute("aria-pressed", "true");
        await page.getByRole("button", { name: "Reset review" }).click();
        await expect(assumptionsSection.getByText("awaiting review", { exact: true })).toBeVisible();
    });

    test("cancels an in-progress analysis without showing an error alert", async ({ page }) => {
        await page.addInitScript(() => {
            window.fetch = (_input, init) =>
                new Promise((_resolve, reject) => {
                    const signal = init?.signal;

                    if (signal?.aborted) {
                        reject(new DOMException("Request aborted", "AbortError"));
                        return;
                    }

                    signal?.addEventListener(
                        "abort",
                        () => {
                            reject(new DOMException("Request aborted", "AbortError"));
                        },
                        { once: true },
                    );
                });
        });

        await page.goto("/");
        await page.getByRole("button", { name: "Use sample request" }).click();
        await page.getByRole("button", { name: "Analyse requirements" }).click();

        await expect(page.getByRole("button", { name: "Cancel analysis" })).toBeVisible();
        await page.getByRole("button", { name: "Cancel analysis" }).click();

        await expect(
            page.getByText("Analysis cancelled. Your client request is still ready to edit or resubmit."),
        ).toBeVisible();
        await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
        await expect(page.getByText("Unable to connect to BriefReady.")).toHaveCount(0);
        await expect(page.getByRole("button", { name: "Analyse requirements" })).toBeEnabled();
    });

    test("shows whitespace-only guidance and keeps analysis disabled", async ({ page }) => {
        await page.goto("/");

        const input = page.getByLabel("Client request");
        await input.fill(" ".repeat(35));

        await expect(
            page.getByText("whitespace only — enter at least 30 non-whitespace characters"),
        ).toBeVisible();
        await expect(page.getByRole("button", { name: "Analyse requirements" })).toBeDisabled();
    });

    test("shows copy errors near the Copy brief control", async ({ page }) => {
        await page.addInitScript(() => {
            Object.defineProperty(navigator, "clipboard", {
                configurable: true,
                value: {
                    writeText: () => Promise.reject(new Error("Clipboard denied")),
                },
            });
        });

        await page.route("**/api/v1/analysis", async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify(MOCK_ANALYSIS),
            });
        });

        await page.goto("/");
        await page.getByRole("button", { name: "Use sample request" }).click();
        await page.getByRole("button", { name: "Analyse requirements" }).click();

        await page.getByRole("button", { name: "Copy brief" }).click();

        await expect(
            page.locator("#brief").getByRole("alert"),
        ).toContainText("Unable to copy the brief.");
    });

    test("shows BriefReady branding and section nav on mobile after analysis", async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });

        await page.route("**/api/v1/analysis", async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify(MOCK_ANALYSIS),
            });
        });

        await page.goto("/");
        await expect(page.locator("header").getByText("BriefReady")).toBeVisible();

        await page.getByRole("button", { name: "Use sample request" }).click();
        await page.getByRole("button", { name: "Analyse requirements" }).click();

        const mobileNav = page.getByRole("navigation", { name: "Result sections" });
        await expect(mobileNav).toBeVisible();
        await expect(mobileNav.getByRole("link", { name: "Potential assumptions" })).toBeVisible();
        await expect(mobileNav.getByRole("link", { name: "Future possibilities" })).toBeVisible();
    });
});
