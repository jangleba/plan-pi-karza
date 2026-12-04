import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { U1, U2, asRole, freshDb } from "../test/pg";

let db: PGlite;
const q = <T = Record<string, unknown>>(sql: string, p: unknown[] = []) => db.query<T>(sql, p);
const as = <T,>(uid: string, fn: () => Promise<T>) => asRole(db, "authenticated", uid, fn);
const doc = (extra: Record<string, unknown> = {}) => JSON.stringify({ v: 1, events: [], prefs: {}, competences: {}, declared: { equipment: ["band"], environment: [], people: [] }, ...extra });
const put = (u: string, data: string) => as(u, () => q("insert into exercise_state (user_id, data) values ($1, $2::jsonb) on conflict (user_id) do update set data = excluded.data", [u, data]));

beforeAll(async () => {
  db = await freshDb();
  await db.exec(`insert into auth.users (id) values ('${U1}'), ('${U2}')`);
}, 60_000);

describe("exercise_state: stan silnika ćwiczeń w chmurze", () => {
  it("bez zgody na synchronizację zdrowia zapis jest odrzucony; po zgodzie działa, a odczyt widzi tylko właściciel", async () => {
    await expect(put(U1, doc())).rejects.toThrow();
    await as(U1, () => q("select record_consent('health_sync', 'grant', 'v1')"));
    await put(U1, doc());
    await as(U2, () => q("select record_consent('health_sync', 'grant', 'v1')"));
    await put(U2, doc({ prefs: { x: { mode: "avoid", since: "d" } } }));
    expect((await as(U1, () => q("select user_id from exercise_state"))).rows).toEqual([{ user_id: U1 }]);
    expect((await as(U1, () => q<{ data: { declared: { equipment: string[] } } }>("select data from exercise_state"))).rows[0]!.data.declared.equipment).toEqual(["band"]);
  });
  it("kształt dokumentu i rozmiar są pilnowane", async () => {
    await expect(put(U1, JSON.stringify({ nope: 1 }))).rejects.toThrow();
    await expect(put(U1, JSON.stringify([1, 2]))).rejects.toThrow();
  });
  it("cudzego dokumentu nie da się zapisać ani usunąć", async () => {
    await expect(as(U1, () => q("insert into exercise_state (user_id, data) values ($1, $2::jsonb)", [U2, doc()]))).rejects.toThrow();
    await as(U1, () => q("delete from exercise_state where user_id = $1", [U2]));
    expect((await q<{ n: number }>("select count(*)::int as n from exercise_state where user_id = $1", [U2])).rows[0]!.n).toBe(1);
  });
  it("eksport zawiera stan silnika, wycofanie zgody go usuwa, a usunięcie konta kasuje wiersz", async () => {
    const ex = (await as(U1, () => q<{ r: { exerciseState: { data: { v: number } } } }>("select export_my_data() as r"))).rows[0]!.r;
    expect(ex.exerciseState.data.v).toBe(1);
    await as(U1, () => q("select record_consent('health_sync', 'withdraw', 'v1')"));
    expect((await q<{ n: number }>("select count(*)::int as n from exercise_state where user_id = $1", [U1])).rows[0]!.n).toBe(0);
    await q("select erase_user_data($1)", [U2]);
    expect((await q<{ n: number }>("select count(*)::int as n from exercise_state where user_id = $1", [U2])).rows[0]!.n).toBe(0);
  });
});
