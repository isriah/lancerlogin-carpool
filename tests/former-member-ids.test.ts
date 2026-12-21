// CSV imports and plan restores find a member by an ID they had before an Admin changed it, on a Core whose module SDK has
// the typed member ID lookup (SDK 1.19.0, LancerLogin ledger N34 c). The other tests in this folder run against an older
// Core's SDK, where Carpool matches current IDs only, as before. All people and places here are synthetic.
import test from "node:test";
import assert from "node:assert/strict";
import type { StatementSync } from "node:sqlite";
import type { D1Database, D1Result, D1Statement } from "@lancerlogin/module-sdk/api";
import "./helpers/sdk-typed-lookup.mjs";
import { carpoolSchemaDatabase } from "./helpers/schema.mjs";

const { carpoolRoute, createCarpoolPlan } = await import("../src/api/carpool-api.ts");
const { coreTypedLookup } = await import("../src/api/carpool-member-lookup.ts");

class Statement implements D1Statement {
  readonly owner: Database; readonly sql: string; values: unknown[] = [];
  constructor(owner: Database, sql: string) { this.owner = owner; this.sql = sql; }
  bind(...values: unknown[]) { const next = new Statement(this.owner, this.sql); next.values = values; return next; }
  native(): StatementSync { return this.owner.sqlite.prepare(this.sql); }
  async first<T>() { return (this.native().get(...this.values as []) as T | undefined) ?? null; }
  async all<T>() { return { results: this.native().all(...this.values as []) as T[], meta: { changes: 0 } } as D1Result<T>; }
  async run() { const result = this.native().run(...this.values as []); return { success: true, meta: { changes: Number(result.changes) } } as D1Result; }
  batchResult(): D1Result { if (/^\s*(?:SELECT|WITH)\b/i.test(this.sql)) return { success: true, results: this.native().all(...this.values as []), meta: { changes: 0 } } as D1Result; const result = this.native().run(...this.values as []); return { success: true, meta: { changes: Number(result.changes) } } as D1Result; }
}

class Database implements D1Database {
  readonly sqlite = carpoolSchemaDatabase();
  constructor() {
    // Test Student A was 1001 before an Admin changed their ID to 2001; Test Student C, now inactive, was 1003.
    this.sqlite.exec(`INSERT INTO installations(id,created_at,auth_mode) VALUES('primary','2026-09-29','local');
      INSERT INTO organization_settings(installation_id,time_zone) VALUES('primary','America/New_York');
      INSERT INTO users(id,installation_id,local_username,role,created_at) VALUES('admin','primary','admin','admin','2026-09-29');
      INSERT INTO members(id,installation_id,external_id,first_name,last_name,email,active,created_at) VALUES
        ('member-a','primary','2001','Test Student','A','student.a@example.test',1,'2026-09-29'),
        ('member-b','primary','1002','Test Student','B',NULL,1,'2026-09-29'),
        ('member-c','primary','2003','Test Student','C',NULL,0,'2026-09-29');
      CREATE TABLE member_former_ids (installation_id TEXT NOT NULL DEFAULT 'primary', external_id TEXT NOT NULL COLLATE NOCASE, member_id TEXT NOT NULL, changed_at TEXT NOT NULL, changed_by TEXT, PRIMARY KEY (installation_id, external_id));
      INSERT INTO member_former_ids(installation_id,external_id,member_id,changed_at) VALUES ('primary','1001','member-a','2026-10-01'),('primary','1003','member-c','2026-10-01');`);
  }
  prepare(sql: string) { return new Statement(this, sql); }
  async batch(statements: D1Statement[]) { this.sqlite.exec("BEGIN IMMEDIATE"); try { const results = statements.map((statement) => (statement as Statement).batchResult()); this.sqlite.exec("COMMIT"); return results; } catch (error) { this.sqlite.exec("ROLLBACK"); throw error; } }
  close() { this.sqlite.close(); }
}

const request = (path: string, method = "GET") => new Request(`https://synthetic.test${path}`, { method });
const mapping = { name: "Name", memberId: "Member", outboundStatus: "Out", outboundAddress: "Address", outboundLatitude: "Lat", outboundLongitude: "Lon", returnStatus: "Back", returnAddress: "Return" };
const csv = (rows: string[]) => ["Name,Member,Out,Address,Lat,Lon,Back,Return", ...rows.map((row) => `${row},needs-ride,Synthetic return`)].join("\n");

test("a CSV import links a row typed with a member's former ID to that member, and never to an inactive one", async () => {
  assert.equal(typeof coreTypedLookup(), "function");
  const db = new Database();
  try {
    const planId = String((await createCarpoolPlan(db, "admin", { title: "Synthetic rides", destination: "Arena", radiusMiles: 12, preferredRadiusMiles: 4 })).plan.id);
    const imported = (await carpoolRoute(db, "admin", request(`/admin/carpool/plans/${planId}/import`, "POST"), { mapping, csv: csv(["Rider A,1001,needs-ride,1 Synthetic St,40,-74", "Rider B,1002,needs-ride,2 Synthetic St,40,-74.1", "Rider C,1003,needs-ride,3 Synthetic St,40,-74.2"]) })).body as any;
    const linked = Object.fromEntries(imported.detail.people.map((person: any) => [person.displayName, person.memberId]));
    assert.deepEqual(linked, { "Rider A": "member-a", "Rider B": "member-b", "Rider C": null });
    // The same file again finds the same rows: nothing is added.
    const again = (await carpoolRoute(db, "admin", request(`/admin/carpool/plans/${planId}/import`, "POST"), { mapping, planRevision: imported.detail.plan.revision, csv: csv(["Rider A,2001,needs-ride,1 Synthetic St,40,-74"]) })).body as any;
    assert.equal(again.detail.people.length, 3);
  } finally { db.close(); }
});

test("a plan backup written before a member's ID changed restores with the member linked", async () => {
  const db = new Database();
  try {
    const planId = String((await createCarpoolPlan(db, "admin", { title: "Synthetic rides", destination: "Arena", radiusMiles: 12, preferredRadiusMiles: 4 })).plan.id);
    await carpoolRoute(db, "admin", request(`/admin/carpool/plans/${planId}/import`, "POST"), { mapping, csv: csv(["Rider A,2001,needs-ride,1 Synthetic St,40,-74"]) });
    const backup = (await carpoolRoute(db, "admin", request(`/admin/carpool/plans/${planId}/export?kind=backup`))).body as any;
    // As the backup was written while Test Student A was still 1001.
    for (const person of backup.people) { person.memberExternalId = "1001"; if (person.importSourceMemberExternalId) person.importSourceMemberExternalId = "1001"; }
    const restored = (await carpoolRoute(db, "admin", request("/admin/carpool/restore", "POST"), backup)).body as any;
    assert.deepEqual(restored.people.map((person: any) => person.memberId), ["member-a"]);
  } finally { db.close(); }
});
