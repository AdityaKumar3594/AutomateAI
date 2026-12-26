import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import Activity, {
  ACTIVITY_APPS,
  ACTIVITY_STATUSES,
  ACTIVITY_TYPES,
} from "../models/activity.model.js";
import {
  createActivity,
  deleteActivity,
  getActivities,
} from "../controllers/activity.controller.js";
import activityRouter from "../routes/activity.routes.js";
import protect from "../middleware/protect.js";

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

test("Activity model validates required fields, enums, defaults, and index", () => {
  const missingDoc = new Activity({});
  const missingErr = missingDoc.validateSync();
  assert.ok(missingErr.errors.userId);
  assert.ok(missingErr.errors.type);
  assert.ok(missingErr.errors.title);

  const validDoc = new Activity({
    userId: new mongoose.Types.ObjectId(),
    type: "email_sent",
    title: "Email Sent",
    app: "gmail",
    description: "Weekly update",
    metadata: { messageId: "m1" },
  });
  assert.equal(validDoc.validateSync(), undefined);
  assert.equal(validDoc.status, "success");

  const badEnumDoc = new Activity({
    userId: new mongoose.Types.ObjectId(),
    type: "invalid_type",
    title: "Bad",
    app: "unknown_app",
    status: "pending",
  });
  const enumErr = badEnumDoc.validateSync();
  assert.ok(enumErr.errors.type);
  assert.ok(enumErr.errors.app);
  assert.ok(enumErr.errors.status);

  assert.ok(ACTIVITY_TYPES.includes("calendar_event"));
  assert.ok(ACTIVITY_APPS.includes("cloudinary"));
  assert.ok(ACTIVITY_STATUSES.includes("failed"));

  const indexes = Activity.schema.indexes();
  assert.ok(
    indexes.some(
      ([fields]) => fields.userId === 1 && fields.createdAt === -1,
    ),
  );
});

test("activity routes are protected by the protect middleware", () => {
  const usesProtect = activityRouter.stack.some(
    (layer) => layer.handle === protect,
  );
  assert.equal(usesProtect, true);

  const registeredPaths = activityRouter.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      path: layer.route.path,
      methods: Object.keys(layer.route.methods),
    }));

  assert.ok(registeredPaths.some((r) => r.path === "/" && r.methods.includes("get")));
  assert.ok(registeredPaths.some((r) => r.path === "/" && r.methods.includes("post")));
  assert.ok(registeredPaths.some((r) => r.path === "/" && r.methods.includes("delete")));
  assert.ok(registeredPaths.some((r) => r.path === "/:id" && r.methods.includes("delete")));
});

test("createActivity validates input and ignores client-supplied userId", async () => {
  const userId = new mongoose.Types.ObjectId();
  const spoofedUserId = new mongoose.Types.ObjectId();
  const origCreate = Activity.create;
  let capturedDoc = null;

  Activity.create = async (doc) => {
    capturedDoc = doc;
    return { _id: new mongoose.Types.ObjectId(), ...doc };
  };

  try {
    // Reject invalid type
    const badRes = createMockRes();
    await createActivity(
      { user: { _id: userId }, body: { type: "nope", title: "Test" } },
      badRes,
    );
    assert.equal(badRes.statusCode, 400);
    assert.equal(badRes.body.success, false);

    // Ignore spoofed userId
    const okRes = createMockRes();
    await createActivity(
      {
        user: { _id: userId },
        body: {
          userId: spoofedUserId,
          type: "reminder",
          title: "Exam at 10 PM",
          app: "google_calendar",
        },
      },
      okRes,
    );
    assert.equal(okRes.statusCode, 201);
    assert.equal(okRes.body.success, true);
    assert.equal(capturedDoc.userId.toString(), userId.toString());
  } finally {
    Activity.create = origCreate;
  }
});

test("getActivities caps limit at 100 and scopes query by req.user._id", async () => {
  const userId = new mongoose.Types.ObjectId();
  const origFind = Activity.find;
  let capturedFilter = null;
  let capturedLimit = null;

  Activity.find = (filter) => {
    capturedFilter = filter;
    return {
      sort: () => ({
        limit: (n) => {
          capturedLimit = n;
          return { lean: async () => [] };
        },
      }),
    };
  };

  try {
    const res = createMockRes();
    await getActivities(
      { user: { _id: userId }, query: { limit: "999" } },
      res,
    );
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.equal(capturedFilter.userId.toString(), userId.toString());
    assert.equal(capturedLimit, 100);
  } finally {
    Activity.find = origFind;
  }
});

test("deleteActivity returns 404 for invalid id or non-owned activity", async () => {
  const userId = new mongoose.Types.ObjectId();
  const invalidRes = createMockRes();
  await deleteActivity(
    { user: { _id: userId }, params: { id: "not-an-object-id" } },
    invalidRes,
  );
  assert.equal(invalidRes.statusCode, 404);

  const origDelete = Activity.findOneAndDelete;
  Activity.findOneAndDelete = async () => null;
  try {
    const notFoundRes = createMockRes();
    await deleteActivity(
      {
        user: { _id: userId },
        params: { id: new mongoose.Types.ObjectId().toString() },
      },
      notFoundRes,
    );
    assert.equal(notFoundRes.statusCode, 404);
    assert.equal(notFoundRes.body.success, false);
  } finally {
    Activity.findOneAndDelete = origDelete;
  }
});
