import assert from "node:assert/strict";
import crypto from "node:crypto";
import { describe, it } from "node:test";
import { connectDB } from "../config/db.js";
import { validateBackendEnv } from "../config/env.js";
import {
  getMailerDiagnostics,
  readMailConfig,
  verifyMailerConnection,
} from "../config/mailer.js";
import {
  getRazorpayClient,
  getRazorpayDiagnostics,
  normalizeRazorpayApiError,
  readRazorpayConfig,
  verifyRazorpayConnection,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "../config/razorpay.js";
import { createAuthController } from "../controllers/authController.js";
import { createEventController } from "../controllers/eventController.js";
import { createPaymentController } from "../controllers/paymentController.js";
import { createRegistrationController } from "../controllers/registrationController.js";
import { createSponsorController } from "../controllers/sponsorController.js";
import {
  createRequireAdmin,
  createRequireVerifiedEmail,
  createVerifyFirebaseToken,
} from "../middleware/authMiddleware.js";
import { createRateLimiter } from "../middleware/rateLimit.js";
import { buildAllowedOrigins, createApp } from "../server.js";
import {
  buildRegistrationReceiptEmail,
  resolveReceiptRecipients,
  sendRegistrationEmail,
} from "../utils/sendRegistrationEmail.js";

function makeRes() {
  return {
    statusCode: 200,
    body: null,
    headers: {},
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(c) {
      this.statusCode = c;
      return this;
    },
    json(b) {
      this.body = b;
      return this;
    },
  };
}

function makeInMemoryModels(initialEvents = []) {
  const users = [];
  const events = [...initialEvents];
  const registrations = [];
  const payments = [];
  const sponsors = [];
  let seq = 0;

  const UserModel = {
    async findOne(q) {
      const match = users.find((u) => u.uid === q.uid) || null;
      return match;
    },
    findOneAndUpdate(q, update, opts) {
      const idx = users.findIndex((u) => u.uid === q.uid);
      if (idx === -1) {
        if (!opts?.upsert) return null;
        const created = {
          _id: `u_${users.length + 1}`,
          uid: update.$setOnInsert?.uid || q.uid,
          role: update.$setOnInsert?.role || "student",
          ...(update.$set || {}),
        };
        users.push(created);
        return created;
      }
      users[idx] = { ...users[idx], ...(update.$set || {}) };
      return users[idx];
    },
  };
  // Support .select("role") chaining cleanly on Promise-like findOne
  const origUserFindOne = UserModel.findOne;
  UserModel.findOne = (q) => {
    const p = origUserFindOne(q);
    p.select = () => p;
    return p;
  };

  const EventModel = {
    find(q) {
      const list = events.filter((e) =>
        q.isActive === undefined ? true : e.isActive === q.isActive
      );
      return {
        sort() {
          return this;
        },
        select() {
          return Promise.resolve(list);
        },
      };
    },
    findOne(q) {
      const match =
        events.find(
          (e) =>
            String(e._id) === String(q._id) &&
            (q.isActive === undefined || e.isActive === q.isActive)
        ) || null;
      const p = Promise.resolve(match);
      p.select = () => Promise.resolve(match);
      return p;
    },
    async findById(id) {
      return events.find((e) => String(e._id) === String(id)) || null;
    },
  };

  const RegistrationModel = {
    find(q = {}) {
      const matchesClause = (r, clause) => {
        if (clause["leader.userId"] && r.leader?.userId !== clause["leader.userId"]) {
          return false;
        }
        if (clause["members.email"]) {
          const hasMember = Array.isArray(r.members) && r.members.some((m) => m.email === clause["members.email"]);
          if (!hasMember) return false;
        }
        if (clause.paymentStatus?.$in && !clause.paymentStatus.$in.includes(r.paymentStatus)) {
          return false;
        }
        return true;
      };

      const rows = registrations.filter((r) => {
        if (Array.isArray(q.$or)) {
          return q.$or.some((clause) => matchesClause(r, clause));
        }
        return matchesClause(r, q);
      });

      const promise = Promise.resolve(rows);
      promise.sort = () => Promise.resolve([...rows].reverse());
      return promise;
    },
    async findById(id) {
      return registrations.find((r) => String(r._id) === String(id)) || null;
    },
    async findOne(q) {
      return (
        registrations.find((r) => {
          if (q.eventId && String(r.eventId) !== String(q.eventId)) return false;
          if (q["leader.userId"] && r.leader.userId !== q["leader.userId"])
            return false;
          return true;
        }) || null
      );
    },
    async create(doc) {
      const rec = {
        ...doc,
        _id: `65f0000000000000000001${String(registrations.length + 10)}`,
        createdAt: new Date(),
      };
      registrations.push(rec);
      return rec;
    },
    async findByIdAndUpdate(id, update) {
      const idx = registrations.findIndex((r) => String(r._id) === String(id));
      if (idx === -1) return null;
      registrations[idx] = { ...registrations[idx], ...(update.$set || {}) };
      return registrations[idx];
    },
    async findOneAndUpdate(filter, update) {
      const idx = registrations.findIndex((r) => {
        if (filter._id && String(r._id) !== String(filter._id)) return false;
        if (filter.razorpayOrderId && r.razorpayOrderId !== filter.razorpayOrderId)
          return false;
        if (
          filter.paymentStatus?.$ne &&
          r.paymentStatus === filter.paymentStatus.$ne
        )
          return false;
        if (
          filter.paymentStatus?.$in &&
          !filter.paymentStatus.$in.includes(r.paymentStatus)
        )
          return false;
        if (
          typeof filter.paymentStatus === "string" &&
          r.paymentStatus !== filter.paymentStatus
        )
          return false;
        return true;
      });
      if (idx === -1) return null;
      registrations[idx] = { ...registrations[idx], ...(update.$set || {}) };
      return registrations[idx];
    },
  };

  const PaymentModel = {
    async findById(id) {
      return payments.find((p) => String(p._id) === String(id)) || null;
    },
    findOne(q) {
      const match =
        payments.find((p) => {
          if (q.razorpayOrderId && p.razorpayOrderId !== q.razorpayOrderId)
            return false;
          if (q.registrationId && String(p.registrationId) !== String(q.registrationId))
            return false;
          if (q.razorpayPaymentId && p.razorpayPaymentId !== q.razorpayPaymentId)
            return false;
          if (q._id?.$ne && String(p._id) === String(q._id.$ne)) return false;
          return true;
        }) || null;
      const promise = Promise.resolve(match);
      promise.select = () => Promise.resolve(match);
      return promise;
    },
    async create(doc) {
      const rec = {
        ...doc,
        _id: `65f0000000000000000002${String(payments.length + 10)}`,
        webhookEventsProcessed: [],
      };
      payments.push(rec);
      return rec;
    },
    async findByIdAndUpdate(id, update) {
      const idx = payments.findIndex((p) => String(p._id) === String(id));
      if (idx === -1) return null;
      if (update.$set) payments[idx] = { ...payments[idx], ...update.$set };
      if (update.$addToSet?.webhookEventsProcessed) {
        payments[idx].webhookEventsProcessed = [
          ...new Set([
            ...(payments[idx].webhookEventsProcessed || []),
            update.$addToSet.webhookEventsProcessed,
          ]),
        ];
      }
      return payments[idx];
    },
    async findOneAndUpdate(filter, update) {
      const idx = payments.findIndex((p) => {
        if (filter._id && String(p._id) !== String(filter._id)) return false;
        if (filter.razorpayOrderId && p.razorpayOrderId !== filter.razorpayOrderId)
          return false;
        if (
          filter.registrationId &&
          String(p.registrationId) !== String(filter.registrationId)
        )
          return false;
        if (
          filter.paymentStatus?.$ne &&
          p.paymentStatus === filter.paymentStatus.$ne
        )
          return false;
        if (
          typeof filter.paymentStatus === "string" &&
          p.paymentStatus !== filter.paymentStatus
        )
          return false;
        return true;
      });
      if (idx === -1) return null;
      if (update.$set) payments[idx] = { ...payments[idx], ...update.$set };
      if (update.$addToSet?.webhookEventsProcessed) {
        payments[idx].webhookEventsProcessed = [
          ...new Set([
            ...(payments[idx].webhookEventsProcessed || []),
            update.$addToSet.webhookEventsProcessed,
          ]),
        ];
      }
      return payments[idx];
    },
  };

  const SponsorModel = {
    async create(doc) {
      const rec = { ...doc, _id: `sp_${sponsors.length + 1}` };
      sponsors.push(rec);
      return rec;
    },
  };

  return {
    users,
    events,
    registrations,
    payments,
    sponsors,
    UserModel,
    EventModel,
    RegistrationModel,
    PaymentModel,
    SponsorModel,
    generateNumber: async () => `TECH27-REG-${String(++seq).padStart(4, "0")}`,
  };
}

describe("TECHITHON'27 Backend Complete Audit Test Suite", () => {
  it("1. Database connection success, missing URI, and connection failure", async () => {
    const conn = await connectDB({
      mongoUri: "mongodb://mock-atlas-host/techithon",
      exitOnFailure: false,
      connectFn: async (uri, opts) => {
        assert.equal(opts.serverSelectionTimeoutMS, 10000);
        return { connection: { host: "mock-atlas-host" }, uri };
      },
    });
    assert.equal(conn.connection.host, "mock-atlas-host");

    await assert.rejects(
      () =>
        connectDB({
          mongoUri: "",
          exitOnFailure: false,
          connectFn: async () => ({}),
        }),
      /MONGO_URI is not set/
    );

    await assert.rejects(
      () =>
        connectDB({
          mongoUri: "mongodb://bad-host/db",
          exitOnFailure: false,
          connectFn: async () => {
            throw new Error("ECONNREFUSED");
          },
        }),
      /ECONNREFUSED/
    );
  });

  it("2. Firebase token verification: valid token, missing header, expired token, unconfigured", async () => {
    const verifyValid = createVerifyFirebaseToken(() => ({
      async verifyIdToken(token) {
        assert.equal(token, "valid_tok");
        return {
          uid: "fb_uid_1",
          email: "student@ace.edu",
          name: "Student One",
          firebase: { sign_in_provider: "google.com" },
        };
      },
    }));

    let nextCalled = false;
    const reqOk = { headers: { authorization: "Bearer valid_tok" } };
    const resOk = makeRes();
    await verifyValid(reqOk, resOk, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
    assert.equal(reqOk.user.uid, "fb_uid_1");

    const resMissing = makeRes();
    await verifyValid({ headers: {} }, resMissing, () => {});
    assert.equal(resMissing.statusCode, 401);

    const verifyExpired = createVerifyFirebaseToken(() => ({
      async verifyIdToken() {
        const err = new Error("Token expired");
        err.code = "auth/id-token-expired";
        throw err;
      },
    }));
    const resExpired = makeRes();
    await verifyExpired(
      { headers: { authorization: "Bearer expired_tok" } },
      resExpired,
      () => {}
    );
    assert.equal(resExpired.statusCode, 401);

    const verifyUnconfigured = createVerifyFirebaseToken(() => null);
    const resUnconf = makeRes();
    await verifyUnconfigured(
      { headers: { authorization: "Bearer any" } },
      resUnconf,
      () => {}
    );
    assert.equal(resUnconf.statusCode, 503);
  });

  it("3. Student profile creation, update, and role-tampering prevention", async () => {
    const db = makeInMemoryModels();
    const authCtrl = createAuthController({ UserModel: db.UserModel });

    // Create student profile (attempting role: "admin" in body must be ignored)
    const resCreate = makeRes();
    await authCtrl.syncUser(
      {
        user: {
          uid: "uid_stu_1",
          email: "Amit@ACE.edu",
          name: "Amit Mishra",
          picture: "https://pic.test/a.png",
          firebase: { sign_in_provider: "google.com" },
        },
        body: { role: "admin", uid: "hijacked" },
      },
      resCreate
    );
    assert.equal(resCreate.statusCode, 200);
    assert.equal(resCreate.body.user.role, "student");
    assert.equal(resCreate.body.user.uid, "uid_stu_1");

    // Update profile fields without elevating role
    const resUpdate = makeRes();
    await authCtrl.syncUser(
      {
        user: {
          uid: "uid_stu_1",
          email: "amit@ace.edu",
          name: "Amit R. Mishra",
          picture: "https://pic.test/b.png",
          firebase: { sign_in_provider: "google.com" },
        },
        body: { role: "admin" },
      },
      resUpdate
    );
    assert.equal(resUpdate.statusCode, 200);
    assert.equal(resUpdate.body.user.name, "Amit R. Mishra");
    assert.equal(resUpdate.body.user.role, "student");

    const resMe = makeRes();
    await authCtrl.getCurrentUser({ user: { uid: "uid_stu_1" } }, resMe);
    assert.equal(resMe.statusCode, 200);
    assert.equal(resMe.body.user.name, "Amit R. Mishra");

    const resMissing = makeRes();
    await authCtrl.getCurrentUser({ user: { uid: "uid_unknown" } }, resMissing);
    assert.equal(resMissing.statusCode, 404);
  });

  it("4, 5, 6, 7, 8. Individual/team registration, mixed colleges/branches, limits, duplicates, inactive/expired, free event", async () => {
    const futureDate = new Date("2027-03-14T23:59:59+05:30");
    const pastDate = new Date("2025-01-01T00:00:00Z");
    const events = [
      {
        _id: "65f000000000000000000001",
        title: "Sim Racing XR",
        category: "Arena & XR",
        registrationType: "individual",
        minTeamSize: 1,
        maxTeamSize: 1,
        registrationFee: 0,
        isActive: true,
        registrationDeadline: futureDate,
      },
      {
        _id: "65f000000000000000000002",
        title: "Hackithon 24H",
        category: "AI & Software",
        registrationType: "team",
        minTeamSize: 2,
        maxTeamSize: 4,
        registrationFee: 400,
        isActive: true,
        registrationDeadline: futureDate,
      },
      {
        _id: "65f000000000000000000003",
        title: "Inactive Event",
        category: "Hardware",
        registrationType: "individual",
        minTeamSize: 1,
        maxTeamSize: 1,
        registrationFee: 100,
        isActive: false,
        registrationDeadline: futureDate,
      },
      {
        _id: "65f000000000000000000004",
        title: "Expired Event",
        category: "Hardware",
        registrationType: "individual",
        minTeamSize: 1,
        maxTeamSize: 1,
        registrationFee: 100,
        isActive: true,
        registrationDeadline: pastDate,
      },
    ];

    const db = makeInMemoryModels(events);
    const mailLog = [];
    const regCtrl = createRegistrationController({
      EventModel: db.EventModel,
      RegistrationModel: db.RegistrationModel,
      generateNumber: db.generateNumber,
      sendEmail: (reg) =>
        sendRegistrationEmail(reg, {
          transporter: {
            async sendMail(msg) {
              mailLog.push(msg);
              return { messageId: `m_${mailLog.length}` };
            },
          },
          from: "TECHITHON <noreply@test>",
        }),
      isValidObjectId: () => true,
    });

    // Public active events list & inactive check
    const evCtrl = createEventController({
      EventModel: db.EventModel,
      isValidObjectId: (id) => /^[a-f0-9]{24}$/i.test(id),
    });
    const listRes = makeRes();
    await evCtrl.getActiveEvents({}, listRes);
    assert.equal(listRes.statusCode, 200);
    assert.equal(listRes.body.count, 3);

    const inactiveGetRes = makeRes();
    await evCtrl.getEventById({ params: { id: events[2]._id } }, inactiveGetRes);
    assert.equal(inactiveGetRes.statusCode, 404);

    // Individual free event skips Razorpay and emails immediately
    const freeRes = makeRes();
    await regCtrl.createRegistration(
      {
        user: { uid: "u_solo", email: "solo@ace.edu" },
        params: { eventId: events[0]._id },
        body: {
          teamName: "SoloRacer",
          leader: {
            name: "Rohan",
            phone: "9876543210",
            collegeName: "ACE",
            branch: "EXTC",
            year: "TE",
          },
          members: [],
        },
      },
      freeRes
    );
    assert.equal(freeRes.statusCode, 201);
    assert.equal(freeRes.body.requiresPayment, false);
    assert.equal(freeRes.body.registration.paymentStatus, "not_applicable");
    assert.equal(mailLog.length, 1);

    // Duplicate free registration blocked with 409
    const dupFreeRes = makeRes();
    await regCtrl.createRegistration(
      {
        user: { uid: "u_solo", email: "solo@ace.edu" },
        params: { eventId: events[0]._id },
        body: {
          teamName: "SoloRacer",
          leader: {
            name: "Rohan",
            phone: "9876543210",
            collegeName: "ACE",
            branch: "EXTC",
            year: "TE",
          },
          members: [],
        },
      },
      dupFreeRes
    );
    assert.equal(dupFreeRes.statusCode, 409);

    // Team registration with 4 members from different colleges/branches/years
    const teamRes = makeRes();
    await regCtrl.createRegistration(
      {
        user: { uid: "u_team", email: "lead@ace.edu" },
        params: { eventId: events[1]._id },
        body: {
          teamName: "Quantum Crew",
          leader: {
            name: "Amit",
            phone: "9111111111",
            collegeName: "Atharva College",
            branch: "CS",
            year: "BE",
          },
          members: [
            { name: "M1", email: "m1@vjti.edu", phone: "9222222222", collegeName: "VJTI", branch: "IT", year: "TE" },
            { name: "M2", email: "m2@spit.edu", phone: "9333333333", collegeName: "SPIT", branch: "EXTC", year: "SE" },
            { name: "M3", email: "m3@djscoe.edu", phone: "9444444444", collegeName: "DJSCE", branch: "AI&DS", year: "FE" },
          ],
        },
      },
      teamRes
    );
    assert.equal(teamRes.statusCode, 201);
    assert.equal(teamRes.body.registration.teamSize, 4);
    assert.equal(teamRes.body.requiresPayment, true);
    assert.equal(mailLog.length, 1, "No early email before payment for paid event");

    // Exceeding max team size rejected
    const oversizedRes = makeRes();
    await regCtrl.createRegistration(
      {
        user: { uid: "u_over", email: "over@ace.edu" },
        params: { eventId: events[1]._id },
        body: {
          teamName: "Too Big",
          leader: { name: "L", phone: "9111111111", collegeName: "C", branch: "B", year: "Y" },
          members: [1, 2, 3, 4].map((i) => ({
            name: `M${i}`,
            email: `m${i}@ace.edu`,
            phone: `900000000${i}`,
            collegeName: "C",
            branch: "B",
            year: "Y",
          })),
        },
      },
      oversizedRes
    );
    assert.equal(oversizedRes.statusCode, 400);

    // Inactive & expired event registrations blocked
    const resInactive = makeRes();
    await regCtrl.createRegistration(
      {
        user: { uid: "u_inact", email: "a@ace.edu" },
        params: { eventId: events[2]._id },
        body: {
          teamName: "X",
          leader: { name: "A", phone: "9876543210", collegeName: "ACE", branch: "CS", year: "TE" },
        },
      },
      resInactive
    );
    assert.equal(resInactive.statusCode, 404);

    const resExpired = makeRes();
    await regCtrl.createRegistration(
      {
        user: { uid: "u_exp", email: "b@ace.edu" },
        params: { eventId: events[3]._id },
        body: {
          teamName: "Y",
          leader: { name: "B", phone: "9876543210", collegeName: "ACE", branch: "CS", year: "TE" },
        },
      },
      resExpired
    );
    assert.equal(resExpired.statusCode, 400);
  });

  it("9, 10, 11, 12, 13, 14, 15, 16. Razorpay order, failure, retry, invalid signature, webhook raw body, idempotency, multi-recipient & partial email failure", async () => {
    const TEST_KEY_ID = "rzp_test_demoKey123";
    const TEST_KEY_SECRET = "test_secret_abc123";
    const TEST_WEBHOOK_SECRET = "whsec_demo_999";

    const db = makeInMemoryModels([
      {
        _id: "65f000000000000000000010",
        title: "Hackithon 24H Flagship",
        category: "AI & Software",
        registrationType: "team",
        minTeamSize: 2,
        maxTeamSize: 4,
        registrationFee: 400,
        isActive: true,
        registrationDeadline: new Date("2027-03-14T23:59:59+05:30"),
      },
    ]);

    let orderSeq = 0;
    const sentMailCalls = [];

    // Fail delivery ONLY for m2@spit.edu to verify fault isolation (#16)
    const partialFailTransporter = {
      async sendMail(msg) {
        if (msg.to === "m2@spit.edu") {
          throw new Error("550 Mailbox unavailable");
        }
        sentMailCalls.push(msg);
        return { messageId: `msg_${sentMailCalls.length}` };
      },
    };

    const sendEmailFn = (reg) =>
      sendRegistrationEmail(reg, {
        transporter: partialFailTransporter,
        from: "TECHITHON <noreply@test>",
      });

    const regCtrl = createRegistrationController({
      EventModel: db.EventModel,
      RegistrationModel: db.RegistrationModel,
      generateNumber: db.generateNumber,
      sendEmail: sendEmailFn,
      isValidObjectId: () => true,
    });

    const payCtrl = createPaymentController({
      EventModel: db.EventModel,
      PaymentModel: db.PaymentModel,
      RegistrationModel: db.RegistrationModel,
      getClient: () => ({
        orders: {
          async create(opts) {
            orderSeq += 1;
            return { id: `order_audit_${orderSeq}`, ...opts };
          },
        },
      }),
      getKeyId: () => TEST_KEY_ID,
      isConfigured: () => true,
      isWebhookConfigured: () => true,
      verifySignature: (args) =>
        verifyRazorpayPaymentSignature({ ...args, keySecret: TEST_KEY_SECRET }),
      verifyWebhookSignature: (args) =>
        verifyRazorpayWebhookSignature({
          ...args,
          webhookSecret: TEST_WEBHOOK_SECRET,
        }),
      sendEmail: sendEmailFn,
      isValidObjectId: () => true,
    });

    // Create 4-member paid team registration
    const rRes = makeRes();
    await regCtrl.createRegistration(
      {
        user: { uid: "uid_team_1", email: "lead@ace.edu" },
        params: { eventId: "65f000000000000000000010" },
        body: {
          teamName: "Cyber Phoenix",
          leader: { name: "Amit", phone: "9111111111", collegeName: "ACE", branch: "CS", year: "BE" },
          members: [
            { name: "M1", email: "m1@vjti.edu", phone: "9222222222", collegeName: "VJTI", branch: "IT", year: "TE" },
            { name: "M2", email: "m2@spit.edu", phone: "9333333333", collegeName: "SPIT", branch: "EXTC", year: "SE" },
            { name: "M3", email: "m3@djscoe.edu", phone: "9444444444", collegeName: "DJSCE", branch: "AI", year: "FE" },
          ],
        },
      },
      rRes
    );
    assert.equal(rRes.statusCode, 201);
    const regId = rRes.body.registration.registrationId;

    // Order #1 (ignores frontend-injected amount)
    const o1 = makeRes();
    await payCtrl.createOrder(
      { user: { uid: "uid_team_1" }, body: { registrationId: regId, amount: 1 } },
      o1
    );
    assert.equal(o1.statusCode, 201);
    assert.equal(o1.body.order.amountPaise, 40000);
    assert.equal(o1.body.order.currency, "INR");

    // Unauthorized student cannot create order for another user's registration
    const unauthOrder = makeRes();
    await payCtrl.createOrder(
      { user: { uid: "uid_attacker" }, body: { registrationId: regId } },
      unauthOrder
    );
    assert.equal(unauthOrder.statusCode, 403);

    // Invalid signature rejected
    const badVerify = makeRes();
    await payCtrl.verifyPayment(
      {
        user: { uid: "uid_team_1" },
        body: {
          registrationId: regId,
          razorpay_order_id: o1.body.order.orderId,
          razorpay_payment_id: "pay_bad",
          razorpay_signature: "f".repeat(64),
        },
      },
      badVerify
    );
    assert.equal(badVerify.statusCode, 400);
    assert.equal(sentMailCalls.length, 0);

    // Failed / cancelled payment & Retry generates unique order without duplicate registration
    const failRes = makeRes();
    await payCtrl.recordPaymentFailure(
      {
        user: { uid: "uid_team_1" },
        body: {
          registrationId: regId,
          razorpayOrderId: o1.body.order.orderId,
          code: "CANCELLED",
          reason: "User closed modal",
        },
      },
      failRes
    );
    assert.equal(failRes.statusCode, 200);

    const o2 = makeRes();
    await payCtrl.createOrder(
      { user: { uid: "uid_team_1" }, body: { registrationId: regId } },
      o2
    );
    assert.equal(o2.statusCode, 201);
    assert.notEqual(o2.body.order.orderId, o1.body.order.orderId);
    assert.equal(db.registrations.length, 1);

    // Valid signature completes payment, emails remaining 3 recipients despite 1 failure, preserves paid status
    const payId = "pay_audit_ok";
    const goodSig = crypto
      .createHmac("sha256", TEST_KEY_SECRET)
      .update(`${o2.body.order.orderId}|${payId}`)
      .digest("hex");

    const goodVerify = makeRes();
    await payCtrl.verifyPayment(
      {
        user: { uid: "uid_team_1" },
        body: {
          registrationId: regId,
          razorpay_order_id: o2.body.order.orderId,
          razorpay_payment_id: payId,
          razorpay_signature: goodSig,
        },
      },
      goodVerify
    );
    assert.equal(goodVerify.statusCode, 200);
    assert.equal(goodVerify.body.registration.paymentStatus, "paid");
    assert.equal(goodVerify.body.registration.emailStatus, "partial");
    assert.deepEqual(
      sentMailCalls.map((m) => m.to),
      ["lead@ace.edu", "m1@vjti.edu", "m3@djscoe.edu"]
    );
    assert.ok(!sentMailCalls[0].html.includes("9111111111"));
    assert.ok(!sentMailCalls[0].html.includes("lead@ace.edu"));

    // Duplicate webhook & duplicate verify send ZERO additional emails
    const app = createApp({
      webhookHandler: payCtrl.handleWebhook,
      checkDbState: false,
    });
    const server = app.listen(0);
    const port = server.address().port;
    const rawWebhook = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: payId,
            order_id: o2.body.order.orderId,
            amount: 40000,
            currency: "INR",
            method: "upi",
          },
        },
      },
    });
    const whSig = crypto
      .createHmac("sha256", TEST_WEBHOOK_SECRET)
      .update(rawWebhook)
      .digest("hex");

    try {
      const badWh = await fetch(`http://127.0.0.1:${port}/api/payments/webhook`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-razorpay-signature": "wrong",
        },
        body: rawWebhook,
      });
      assert.equal(badWh.status, 401);

      const okWh1 = await fetch(`http://127.0.0.1:${port}/api/payments/webhook`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "x-razorpay-signature": whSig,
        },
        body: rawWebhook,
      });
      assert.equal(okWh1.status, 200);
      assert.equal(sentMailCalls.length, 3, "Webhook after verify sent 0 extra emails");

      const okWh2 = await fetch(`http://127.0.0.1:${port}/api/payments/webhook`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-razorpay-signature": whSig,
        },
        body: rawWebhook,
      });
      assert.equal(okWh2.status, 200);
      assert.equal((await okWh2.json()).duplicate, true);
      assert.equal(sentMailCalls.length, 3);
    } finally {
      server.close();
    }
  });

  it("17. Admin RBAC & safe image upload validation", async () => {
    const db = makeInMemoryModels();
    db.users.push({ uid: "stu_1", email: "s@ace.edu", role: "student" });
    db.users.push({ uid: "adm_1", email: "a@ace.edu", role: "admin" });

    const requireAdminMw = createRequireAdmin(db.UserModel);
    const sponsorCtrl = createSponsorController({
      SponsorModel: db.SponsorModel,
      UserModel: db.UserModel,
      isCloudinaryConfigured: () => true,
      uploadSponsorLogoBuffer: async (_buf, pubId) => ({
        imageUrl: `https://res.cloudinary.com/demo/image/upload/${pubId}.png`,
        imagePublicId: pubId,
      }),
    });

    const studentRes = makeRes();
    let adminNext = false;
    await requireAdminMw({ user: { uid: "stu_1" } }, studentRes, () => {
      adminNext = true;
    });
    assert.equal(adminNext, false);
    assert.equal(studentRes.statusCode, 403);

    const adminRes = makeRes();
    const reqAdmin = { user: { uid: "adm_1" } };
    await requireAdminMw(reqAdmin, adminRes, () => {
      adminNext = true;
    });
    assert.equal(adminNext, true);
    assert.equal(reqAdmin.user.role, "admin");

    // Reject spoofed MIME executable/HTML buffer
    const spoofedRes = makeRes();
    await sponsorCtrl.createSponsor(
      {
        user: { uid: "adm_1", role: "admin" },
        body: { companyName: "Acme", partnerType: "TITLE" },
        file: {
          mimetype: "image/png",
          buffer: Buffer.from("<script>alert(1)</script>"),
        },
      },
      spoofedRes
    );
    assert.equal(spoofedRes.statusCode, 400);

    // Accept valid PNG magic bytes
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const validRes = makeRes();
    await sponsorCtrl.createSponsor(
      {
        user: { uid: "adm_1", role: "admin" },
        body: { companyName: "TechCorp", partnerType: "GOLD PARTNER" },
        file: { mimetype: "image/png", buffer: validPng },
      },
      validRes
    );
    assert.equal(validRes.statusCode, 201);
  });

  it("18. Error handling, malformed JSON, 404, rate limiting, health check, env validation, receipt privacy", async () => {
    const envCheck = validateBackendEnv({
      MONGO_URI: "",
      NODE_ENV: "production",
      PORT: "notaport",
    });
    assert.equal(envCheck.ok, false);
    assert.deepEqual(envCheck.missingRequired, ["MONGO_URI"]);
    assert.equal(envCheck.port, 5000);
    assert.ok(envCheck.warnings.length >= 2);

    const tightLimiter = createRateLimiter({
      windowMs: 60000,
      max: 2,
      message: "Limit reached",
    });

    const app = createApp({
      authLimiter: tightLimiter,
      checkDbState: true, // disconnected in unit test -> 503
    });
    const server = app.listen(0);
    const port = server.address().port;

    try {
      // Disconnected DB reports 503 degraded cleanly
      const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
      assert.equal(healthRes.status, 503);
      assert.equal((await healthRes.json()).database, "disconnected");

      // Unknown route returns 404 JSON
      const notFoundRes = await fetch(`http://127.0.0.1:${port}/api/nonexistent`);
      assert.equal(notFoundRes.status, 404);
      assert.equal((await notFoundRes.json()).success, false);

      // Malformed JSON returns 400 JSON without stack leak
      const badJsonRes = await fetch(`http://127.0.0.1:${port}/api/auth/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{bad_json",
      });
      assert.equal(badJsonRes.status, 400);
      const badJsonBody = await badJsonRes.json();
      assert.equal(badJsonBody.success, false);

      // Rate limiter triggers 429 on 3rd request
      const r1 = await fetch(`http://127.0.0.1:${port}/api/auth/me`);
      const r2 = await fetch(`http://127.0.0.1:${port}/api/auth/me`);
      const r3 = await fetch(`http://127.0.0.1:${port}/api/auth/me`);
      assert.equal(r1.status, 401);
      assert.equal(r2.status, 401);
      assert.equal(r3.status, 429);
    } finally {
      server.close();
    }

    // Individual receipt & dedup checks
    const dedup = resolveReceiptRecipients({
      leader: { email: "Leader@ACE.edu" },
      members: [
        { email: "leader@ace.edu" },
        { email: "invalid-email" },
        { email: "Member@ACE.edu" },
      ],
    });
    assert.deepEqual(dedup, [
      { email: "leader@ace.edu", role: "leader" },
      { email: "member@ace.edu", role: "member" },
    ]);

    const receipt = buildRegistrationReceiptEmail({
      registrationNumber: "TECH27-REG-0099",
      eventName: "Code Combat",
      registrationType: "individual",
      teamName: "SoloAce",
      teamSize: 1,
      registrationFee: 150,
      razorpayPaymentId: "pay_99",
      paymentDate: new Date("2027-03-10T10:00:00Z"),
      leader: { name: "Amit", email: "amit@ace.edu", phone: "9876543210" },
      members: [],
    });
    assert.ok(receipt.html.includes("Individual (1 Participant)"));
    assert.ok(!receipt.html.includes("9876543210"));
    assert.ok(!receipt.html.includes("amit@ace.edu"));
  });

  it("19. Express CORS allowlist, credentials, methods, headers, and OPTIONS preflight for Vercel & localhost:5173", async () => {
    const prodOrigins = buildAllowedOrigins({ NODE_ENV: "production" });
    assert.equal(prodOrigins.has("https://techithon-27-pearl.vercel.app"), true);
    assert.equal(prodOrigins.has("http://localhost:5173"), true);
    assert.equal(prodOrigins.has("http://localhost:3000"), true);

    const normalizedOrigins = buildAllowedOrigins({
      NODE_ENV: "production",
      CLIENT_ORIGIN:
        "https://techithon-27-pearl.vercel.app/, *, https://preview.example.com/",
    });
    assert.equal(normalizedOrigins.has("https://techithon-27-pearl.vercel.app"), true);
    assert.equal(normalizedOrigins.has("https://preview.example.com"), true);
    assert.equal(normalizedOrigins.has("*"), false);

    const strictAuthLimiter = createRateLimiter({
      windowMs: 60000,
      max: 1,
      message: "Limit reached",
    });

    const app = createApp({
      allowedOrigins: prodOrigins,
      authLimiter: strictAuthLimiter,
      checkDbState: false,
    });
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const allowedTestOrigins = [
        "https://techithon-27-pearl.vercel.app",
        "http://localhost:5173",
      ];

      const preflightTargets = [
        { path: "/api/events", method: "GET" },
        { path: "/api/sponsors", method: "GET" },
        { path: "/api/auth/sync", method: "POST" },
        { path: "/api/registrations/65f000000000000000000010", method: "POST" },
        { path: "/api/payments/create-order", method: "POST" },
        { path: "/api/payments/verify", method: "POST" },
      ];

      for (const origin of allowedTestOrigins) {
        for (const target of preflightTargets) {
          const preflightRes = await fetch(`http://127.0.0.1:${port}${target.path}`, {
            method: "OPTIONS",
            headers: {
              Origin: origin,
              "Access-Control-Request-Method": target.method,
              "Access-Control-Request-Headers": "Content-Type, Authorization",
            },
          });

          assert.equal(
            preflightRes.status,
            204,
            `Preflight failed for ${origin} -> ${target.path}`
          );
          assert.equal(
            preflightRes.headers.get("access-control-allow-origin"),
            origin
          );
          assert.equal(
            preflightRes.headers.get("access-control-allow-credentials"),
            "true"
          );
          const allowMethods =
            preflightRes.headers.get("access-control-allow-methods") || "";
          assert.ok(allowMethods.includes("GET"));
          assert.ok(allowMethods.includes("POST"));
          assert.ok(allowMethods.includes("OPTIONS"));

          const allowHeaders =
            preflightRes.headers.get("access-control-allow-headers") || "";
          assert.ok(allowHeaders.includes("Content-Type"));
          assert.ok(allowHeaders.includes("Authorization"));
          assert.equal(preflightRes.headers.get("access-control-max-age"), "86400");
          assert.ok(
            (preflightRes.headers.get("vary") || "")
              .toLowerCase()
              .includes("origin")
          );
        }

        // Actual GET request returns CORS + credentials headers
        const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`, {
          headers: { Origin: origin },
        });
        assert.equal(healthRes.status, 200);
        assert.equal(healthRes.headers.get("access-control-allow-origin"), origin);
        assert.equal(
          healthRes.headers.get("access-control-allow-credentials"),
          "true"
        );
      }

      // Authenticated endpoint still sends CORS headers on error responses and preflight did not trip rate limiter
      const unauthSyncRes = await fetch(`http://127.0.0.1:${port}/api/auth/sync`, {
        method: "POST",
        headers: {
          Origin: "https://techithon-27-pearl.vercel.app",
          "Content-Type": "application/json",
        },
        body: "{}",
      });
      assert.equal(unauthSyncRes.status, 401);
      assert.equal(
        unauthSyncRes.headers.get("access-control-allow-origin"),
        "https://techithon-27-pearl.vercel.app"
      );
      assert.equal(
        unauthSyncRes.headers.get("access-control-allow-credentials"),
        "true"
      );

      // Disallowed origin must never receive Access-Control-Allow-Origin or wildcard
      const blockedPreflight = await fetch(`http://127.0.0.1:${port}/api/events`, {
        method: "OPTIONS",
        headers: {
          Origin: "https://evil.example.com",
          "Access-Control-Request-Method": "GET",
        },
      });
      assert.equal(blockedPreflight.status, 204);
      assert.equal(blockedPreflight.headers.get("access-control-allow-origin"), null);
      assert.equal(
        blockedPreflight.headers.get("access-control-allow-credentials"),
        null
      );

      const blockedGet = await fetch(`http://127.0.0.1:${port}/api/health`, {
        headers: { Origin: "https://evil.example.com" },
      });
      assert.equal(blockedGet.status, 200);
      assert.equal(blockedGet.headers.get("access-control-allow-origin"), null);
      assert.equal(blockedGet.headers.get("access-control-allow-credentials"), null);
    } finally {
      server.close();
    }
  });

  it("20. Already Registered lookup (GET /api/registrations/my): auth check, leader/member scoping, and no PII leak", async () => {
    const db = makeInMemoryModels();
    await db.RegistrationModel.create({
      registrationNumber: "TECH27-REG-0101",
      eventId: "65f000000000000000000001",
      eventName: "Code Combat",
      eventCategory: "Coding",
      registrationType: "individual",
      teamName: "SoloOne",
      leader: {
        userId: "uid_alice",
        name: "Alice",
        email: "alice@ace.edu",
        phone: "9876543210",
        collegeName: "ACE",
        branch: "CS",
        year: "TE",
      },
      members: [],
      teamSize: 1,
      registrationFee: 0,
      paymentStatus: "not_applicable",
      registrationStatus: "submitted",
    });
    await db.RegistrationModel.create({
      registrationNumber: "TECH27-REG-0102",
      eventId: "65f000000000000000000002",
      eventName: "Hackithon 24H",
      eventCategory: "AI & Software",
      registrationType: "team",
      teamName: "CyberCrew",
      leader: {
        userId: "uid_bob",
        name: "Bob",
        email: "bob@ace.edu",
        phone: "9111111111",
        collegeName: "ACE",
        branch: "IT",
        year: "BE",
      },
      members: [
        {
          name: "Alice",
          email: "alice@ace.edu",
          phone: "9876543210",
          collegeName: "ACE",
          branch: "CS",
          year: "TE",
        },
      ],
      teamSize: 2,
      registrationFee: 400,
      paymentStatus: "paid",
      registrationStatus: "submitted",
    });
    await db.RegistrationModel.create({
      registrationNumber: "TECH27-REG-0103",
      eventId: "65f000000000000000000003",
      eventName: "Unpaid Team Event",
      eventCategory: "Hardware",
      registrationType: "team",
      teamName: "PendingSquad",
      leader: {
        userId: "uid_charlie",
        name: "Charlie",
        email: "charlie@ace.edu",
        phone: "9222222222",
        collegeName: "ACE",
        branch: "EXTC",
        year: "SE",
      },
      members: [
        {
          name: "Alice",
          email: "alice@ace.edu",
          phone: "9876543210",
          collegeName: "ACE",
          branch: "CS",
          year: "TE",
        },
      ],
      teamSize: 2,
      registrationFee: 300,
      paymentStatus: "pending",
      registrationStatus: "submitted",
    });

    const regCtrl = createRegistrationController({
      EventModel: db.EventModel,
      RegistrationModel: db.RegistrationModel,
      generateNumber: db.generateNumber,
      isValidObjectId: () => true,
    });

    const resAlice = makeRes();
    await regCtrl.getMyRegistrations(
      { user: { uid: "uid_alice", email: "Alice@ACE.edu" } },
      resAlice
    );
    assert.equal(resAlice.statusCode, 200);
    assert.equal(resAlice.body.success, true);
    assert.equal(resAlice.body.count, 2);

    const byEvent = Object.fromEntries(
      resAlice.body.registrations.map((r) => [r.eventId, r])
    );
    assert.equal(byEvent["65f000000000000000000001"].participantRole, "leader");
    assert.equal(byEvent["65f000000000000000000002"].participantRole, "member");
    assert.equal(byEvent["65f000000000000000000003"], undefined);

    // Ensure no leader/member PII is exposed in summary response
    const serialized = JSON.stringify(resAlice.body.registrations);
    assert.ok(!serialized.includes("9111111111"));
    assert.ok(!serialized.includes("bob@ace.edu"));

    // Route enforces Firebase auth (401 without token)
    const app = createApp({ checkDbState: false });
    const server = app.listen(0);
    const port = server.address().port;
    try {
      const unauthRes = await fetch(`http://127.0.0.1:${port}/api/registrations/my`);
      assert.equal(unauthRes.status, 401);
    } finally {
      server.close();
    }
  });

  it("21. Razorpay Test Mode credential sanitization, SDK cache refresh, Access Denied error normalization, and create-order error handling", async () => {
    // Sanitization strips accidental wrapping quotes/newlines/spaces from Render env vars
    const dirtyEnv = {
      RAZORPAY_KEY_ID: ' "rzp_test_1234567890abcd"\n',
      RAZORPAY_KEY_SECRET: "'secret_alpha_1234567890'\r\n",
      RAZORPAY_WEBHOOK_SECRET: ' "whsec_test_123456" ',
    };
    const cleaned = readRazorpayConfig(dirtyEnv);
    assert.equal(cleaned.keyId, "rzp_test_1234567890abcd");
    assert.equal(cleaned.keySecret, "secret_alpha_1234567890");
    assert.equal(cleaned.webhookSecret, "whsec_test_123456");
    assert.equal(cleaned.rawKeyIdHadNoise, true);
    assert.equal(cleaned.rawKeySecretHadNoise, true);

    const dirtyDiag = getRazorpayDiagnostics(dirtyEnv);
    assert.equal(dirtyDiag.mode, "test");
    assert.equal(dirtyDiag.hasBlockingConfigError, false);
    assert.ok(!JSON.stringify(dirtyDiag).includes("secret_alpha_1234567890"));

    // Detect swapped or invalid-prefix credentials without exposing secret
    const swappedDiag = getRazorpayDiagnostics({
      RAZORPAY_KEY_ID: "not_a_key_id",
      RAZORPAY_KEY_SECRET: "rzp_test_swapped123456",
    });
    assert.equal(swappedDiag.mode, "invalid");
    assert.equal(swappedDiag.hasBlockingConfigError, true);
    assert.ok(swappedDiag.issues.some((i) => i.includes("rzp_test_")));
    assert.ok(swappedDiag.issues.some((i) => i.includes("swapped")));

    const envWarnCheck = validateBackendEnv({
      MONGO_URI: "mongodb://localhost/test",
      RAZORPAY_KEY_ID: "merchant_id_123",
      RAZORPAY_KEY_SECRET: "rzp_test_wrong_place",
    });
    assert.ok(
      envWarnCheck.warnings.some((w) => w.includes("Razorpay configuration"))
    );

    // SDK client cache refreshes even if secret changes with identical length
    const prevKeyId = process.env.RAZORPAY_KEY_ID;
    const prevKeySecret = process.env.RAZORPAY_KEY_SECRET;
    try {
      process.env.RAZORPAY_KEY_ID = "rzp_test_cachecheck001";
      process.env.RAZORPAY_KEY_SECRET = "secret_aaaa_1111_2222";
      const clientA = getRazorpayClient();
      assert.ok(clientA);
      assert.equal(clientA.key_id, "rzp_test_cachecheck001");
      assert.equal(clientA.key_secret, "secret_aaaa_1111_2222");

      process.env.RAZORPAY_KEY_SECRET = "secret_bbbb_3333_4444";
      assert.equal(
        "secret_aaaa_1111_2222".length,
        "secret_bbbb_3333_4444".length
      );
      const clientB = getRazorpayClient();
      assert.notEqual(clientB, clientA);
      assert.equal(clientB.key_secret, "secret_bbbb_3333_4444");

      // Interceptor converts non-JSON 403 Access Denied HTML/text without dropping body
      const rejected = await clientB.api.rq.interceptors.response.handlers[0]
        .rejected({
          response: {
            status: 403,
            data: "<HTML><HEAD><TITLE>Access Denied</TITLE></HEAD><BODY>Access Denied</BODY></HTML>",
          },
        })
        .catch((err) => err);
      const normalizedWaf = normalizeRazorpayApiError(rejected);
      assert.equal(normalizedWaf.statusCode, 403);
      assert.equal(normalizedWaf.code, "ACCESS_DENIED");
      assert.equal(normalizedWaf.isAccessDenied, true);
      assert.ok(normalizedWaf.description.includes("Access Denied"));
    } finally {
      if (prevKeyId === undefined) delete process.env.RAZORPAY_KEY_ID;
      else process.env.RAZORPAY_KEY_ID = prevKeyId;
      if (prevKeySecret === undefined) delete process.env.RAZORPAY_KEY_SECRET;
      else process.env.RAZORPAY_KEY_SECRET = prevKeySecret;
    }

    // Standard Razorpay JSON 403 & 400 Access Denied error normalization
    const api403 = normalizeRazorpayApiError({
      statusCode: 403,
      error: {
        code: "BAD_REQUEST_ERROR",
        description: "Access Denied",
        reason: "invalid_permissions",
      },
    });
    assert.equal(api403.statusCode, 403);
    assert.equal(api403.isAccessDenied, true);
    assert.equal(api403.isAuthOrAccessError, true);
    assert.ok(api403.probableCause.includes("RAZORPAY_KEY_ID"));

    const api400 = normalizeRazorpayApiError({
      statusCode: 400,
      error: {
        code: "BAD_REQUEST_ERROR",
        description: "Access Denied",
        source: "NA",
        step: "NA",
        reason: "NA",
      },
    });
    assert.equal(api400.statusCode, 400);
    assert.equal(api400.isAccessDenied, true);
    assert.equal(api400.isAuthOrAccessError, true);
    assert.ok(api400.probableCause.includes("IP Whitelisting"));

    // Startup verification reports structured 403 error clearly when Razorpay rejects orders API
    const verifyRes = await verifyRazorpayConnection({
      env: {
        RAZORPAY_KEY_ID: "rzp_test_verify00001",
        RAZORPAY_KEY_SECRET: "secret_verify_1234567890",
      },
      client: {
        orders: {
          async all() {
            throw {
              statusCode: 403,
              error: {
                code: "BAD_REQUEST_ERROR",
                description: "Access Denied",
              },
            };
          },
        },
      },
      checkLiveApi: true,
    });
    assert.equal(verifyRes.ok, false);
    assert.equal(verifyRes.apiError.isAccessDenied, true);

    // Controller createOrder maps Razorpay 403 Access Denied cleanly to 502 RAZORPAY_ACCESS_DENIED without creating orphan Payment docs
    const db = makeInMemoryModels([
      {
        _id: "65f000000000000000000088",
        title: "Paid Test Event",
        category: "Software",
        registrationType: "individual",
        minTeamSize: 1,
        maxTeamSize: 1,
        registrationFee: 250,
        isActive: true,
        registrationDeadline: new Date(Date.now() + 86400000),
      },
    ]);
    await db.RegistrationModel.create({
      registrationNumber: "TECH27-REG-0888",
      eventId: "65f000000000000000000088",
      eventName: "Paid Test Event",
      eventCategory: "Software",
      registrationType: "individual",
      teamName: "",
      leader: {
        userId: "uid_pay_test",
        name: "Riya",
        email: "riya@ace.edu",
        phone: "9876543210",
        collegeName: "ACE",
        branch: "CS",
        year: "TE",
      },
      members: [],
      teamSize: 1,
      registrationFee: 250,
      paymentStatus: "pending",
      registrationStatus: "submitted",
    });

    const deniedCtrl = createPaymentController({
      EventModel: db.EventModel,
      PaymentModel: db.PaymentModel,
      RegistrationModel: db.RegistrationModel,
      getClient: () => ({
        orders: {
          async create() {
            throw {
              statusCode: 403,
              error: {
                code: "BAD_REQUEST_ERROR",
                description: "Access Denied",
              },
            };
          },
        },
      }),
      getDiagnostics: () => ({
        mode: "test",
        keyIdMasked: "rzp_test_****1234",
        issues: [],
      }),
      getKeyId: () => "rzp_test_12345678901234",
      isConfigured: () => true,
      isValidObjectId: () => true,
    });

    const deniedRes = makeRes();
    await deniedCtrl.createOrder(
      {
        user: { uid: "uid_pay_test" },
        body: { registrationId: db.registrations[0]._id },
      },
      deniedRes
    );
    assert.equal(deniedRes.statusCode, 502);
    assert.equal(deniedRes.body.success, false);
    assert.equal(deniedRes.body.code, "RAZORPAY_ACCESS_DENIED");
    assert.equal(db.payments.length, 0);
  });

  it("22. Email/Password auth sync, verification enforcement, admin role preservation, duplicate email conflict, and logout endpoint", async () => {
    const db = makeInMemoryModels();
    const authCtrl = createAuthController({ UserModel: db.UserModel });
    const verifyMw = createVerifyFirebaseToken(() => ({
      async verifyIdToken(token) {
        if (token === "unverified_pw_token") {
          return {
            uid: "uid_pw_1",
            email: "newuser@ace.edu",
            email_verified: false,
            name: "Priya Sharma",
            firebase: { sign_in_provider: "password" },
          };
        }
        return {
          uid: "uid_pw_1",
          email: "newuser@ace.edu",
          email_verified: true,
          name: "Priya Sharma",
          firebase: { sign_in_provider: "password" },
        };
      },
    }));
    const verifiedEmailMw = createRequireVerifiedEmail();

    // 1) Unverified Email/Password user can sync to MongoDB with emailVerified: false
    const reqUnverified = {
      headers: { authorization: "Bearer unverified_pw_token" },
      body: { fullName: "Priya Sharma", role: "admin" },
    };
    let mwNext = false;
    await verifyMw(reqUnverified, makeRes(), () => {
      mwNext = true;
    });
    assert.equal(mwNext, true);
    assert.equal(reqUnverified.user.emailVerified, false);

    const syncUnverifiedRes = makeRes();
    await authCtrl.syncUser(reqUnverified, syncUnverifiedRes);
    assert.equal(syncUnverifiedRes.statusCode, 200);
    assert.equal(syncUnverifiedRes.body.user.firebaseUid, "uid_pw_1");
    assert.equal(syncUnverifiedRes.body.user.fullName, "Priya Sharma");
    assert.equal(syncUnverifiedRes.body.user.authProvider, "password");
    assert.equal(syncUnverifiedRes.body.user.emailVerified, false);
    assert.equal(syncUnverifiedRes.body.user.role, "student");

    // 2) Unverified user is blocked from protected student registration/payment routes (403 EMAIL_NOT_VERIFIED)
    const blockedRes = makeRes();
    let verifiedPassed = false;
    verifiedEmailMw(reqUnverified, blockedRes, () => {
      verifiedPassed = true;
    });
    assert.equal(verifiedPassed, false);
    assert.equal(blockedRes.statusCode, 403);
    assert.equal(blockedRes.body.code, "EMAIL_NOT_VERIFIED");

    // 3) Verified Email/Password token passes requireVerifiedEmail and updates MongoDB emailVerified -> true
    const reqVerified = {
      headers: { authorization: "Bearer verified_pw_token" },
      body: {},
    };
    await verifyMw(reqVerified, makeRes(), () => {});
    assert.equal(reqVerified.user.emailVerified, true);

    let allowedNext = false;
    verifiedEmailMw(reqVerified, makeRes(), () => {
      allowedNext = true;
    });
    assert.equal(allowedNext, true);

    const syncVerifiedRes = makeRes();
    await authCtrl.syncUser(reqVerified, syncVerifiedRes);
    assert.equal(syncVerifiedRes.statusCode, 200);
    assert.equal(syncVerifiedRes.body.user.emailVerified, true);
    assert.equal(db.users.length, 1);

    // 4) Existing admin role is NEVER overwritten to student on re-login/sync
    db.users[0].role = "admin";
    const adminSyncRes = makeRes();
    await authCtrl.syncUser(reqVerified, adminSyncRes);
    assert.equal(adminSyncRes.statusCode, 200);
    assert.equal(adminSyncRes.body.user.role, "admin");

    // 5) Duplicate email conflict from another UID returns 409 safely
    const conflictCtrl = createAuthController({
      UserModel: {
        async findOneAndUpdate() {
          const err = new Error("E11000 duplicate key error index: email_1");
          err.code = 11000;
          err.keyPattern = { email: 1 };
          throw err;
        },
      },
    });
    const conflictRes = makeRes();
    await conflictCtrl.syncUser(
      {
        user: {
          uid: "uid_other",
          email: "newuser@ace.edu",
          emailVerified: true,
          name: "Other",
          firebase: { sign_in_provider: "password" },
        },
        body: {},
      },
      conflictRes
    );
    assert.equal(conflictRes.statusCode, 409);
    assert.equal(conflictRes.body.code, "EMAIL_CONFLICT");

    // 6) POST /api/auth/logout returns 200 cleanly
    const app = createApp({ checkDbState: false });
    const server = app.listen(0);
    const port = server.address().port;
    try {
      const logoutRes = await fetch(`http://127.0.0.1:${port}/api/auth/logout`, {
        method: "POST",
      });
      assert.equal(logoutRes.status, 200);
      const logoutBody = await logoutRes.json();
      assert.equal(logoutBody.success, true);
    } finally {
      server.close();
    }
  });

  it("23. Brevo transactional email API: config validation, retries, failure safety, duplicate prevention, and test registration delivery", async () => {
    // 1) Sanitization & diagnostics detect accidental xsmtpsib- SMTP key vs xkeysib- API key
    const smtpKeyDiag = getMailerDiagnostics({
      BREVO_API_KEY: "xsmtpsib-wrong-key",
      EMAIL_FROM: "TECHITHON'27 <noreply@techithon.dev>",
    });
    assert.equal(smtpKeyDiag.configured, false);
    assert.ok(smtpKeyDiag.issues.some((i) => i.includes("xsmtpsib-")));

    const validMailConfig = readMailConfig({
      BREVO_API_KEY: ' "xkeysib-valid-api-key-1234567890" \n',
      EMAIL_FROM: "TECHITHON'27 <events@techithon.dev>",
    });
    assert.equal(validMailConfig.configured, true);
    assert.equal(validMailConfig.apiKey, "xkeysib-valid-api-key-1234567890");
    assert.equal(validMailConfig.senderEmail, "events@techithon.dev");
    assert.equal(validMailConfig.senderName, "TECHITHON'27");
    assert.ok(!validMailConfig.apiKeyMasked.includes("1234567890"));

    // 2) Startup verification uses Brevo HTTPS account endpoint (no SMTP port 587)
    const verifiedOk = await verifyMailerConnection({
      env: {
        BREVO_API_KEY: "xkeysib-test-key-00001111",
        EMAIL_FROM_EMAIL: "noreply@techithon.dev",
        EMAIL_FROM_NAME: "TECHITHON'27",
      },
      fetchFn: async (url, init) => {
        assert.equal(url, "https://api.brevo.com/v3/account");
        assert.equal(init.method, "GET");
        assert.equal(init.headers["api-key"], "xkeysib-test-key-00001111");
        return new Response(JSON.stringify({ email: "noreply@techithon.dev" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      },
    });
    assert.equal(verifiedOk, true);

    const verifiedAuthFail = await verifyMailerConnection({
      env: {
        BREVO_API_KEY: "xkeysib-bad-key-00001111",
        EMAIL_FROM_EMAIL: "noreply@techithon.dev",
      },
      fetchFn: async () =>
        new Response(
          JSON.stringify({ code: "unauthorized", message: "Key not found" }),
          { status: 401, headers: { "Content-Type": "application/json" } }
        ),
    });
    assert.equal(verifiedAuthFail, false);

    // 3) Transient failure retry (503 -> 201) succeeds while permanent 400 fails immediately without retries
    let retryCalls = 0;
    const brevoPayloads = [];
    const testEnv = {
      BREVO_API_KEY: "xkeysib-live-test-key-9999",
      EMAIL_FROM_EMAIL: "confirm@techithon.dev",
      EMAIL_FROM_NAME: "TECHITHON'27",
    };

    const retryResult = await sendRegistrationEmail(
      {
        _id: "65f000000000000000000901",
        registrationNumber: "TECH27-REG-0901",
        eventName: "Code Combat",
        registrationType: "individual",
        teamName: "AlgoRacer",
        teamSize: 1,
        registrationFee: 0,
        leader: { name: "Neha", email: "neha@ace.edu" },
        members: [],
      },
      {
        env: testEnv,
        retryDelaysMs: [1, 1],
        fetchFn: async (url, init) => {
          assert.equal(url, "https://api.brevo.com/v3/smtp/email");
          retryCalls += 1;
          if (retryCalls === 1) {
            return new Response(
              JSON.stringify({ code: "service_unavailable", message: "Try again" }),
              { status: 503, headers: { "Content-Type": "application/json" } }
            );
          }
          brevoPayloads.push(JSON.parse(init.body));
          return new Response(JSON.stringify({ messageId: "<msg-brevo-1>" }), {
            status: 201,
            headers: { "Content-Type": "application/json" },
          });
        },
      }
    );
    assert.equal(retryResult.success, true);
    assert.equal(retryResult.overallStatus, "sent");
    assert.equal(retryCalls, 2);
    assert.equal(brevoPayloads.length, 1);
    assert.equal(brevoPayloads[0].sender.email, "confirm@techithon.dev");
    assert.equal(brevoPayloads[0].to[0].email, "neha@ace.edu");
    assert.ok(brevoPayloads[0].subject.includes("Code Combat"));
    assert.ok(brevoPayloads[0].htmlContent.includes("TECH27-REG-0901"));
    assert.ok(brevoPayloads[0].textContent.includes("TECH27-REG-0901"));

    let nonRetryCalls = 0;
    const permFailResult = await sendRegistrationEmail(
      {
        _id: "65f000000000000000000902",
        registrationNumber: "TECH27-REG-0902",
        eventName: "Code Combat",
        registrationType: "individual",
        teamSize: 1,
        registrationFee: 0,
        leader: { name: "Bad", email: "bad@ace.edu" },
        members: [],
      },
      {
        env: testEnv,
        retryDelaysMs: [1, 1],
        fetchFn: async () => {
          nonRetryCalls += 1;
          return new Response(
            JSON.stringify({ code: "invalid_parameter", message: "Unverified sender" }),
            { status: 400, headers: { "Content-Type": "application/json" } }
          );
        },
      }
    );
    assert.equal(permFailResult.success, false);
    assert.equal(permFailResult.overallStatus, "failed");
    assert.equal(nonRetryCalls, 1, "Permanent 400 errors must not be retried");
    assert.ok(permFailResult.results[0].error.includes("Unverified sender"));

    // 4) Duplicate prevention: already-sent registration & partial retry never re-send delivered emails
    let dupCallCount = 0;
    const dupRes = await sendRegistrationEmail(
      {
        _id: "65f000000000000000000903",
        registrationNumber: "TECH27-REG-0903",
        eventName: "Code Combat",
        registrationType: "individual",
        teamSize: 1,
        registrationFee: 0,
        emailStatus: "sent",
        emailSentAt: new Date("2027-03-01T10:00:00Z"),
        leader: { name: "Neha", email: "neha@ace.edu" },
        members: [],
      },
      {
        env: testEnv,
        fetchFn: async () => {
          dupCallCount += 1;
          return new Response(JSON.stringify({ messageId: "<dup>" }), { status: 201 });
        },
      }
    );
    assert.equal(dupRes.success, true);
    assert.equal(dupRes.skippedDuplicate, true);
    assert.equal(dupCallCount, 0);

    const partialSentEmails = [];
    const partialRetryRes = await sendRegistrationEmail(
      {
        _id: "65f000000000000000000904",
        registrationNumber: "TECH27-REG-0904",
        eventName: "Hackithon 24H",
        registrationType: "team",
        teamName: "RetrySquad",
        teamSize: 2,
        registrationFee: 0,
        emailStatus: "partial",
        emailDeliveryResults: [
          { email: "lead@ace.edu", role: "leader", status: "sent", sentAt: new Date() },
          { email: "member@ace.edu", role: "member", status: "failed", error: "Timeout" },
        ],
        leader: { name: "Lead", email: "lead@ace.edu" },
        members: [{ name: "Member", email: "member@ace.edu" }],
      },
      {
        env: testEnv,
        retryDelaysMs: [1],
        fetchFn: async (_url, init) => {
          const parsed = JSON.parse(init.body);
          partialSentEmails.push(parsed.to[0].email);
          return new Response(JSON.stringify({ messageId: "<retry-ok>" }), {
            status: 201,
            headers: { "Content-Type": "application/json" },
          });
        },
      }
    );
    assert.equal(partialRetryRes.success, true);
    assert.equal(partialRetryRes.overallStatus, "sent");
    assert.deepEqual(partialSentEmails, ["member@ace.edu"]);

    // 5) Test registration flow via controller: Brevo success delivers & failure does NOT roll back registration
    const db = makeInMemoryModels([
      {
        _id: "65f000000000000000000999",
        title: "Robo Race",
        category: "Robotics",
        registrationType: "individual",
        minTeamSize: 1,
        maxTeamSize: 1,
        registrationFee: 0,
        isActive: true,
        registrationDeadline: new Date("2027-03-14T23:59:59+05:30"),
      },
    ]);

    let failEmailNext = false;
    const regCtrl = createRegistrationController({
      EventModel: db.EventModel,
      RegistrationModel: db.RegistrationModel,
      generateNumber: db.generateNumber,
      sendEmail: (reg) =>
        sendRegistrationEmail(reg, {
          env: testEnv,
          retryDelaysMs: [1],
          fetchFn: async () => {
            if (failEmailNext) {
              return new Response(
                JSON.stringify({ code: "unauthorized", message: "Invalid key" }),
                { status: 401, headers: { "Content-Type": "application/json" } }
              );
            }
            return new Response(JSON.stringify({ messageId: "<reg-test-1>" }), {
              status: 201,
              headers: { "Content-Type": "application/json" },
            });
          },
        }),
      isValidObjectId: () => true,
    });

    const okRegRes = makeRes();
    await regCtrl.createRegistration(
      {
        user: { uid: "uid_brevo_ok", email: "winner@ace.edu", emailVerified: true },
        params: { eventId: "65f000000000000000000999" },
        body: {
          teamName: "SpeedBot",
          leader: {
            name: "Aarav",
            phone: "9876543210",
            collegeName: "ACE",
            branch: "MECH",
            year: "TE",
          },
          members: [],
        },
      },
      okRegRes
    );
    assert.equal(okRegRes.statusCode, 201);
    assert.equal(okRegRes.body.success, true);
    assert.equal(okRegRes.body.registration.emailStatus, "sent");

    failEmailNext = true;
    const resilientRegRes = makeRes();
    await regCtrl.createRegistration(
      {
        user: { uid: "uid_brevo_fail", email: "resilient@ace.edu", emailVerified: true },
        params: { eventId: "65f000000000000000000999" },
        body: {
          teamName: "BackupBot",
          leader: {
            name: "Diya",
            phone: "9876543211",
            collegeName: "ACE",
            branch: "CS",
            year: "SE",
          },
          members: [],
        },
      },
      resilientRegRes
    );
    assert.equal(resilientRegRes.statusCode, 201);
    assert.equal(resilientRegRes.body.success, true);
    assert.equal(resilientRegRes.body.registration.emailStatus, "failed");
    assert.equal(db.registrations.length, 2);
  });
});




