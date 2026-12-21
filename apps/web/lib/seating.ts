/**
 * Browser model of the component's membership rules, used by the homepage.
 * Check order and error messages follow packages/convex-teams/src/component.
 */

export type Role = "owner" | "admin" | "member";

export const people = {
  mara: "Mara",
  idris: "Idris",
  june: "June",
  otto: "Otto",
  wen: "Wen",
  priya: "Priya",
  kofi: "Kofi",
  sol: "Sol",
} as const;
export type PersonId = keyof typeof people;
const personIds: readonly PersonId[] = [
  "mara",
  "idris",
  "june",
  "otto",
  "wen",
  "priya",
  "kofi",
  "sol",
];

export const SEAT_RANGE = { min: 1, max: personIds.length };

type Sitter = { id: PersonId; role: Role };
/** `key` keeps a chair stable on screen while others come and go. */
export type Chair = { key: number; sitter: Sitter | null };

export type Outcome =
  | { kind: "hint"; note: string }
  | { kind: "ok"; call: string; result: string; note: string }
  | { kind: "error"; call: string; message: string; note: string };

export type Seating = {
  chairs: Chair[];
  invited: PersonId[];
  seatLimit: number;
  actor: PersonId;
  selected: PersonId;
  outcome: Outcome;
};

export type Action =
  | { kind: "select"; id: PersonId }
  | { kind: "actAs"; id: PersonId }
  | { kind: "invite"; id: PersonId }
  | { kind: "accept"; id: PersonId }
  | { kind: "revoke"; id: PersonId }
  | { kind: "setRole"; id: PersonId; role: "admin" | "member" }
  | { kind: "transfer"; id: PersonId }
  | { kind: "remove"; id: PersonId }
  | { kind: "leave" }
  | { kind: "setSeatLimit"; seatLimit: number }
  | { kind: "reset" };

export const initialSeating: Seating = {
  chairs: [
    { key: 0, sitter: { id: "mara", role: "owner" } },
    { key: 1, sitter: { id: "idris", role: "admin" } },
    { key: 2, sitter: { id: "june", role: "member" } },
    { key: 3, sitter: { id: "otto", role: "member" } },
    { key: 4, sitter: null },
  ],
  invited: ["wen", "priya"],
  seatLimit: 5,
  actor: "mara",
  selected: "june",
  outcome: {
    kind: "hint",
    note: "Two people are invited and one seat is free. Accept both.",
  },
};

export function membersOf(seating: Seating): Sitter[] {
  return seating.chairs.flatMap((chair) =>
    chair.sitter ? [chair.sitter] : [],
  );
}

export function roleOf(seating: Seating, id: PersonId): Role | null {
  return membersOf(seating).find((member) => member.id === id)?.role ?? null;
}

/** The next person who is neither seated nor invited. */
export function nextGuest(seating: Seating): PersonId | null {
  return (
    personIds.find(
      (id) => roleOf(seating, id) === null && !seating.invited.includes(id),
    ) ?? null
  );
}

function withRole(chairs: Chair[], id: PersonId, role: Role): Chair[] {
  return chairs.map((chair) =>
    chair.sitter?.id === id ? { ...chair, sitter: { id, role } } : chair,
  );
}

/** Match the chairs to the limit. Occupied chairs always stay. */
function fitChairs(chairs: Chair[], seatLimit: number): Chair[] {
  const next = [...chairs];
  while (next.length > seatLimit) {
    const free = next.findLastIndex((chair) => chair.sitter === null);
    if (free === -1) break;
    next.splice(free, 1);
  }
  while (next.length < seatLimit) {
    const key = Math.max(-1, ...next.map((chair) => chair.key)) + 1;
    next.push({ key, sitter: null });
  }
  return next;
}

function unseat(seating: Seating, id: PersonId): Chair[] {
  const chairs = seating.chairs.map((chair) =>
    chair.sitter?.id === id ? { ...chair, sitter: null } : chair,
  );
  return fitChairs(chairs, seating.seatLimit);
}

export function reduceSeating(seating: Seating, action: Action): Seating {
  const { actor } = seating;
  const actorRole = roleOf(seating, actor);
  const canManage = actorRole === "owner" || actorRole === "admin";
  const slug = `teamSlug: "studio"`;

  const fail = (call: string, message: string, note: string): Seating => ({
    ...seating,
    outcome: { kind: "error", call, message, note },
  });

  switch (action.kind) {
    case "reset":
      return initialSeating;

    case "select":
      return { ...seating, selected: action.id };

    case "actAs": {
      const role = roleOf(seating, action.id);
      return {
        ...seating,
        actor: action.id,
        outcome: {
          kind: "hint",
          note: `You are ${people[action.id]}, ${role === "member" ? "a member. Members can read the team and leave it." : role === "admin" ? "an admin. Admins manage everyone except the owner." : "the owner. Only you can transfer or delete the team."}`,
        },
      };
    }

    case "invite": {
      const call = `teams.createInvite(ctx, { userId: "${actor}", ${slug}, email: "${action.id}@example.com", role: "member" })`;
      if (!canManage)
        return fail(call, "Not authorized.", "Only an owner or admin invites.");
      return {
        ...seating,
        invited: [...seating.invited, action.id],
        outcome: {
          kind: "ok",
          call,
          result: "{ inviteId, token, expiresAt, … }",
          note: "Your app sends the token by email. The invitation holds no seat yet.",
        },
      };
    }

    case "accept": {
      const { seatLimit } = seating;
      const call = `teams.acceptInvite(ctx, { userId: "${action.id}", email, token, seatLimit: ${seatLimit} })`;
      if (membersOf(seating).length >= seatLimit)
        return fail(
          call,
          "Team seat limit reached.",
          `${people[action.id]}’s invitation still works. Raise the limit or free a seat, then accept again.`,
        );
      const free = seating.chairs.findIndex((chair) => chair.sitter === null);
      return {
        ...seating,
        chairs: seating.chairs.map((chair, index) =>
          index === free
            ? { ...chair, sitter: { id: action.id, role: "member" } }
            : chair,
        ),
        invited: seating.invited.filter((id) => id !== action.id),
        selected: action.id,
        outcome: {
          kind: "ok",
          call,
          result: `{ teamSlug: "studio", role: "member", … }`,
          note: "The seat check, the invitation and the membership share one transaction.",
        },
      };
    }

    case "revoke": {
      const call = `teams.revokeInvite(ctx, "${actor}", inviteId)`;
      if (!canManage)
        return fail(
          call,
          "Not authorized.",
          "Only an owner or admin revokes an invitation.",
        );
      return {
        ...seating,
        invited: seating.invited.filter((id) => id !== action.id),
        outcome: {
          kind: "ok",
          call,
          result: "{ ok: true }",
          note: `${people[action.id]}’s link no longer works.`,
        },
      };
    }

    case "setRole": {
      const call = `teams.updateMemberRole(ctx, { userId: "${actor}", ${slug}, targetUserId: "${action.id}", role: "${action.role}" })`;
      if (!canManage)
        return fail(
          call,
          "Not authorized.",
          "Only an owner or admin changes roles.",
        );
      if (roleOf(seating, action.id) === "owner")
        return fail(
          call,
          "Cannot change the owner's role.",
          "The owner must transfer the team first.",
        );
      return {
        ...seating,
        chairs: withRole(seating.chairs, action.id, action.role),
        outcome: {
          kind: "ok",
          call,
          result: `{ ok: true, updated: true, role: "${action.role}" }`,
          note:
            action.role === "admin"
              ? `${people[action.id]} can now manage members and invitations.`
              : `${people[action.id]} can no longer manage the team.`,
        },
      };
    }

    case "transfer": {
      const call = `teams.transferOwnership(ctx, { userId: "${actor}", ${slug}, targetUserId: "${action.id}" })`;
      if (actorRole !== "owner")
        return fail(
          call,
          "Not authorized.",
          "Only the owner transfers a team.",
        );
      return {
        ...seating,
        chairs: withRole(
          withRole(seating.chairs, actor, "admin"),
          action.id,
          "owner",
        ),
        outcome: {
          kind: "ok",
          call,
          result: "{ ok: true }",
          note: `${people[action.id]} owns the team. ${people[actor]} becomes an admin in the same transaction.`,
        },
      };
    }

    case "remove": {
      const call = `teams.removeMember(ctx, { userId: "${actor}", ${slug}, targetUserId: "${action.id}" })`;
      if (!canManage)
        return fail(
          call,
          "Not authorized.",
          "Only an owner or admin removes members.",
        );
      if (roleOf(seating, action.id) === "owner")
        return fail(
          call,
          "Cannot remove the team owner.",
          "A team always has one owner.",
        );
      return {
        ...seating,
        chairs: unseat(seating, action.id),
        selected: actor,
        outcome: {
          kind: "ok",
          call,
          result: "{ ok: true }",
          note: `${people[action.id]}’s old invitation cannot bring them back. They need a new one.`,
        },
      };
    }

    case "leave": {
      const call = `teams.leaveTeam(ctx, "${actor}", "studio")`;
      const owner = membersOf(seating).find((m) => m.role === "owner");
      if (actorRole === "owner" || !owner)
        return fail(
          call,
          "Team owner cannot leave.",
          "Pick someone else at the table and make them the owner first.",
        );
      return {
        ...seating,
        chairs: unseat(seating, actor),
        actor: owner.id,
        selected: owner.id,
        outcome: {
          kind: "ok",
          call,
          result: "{ ok: true, redirectTeamSlug, … }",
          note: `${people[actor]} left. You are now ${people[owner.id]}.`,
        },
      };
    }

    case "setSeatLimit": {
      const members = membersOf(seating).length;
      const over = members > action.seatLimit;
      return {
        ...seating,
        seatLimit: action.seatLimit,
        chairs: fitChairs(seating.chairs, action.seatLimit),
        outcome: {
          kind: "hint",
          note: over
            ? `The limit is ${action.seatLimit} and ${members} people stay seated. Nobody new can join until there is room.`
            : `The limit is ${action.seatLimit}. It comes from your billing code, and you pass it with each acceptInvite call.`,
        },
      };
    }

    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}
