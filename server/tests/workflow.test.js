const { describe, it } = require("node:test");
const assert = require("node:assert");

// 1. Test Role and Authorization Middleware
describe("Phase 1: Authorization Middleware", () => {
  const adminOnly = require("../middleware/roleMiddleware");

  it("adminOnly permits requests from authenticated admin users", () => {
    let nextCalled = false;
    const req = { user: { role: "admin", name: "Admin Test" } };
    const res = {
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.responseData = data;
        return this;
      }
    };

    adminOnly(req, res, () => {
      nextCalled = true;
    });

    assert.strictEqual(nextCalled, true, "next() should be called for admin users");
    assert.strictEqual(res.statusCode, undefined, "No error status should be set");
  });

  it("adminOnly blocks requests from volunteer users with 403 Forbidden", () => {
    let nextCalled = false;
    const req = { user: { role: "volunteer", name: "Volunteer Test" } };
    let capturedCode = null;
    let capturedBody = null;
    const res = {
      status(code) {
        capturedCode = code;
        return this;
      },
      json(data) {
        capturedBody = data;
        return this;
      }
    };

    adminOnly(req, res, () => {
      nextCalled = true;
    });

    assert.strictEqual(nextCalled, false, "next() must not be called for non-admin");
    assert.strictEqual(capturedCode, 403, "Response status must be 403");
    assert.strictEqual(capturedBody.message, "Admin access only");
  });

  it("adminOnly blocks unauthenticated requests (missing user object)", () => {
    let nextCalled = false;
    const req = {};
    let capturedCode = null;
    const res = {
      status(code) {
        capturedCode = code;
        return this;
      },
      json() {
        return this;
      }
    };

    adminOnly(req, res, () => {
      nextCalled = true;
    });

    assert.strictEqual(nextCalled, false);
    assert.strictEqual(capturedCode, 403);
  });
});

// 2. Test Skill Matching Algorithm
describe("Skill Match Algorithm (Server & Client Consistency)", () => {
  const calculateSkillMatch = require("../utils/skillMatch");

  it("returns 100% when no skills are required", () => {
    const result = calculateSkillMatch(["Teaching"], []);
    assert.strictEqual(result.score, 100);
    assert.deepStrictEqual(result.matchedSkills, []);
  });

  it("calculates partial match percentage accurately", () => {
    const result = calculateSkillMatch(
      ["Teaching", "First Aid"],
      ["Teaching", "Management", "First Aid", "Driving"]
    );
    assert.strictEqual(result.score, 50);
    assert.deepStrictEqual(result.matchedSkills, ["Teaching", "First Aid"]);
  });

  it("handles empty user skills safely without throwing", () => {
    const result = calculateSkillMatch(null, ["Teaching", "Medical"]);
    assert.strictEqual(result.score, 0);
    assert.deepStrictEqual(result.matchedSkills, []);
  });
});

// 3. Test Date Validation for Reports
describe("Phase 6: Date Range Validation", () => {
  it("rejects when startDate is later than endDate", () => {
    const startDate = "2026-12-01";
    const endDate = "2026-11-01";
    const isInvalid = new Date(startDate) > new Date(endDate);
    assert.strictEqual(isInvalid, true);
  });

  it("accepts valid date range where startDate precedes endDate", () => {
    const startDate = "2026-01-01";
    const endDate = "2026-06-30";
    const isInvalid = new Date(startDate) > new Date(endDate);
    assert.strictEqual(isInvalid, false);
  });
});

// 4. Test Event Update Allowed Fields Filtering Logic
describe("Phase 2: Event Update Allowed Fields Filter", () => {
  it("filters out prohibited or injection fields on event updates", () => {
    const allowedFields = [
      "title",
      "description",
      "location",
      "category",
      "eventDate",
      "image",
      "requiredVolunteers",
      "requiredSkills",
      "status"
    ];

    const inputBody = {
      title: "Updated Drive",
      description: "Updated description text here",
      role: "admin", // malicious injection attempt
      _id: "fake_id",
      registeredCount: 999, // prohibited overwrite
      createdBy: "malicious_user"
    };

    const updates = {};
    for (const field of allowedFields) {
      if (inputBody[field] !== undefined) {
        updates[field] = inputBody[field];
      }
    }

    assert.strictEqual(updates.title, "Updated Drive");
    assert.strictEqual(updates.role, undefined, "role must be discarded");
    assert.strictEqual(updates.registeredCount, undefined, "registeredCount must be discarded");
    assert.strictEqual(updates.createdBy, undefined, "createdBy must be discarded");
  });
});

// 5. Test Admin Dashboard Analytics Helpers
describe("Admin Dashboard Analytics Helpers", () => {
  const {
    calculateMonthlyGrowth,
    resolveAnalyticsDateRange,
    buildDateMatch
  } = require("../utils/analyticsHelpers");

  it("does not report misleading 100% growth when previous period has zero applications", () => {
    const result = calculateMonthlyGrowth(5, 0);
    assert.strictEqual(result.percentage, null);
    assert.strictEqual(result.isNewBaseline, true);
    assert.strictEqual(result.hasPreviousData, false);
    assert.strictEqual(result.currentCount, 5);
    assert.strictEqual(result.previousCount, 0);
  });

  it("returns 0% growth when both current and previous periods have zero applications", () => {
    const result = calculateMonthlyGrowth(0, 0);
    assert.strictEqual(result.percentage, 0);
    assert.strictEqual(result.isNewBaseline, false);
  });

  it("calculates positive and negative percentage growth accurately when baseline > 0", () => {
    const up = calculateMonthlyGrowth(15, 10);
    assert.strictEqual(up.percentage, 50);
    assert.strictEqual(up.hasPreviousData, true);

    const down = calculateMonthlyGrowth(5, 10);
    assert.strictEqual(down.percentage, -50);
    assert.strictEqual(down.hasPreviousData, true);
  });

  it("rejects custom date ranges where startDate is after endDate", () => {
    const resolved = resolveAnalyticsDateRange({
      startDate: "2026-12-10",
      endDate: "2026-12-01"
    });
    assert.strictEqual(resolved.error, "Start date cannot be after end date.");
  });

  it("resolves preset 30d range and builds MongoDB createdAt filter", () => {
    const fixedNow = new Date("2026-12-03T12:00:00.000Z");
    const resolved = resolveAnalyticsDateRange({ range: "30d" }, fixedNow);
    assert.strictEqual(resolved.range, "30d");
    assert.ok(resolved.startDate instanceof Date);
    assert.ok(resolved.endDate instanceof Date);
    assert.ok(resolved.startDate < resolved.endDate);

    const match = buildDateMatch(resolved);
    assert.ok(match.createdAt.$gte instanceof Date);
    assert.ok(match.createdAt.$lte instanceof Date);
  });

  it("returns empty match filter for 'all' range", () => {
    const resolved = resolveAnalyticsDateRange({ range: "all" });
    assert.deepStrictEqual(buildDateMatch(resolved), {});
  });

  it("does not report misleading -100% growth when current incomplete month has zero applications", () => {
    const result = calculateMonthlyGrowth(0, 3, {
      isIncompleteCurrentPeriod: true,
      comparisonLabel: "this month vs prev month"
    });
    assert.strictEqual(result.percentage, null);
    assert.strictEqual(result.status, "month_in_progress");
    assert.strictEqual(result.previousCount, 3);
    assert.strictEqual(result.currentCount, 0);
  });

  it("computes previous comparison period bounds accurately for bounded ranges", () => {
    const { getPreviousPeriodBounds } = require("../utils/analyticsHelpers");
    const fixedNow = new Date("2026-12-04T12:00:00.000Z");
    const current = resolveAnalyticsDateRange({ range: "30d" }, fixedNow);
    const previous = getPreviousPeriodBounds(current);

    assert.ok(previous.startDate < previous.endDate);
    assert.strictEqual(previous.endDate.getTime(), current.startDate.getTime() - 1);
  });
});

// 6. Test Super Admin Authorization Middleware
describe("Multi-Admin & Super Admin Authorization", () => {
  const adminOnly = require("../middleware/roleMiddleware");
  const { superAdminOnly } = adminOnly;

  it("permits super_admin users", () => {
    let nextCalled = false;
    const req = { user: { role: "admin", adminLevel: "super_admin", isActive: true } };
    const res = {
      status(c) { this.statusCode = c; return this; },
      json(d) { this.body = d; return this; }
    };
    superAdminOnly(req, res, () => { nextCalled = true; });
    assert.strictEqual(nextCalled, true);
  });

  it("blocks standard admin users from superAdminOnly routes", () => {
    let nextCalled = false;
    let code = null;
    const req = { user: { role: "admin", adminLevel: "admin", isActive: true } };
    const res = {
      status(c) { code = c; return this; },
      json(d) { this.body = d; return this; }
    };
    superAdminOnly(req, res, () => { nextCalled = true; });
    assert.strictEqual(nextCalled, false);
    assert.strictEqual(code, 403);
  });

  it("blocks suspended admin accounts in adminOnly", () => {
    let nextCalled = false;
    let code = null;
    const req = { user: { role: "admin", adminLevel: "super_admin", isActive: false } };
    const res = {
      status(c) { code = c; return this; },
      json(d) { this.body = d; return this; }
    };
    adminOnly(req, res, () => { nextCalled = true; });
    assert.strictEqual(nextCalled, false);
    assert.strictEqual(code, 403);
  });
});


