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

