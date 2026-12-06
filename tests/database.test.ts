import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
test("corrective migration enforces role permissions, isolation and idempotent sync", async () => {
  const db = new PGlite();
  try {
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated;
 CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 GRANT USAGE ON SCHEMA auth TO authenticated,anon; GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated,anon;
 CREATE TABLE public.profiles(id uuid PRIMARY KEY,display_name text,role text DEFAULT 'student',institution_id uuid,preferred_stream_id uuid);
 ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
 CREATE POLICY own_profile ON public.profiles TO authenticated USING(id=auth.uid()) WITH CHECK(id=auth.uid());
 GRANT SELECT,UPDATE ON public.profiles TO authenticated;
 CREATE TABLE public.user_study_state(user_id uuid PRIMARY KEY REFERENCES auth.users(id),bookmarked_ids text[] NOT NULL DEFAULT '{}',mistake_ids text[] NOT NULL DEFAULT '{}',updated_at timestamptz DEFAULT now());
 ALTER TABLE public.user_study_state ENABLE ROW LEVEL SECURITY;
 CREATE POLICY own_state ON public.user_study_state TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());
 GRANT SELECT,INSERT,UPDATE ON public.user_study_state TO authenticated;
 INSERT INTO auth.users VALUES('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
 INSERT INTO public.profiles(id) SELECT id FROM auth.users;`);
    await db.exec(
      await readFile(
        new URL(
          "../supabase/migrations/202612050001_safe_study_sync.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    await db.exec(
      `SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);`,
    );
    await db.exec(
      `UPDATE public.profiles SET display_name='Student' WHERE id=auth.uid();`,
    );
    await assert.rejects(
      db.exec(`UPDATE public.profiles SET role='admin' WHERE id=auth.uid()`),
      /permission denied/,
    );
    const add = {
      field: "bookmarked_ids",
      id: "q1",
      present: true,
      version: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    };
    const remove = {
      ...add,
      present: false,
      version: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    };
    const sync = async (changes: unknown[]) =>
      (
        await db.query<{ bookmarked_ids: string[] }>(
          "SELECT (public.apply_study_changes($1::jsonb)).*",
          [JSON.stringify(changes)],
        )
      ).rows[0];
    assert.deepEqual((await sync([add])).bookmarked_ids, ["q1"]);
    assert.deepEqual((await sync([remove])).bookmarked_ids, []);
    assert.deepEqual(
      (await sync([add])).bookmarked_ids,
      [],
      "replaying an acknowledged add must not resurrect a deletion",
    );
    await db.exec(
      `SELECT set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',false);`,
    );
    assert.deepEqual((await sync([])).bookmarked_ids, []);
    const ownRows = await db.query("SELECT * FROM public.user_study_state");
    assert.equal(ownRows.rows.length, 1);
    await db.exec("RESET ROLE; SET ROLE anon");
    await assert.rejects(sync([]), /permission denied/);
  } finally {
    await db.close();
  }
});
