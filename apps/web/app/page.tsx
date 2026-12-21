import { ServerCodeBlock } from "fumadocs-ui/components/codeblock.rsc";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Install } from "@/components/install";
import { Mark } from "@/components/mark";
import { SeatingPlan } from "@/components/seating/seating-plan";
import { github, npm } from "@/lib/layout.shared";
import styles from "./home.module.css";

const mountCode = `import { defineApp } from "convex/server";
import teams from "@clipin/convex-teams/convex.config.js";

const app = defineApp();
app.use(teams);
export default app;`;

const functionsCode = `import { TeamsClient } from "@clipin/convex-teams";
import { v } from "convex/values";
import { components } from "./_generated/api.js";
import { mutation } from "./_generated/server.js";

const teams = new TeamsClient(components.teams);

export const create = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authorized.");
    return teams.createTeam(ctx, identity.subject, args.name);
  },
});

export const accept = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity?.email || identity.emailVerified !== true)
      throw new Error("A verified email is required.");
    return teams.acceptInvite(ctx, {
      userId: identity.subject,
      email: identity.email,
      token: args.token,
      seatLimit: 5, // read this from your billing data
    });
  },
});`;

const cases = [
  {
    when: "Two people accept the last seat at the same moment",
    result: (
      <>
        One gets the seat. The other sees <code>Team seat limit reached.</code>{" "}
        and keeps a working invitation for when you add capacity.
      </>
    ),
  },
  {
    when: "Someone you removed opens their old invitation link",
    result: (
      <>
        They stay out. An accepted invitation cannot restore a membership, so
        the call fails with <code>Membership no longer exists.</code>
      </>
    ),
  },
  {
    when: "An admin invites the same address twice",
    result: (
      <>
        The second call fails with <code>INVITATION_ALREADY_PENDING</code>. Use{" "}
        <code>resendInvite</code> to get a new token. The previous link stops
        working.
      </>
    ),
  },
  {
    when: "The owner deletes a team that others have open",
    result: (
      <>
        Access ends in that mutation. Background batches then remove the
        memberships and move each person to another of their teams, if they have
        one.
      </>
    ),
  },
  {
    when: "A team owner asks you to delete their account",
    result: (
      <>
        <code>listOwnedTeams</code> shows what they must transfer or close.{" "}
        <code>removeUserMemberships</code> refuses to run until they own
        nothing, then frees their seats.
      </>
    ),
  },
  {
    when: "You already store teams in your own tables",
    result: (
      <>
        Import them with their public IDs, names, slugs and roles.{" "}
        <Link
          href="/docs/host-contract#import-existing-teams"
          className={styles.link}
        >
          Read the import guide
        </Link>
      </>
    ),
  },
];

const permissions = [
  ["See the team and its members", "Yes", "Yes", "Yes"],
  ["Edit the team name and slug", "Yes", "Yes", "No"],
  ["Invite people and manage members", "Yes", "Yes", "No"],
  ["Transfer the team", "Yes", "No", "No"],
  ["Delete the team", "Yes", "No", "No"],
  ["Leave the team", "After a transfer", "Yes", "Yes"],
] as const;

type AngleStyle = CSSProperties & { "--angle": string };
const edgeChairs = [
  { angle: -30, role: "member" },
  { angle: -24, role: "admin" },
  { angle: -18, role: "member" },
  { angle: -12, role: "member" },
  { angle: -6, role: "admin" },
  { angle: 0, role: "owner" },
  { angle: 6, role: "member" },
  { angle: 12, role: "admin" },
  { angle: 18, role: "member" },
  { angle: 24, role: "member" },
  { angle: 30, role: "admin" },
] as const;

const codeOptions = {
  lang: "ts",
  themes: { light: "catppuccin-mocha", dark: "catppuccin-mocha" },
} as const;

export default function Home() {
  return (
    <div className={styles.site}>
      <a className={styles.skip} href="#main">
        Skip to content
      </a>
      <div className={styles.floor}>
        <header className={`${styles.wrap} ${styles.header}`}>
          <Link href="/" className="brand">
            <Mark />
            convex-teams
          </Link>
          <nav aria-label="Main navigation">
            <Link href="/docs">Docs</Link>
            <Link href="/docs/api">API</Link>
            <a href={github}>GitHub</a>
          </nav>
        </header>
      </div>

      <main id="main">
        <div className={styles.floor}>
          <section className={`${styles.wrap} ${styles.hero}`}>
            <div>
              <h1>Teams for your Convex app</h1>
              <p className={styles.lede}>
                A component for members, roles, invitations and seat limits.
                This table follows its rules and shows the call behind each
                move.
              </p>
              <div className={styles.start}>
                <Install />
                <Link href="/docs/getting-started" className={styles.button}>
                  Read the quick start
                </Link>
              </div>
            </div>
            <SeatingPlan />
          </section>
        </div>

        <section className={`${styles.wrap} ${styles.setup}`}>
          <div>
            <h2>Mount it once, then call it from your functions</h2>
            <p>
              The component keeps its own tables. You decide who the user is,
              and pass that ID to a typed client.
            </p>
            <ServerCodeBlock
              code={mountCode}
              {...codeOptions}
              codeblock={{
                title: "convex/convex.config.ts",
                className: "dark",
              }}
            />
          </div>
          <ServerCodeBlock
            code={functionsCode}
            {...codeOptions}
            codeblock={{ title: "convex/teams.ts", className: "dark" }}
          />
        </section>

        <section className={`${styles.wrap} ${styles.cases}`}>
          <h2>The awkward cases are handled</h2>
          <dl>
            {cases.map((item) => (
              <div key={item.when}>
                <dt>{item.when}</dt>
                <dd>{item.result}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={styles.roles}>
          <div className={styles.wrap}>
            <h2>Three roles, always one owner</h2>
            <div className={styles.matrix}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">
                      <span className="sr-only">Permission</span>
                    </th>
                    {(["owner", "admin", "member"] as const).map((role) => (
                      <th scope="col" key={role}>
                        <span className={styles.roleHead}>
                          <span className={styles.miniChair} data-role={role} />
                          {role.charAt(0).toUpperCase() + role.slice(1)}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {permissions.map(([operation, owner, admin, member]) => (
                    <tr key={operation}>
                      <th scope="row">{operation}</th>
                      <td data-value={owner}>{owner}</td>
                      <td data-value={admin}>{admin}</td>
                      <td data-value={member}>{member}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className={`${styles.wrap} ${styles.split}`}>
          <div>
            <h2>Your app keeps the rest</h2>
            <p>
              Use any auth, email or billing provider. The component never calls
              them.{" "}
              <Link href="/docs/host-contract" className={styles.link}>
                See what your app must do
              </Link>
            </p>
          </div>
          <div>
            <div>
              <h3>In the component</h3>
              <ul>
                <li>Teams, slugs and public IDs</li>
                <li>Members, roles and ownership</li>
                <li>Invitation tokens, expiry and resend</li>
                <li>Seat checks when someone joins</li>
                <li>Each person’s active and default team</li>
              </ul>
            </div>
            <div>
              <h3>In your app</h3>
              <ul>
                <li>Sign-in and verified email</li>
                <li>Sending the invitation message</li>
                <li>Prices, plans and the seat limit</li>
                <li>Access checks on your own data</li>
                <li>Content cleanup after a team closes</li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      <div className={styles.end}>
        <div className={styles.edge} aria-hidden="true">
          {edgeChairs.map(({ angle, role }) => {
            const style: AngleStyle = { "--angle": `${angle}deg` };
            return (
              <div key={angle} className={styles.edgeChair} style={style}>
                <span className={styles.miniChair} data-role={role} />
              </div>
            );
          })}
        </div>
        <div className={`${styles.wrap} ${styles.endInner}`}>
          <h2>Set up your first team</h2>
          <div className={styles.start}>
            <Install />
            <Link href="/docs/getting-started" className={styles.button}>
              Read the quick start
            </Link>
          </div>
          <footer className={styles.footer}>
            <span>Made by CLIPIN. Apache-2.0 licence.</span>
            <div className={styles.footerLinks}>
              <Link href="/docs">Docs</Link>
              <a href={github}>GitHub</a>
              <a href={npm}>npm</a>
              <a href={`${github}/blob/main/CHANGELOG.md`}>Changelog</a>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
