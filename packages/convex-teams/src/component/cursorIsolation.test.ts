import { register as registerInvite } from "convex-invite/test";
import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "./_generated/api.js";
import schema from "./schema.js";

const modules = import.meta.glob("./**/*.ts");

// Cursors are client-controlled index keys. See GHSA-g5c8-w9fp-h5vm.
test.each([
  { cursor: "[]" },
  { cursor: '["user-c"]' },
  { cursor: '["user-c",0]' },
  { cursor: '["user-a"]' },
  { cursor: null, endCursor: "[]" },
  { cursor: null, endCursor: '["user-a",0]' },
  { cursor: null, endCursor: '["user-c"]' },
])("team lists never leave their caller for %j", async (cursors) => {
  const t = convexTest(schema, modules);
  registerInvite(t);
  const createTeam = (userId: string) =>
    t.mutation(api.teams.createTeam, { userId, teamName: `Team ${userId}` });
  await createTeam("user-a");
  const { teamSlug } = await createTeam("user-b");
  await createTeam("user-c");

  const userId = "user-b";
  const paginationOpts = { numItems: 50, ...cursors };
  const [teams, owned, members] = await Promise.all([
    t.query(api.teams.listForUser, { userId, paginationOpts }),
    t.query(api.teams.listOwnedTeams, { userId, paginationOpts }),
    t.query(api.teams.listMembers, { userId, teamSlug, paginationOpts }),
  ]);
  expect(teams.page.filter((team) => team.slug !== teamSlug)).toEqual([]);
  expect(owned.page.filter((team) => team.slug !== teamSlug)).toEqual([]);
  expect(members?.page.filter((member) => member.userId !== userId)).toEqual(
    [],
  );
});

test.each([
  { cursor: "[]" },
  { cursor: '["teams"]' },
  { cursor: null, endCursor: "[]" },
  { cursor: null, endCursor: '["teams"]' },
])("pending invitations never leave their team for %j", async (cursors) => {
  const t = convexTest(schema, modules);
  registerInvite(t);
  const invite = async (userId: string) => {
    const { teamSlug } = await t.mutation(api.teams.createTeam, {
      userId,
      teamName: `Team ${userId}`,
    });
    const email = `invited-by-${userId}@example.com`;
    await t.mutation(api.invites.createInvite, {
      userId,
      teamSlug,
      email,
      role: "member",
    });
    return { userId, teamSlug, email };
  };
  // Each caller must be isolated, whatever order the random team ids sort in.
  const teams = [
    await invite("user-a"),
    await invite("user-b"),
    await invite("user-c"),
  ];
  for (const { userId, teamSlug, email } of teams) {
    const pending = await t.query(api.invites.listPending, {
      userId,
      teamSlug,
      paginationOpts: { numItems: 50, ...cursors },
    });
    expect(pending.page.filter((item) => item.email !== email)).toEqual([]);
  }
});
