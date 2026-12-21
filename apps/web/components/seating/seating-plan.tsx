"use client";

import { Minus, Plus, RotateCcw } from "lucide-react";
import { type CSSProperties, useReducer } from "react";
import {
  initialSeating,
  membersOf,
  nextGuest,
  type PersonId,
  people,
  reduceSeating,
  roleOf,
  SEAT_RANGE,
} from "@/lib/seating";
import { ChairShape } from "./chair";
import styles from "./seating.module.css";

type AngleStyle = CSSProperties & { "--angle": string };

export function SeatingPlan() {
  const [seating, dispatch] = useReducer(reduceSeating, initialSeating);
  const { chairs, invited, seatLimit, actor, selected, outcome } = seating;
  const members = membersOf(seating);
  const guest = nextGuest(seating);
  const selectedRole = roleOf(seating, selected);

  return (
    <div className={styles.plan}>
      <div className={styles.room}>
        <div className={styles.table}>
          <strong>Studio</strong>
          <span>
            {members.length} of {seatLimit} seats
          </span>
        </div>
        {chairs.map(({ key, sitter }, index) => {
          const style: AngleStyle = {
            "--angle": `${(index * 360) / chairs.length}deg`,
          };
          return (
            <div key={key} className={styles.place} style={style}>
              {sitter ? (
                <button
                  type="button"
                  className={styles.chair}
                  aria-pressed={selected === sitter.id}
                  onClick={() => dispatch({ kind: "select", id: sitter.id })}
                >
                  <ChairShape seat={sitter.role}>
                    <span className={styles.name} key={sitter.id}>
                      {people[sitter.id]}
                      <small>{sitter.role}</small>
                    </span>
                  </ChairShape>
                </button>
              ) : (
                <div className={styles.chair}>
                  <ChairShape seat={null}>
                    <span className={styles.name}>
                      <small>free</small>
                    </span>
                  </ChairShape>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className={styles.controls}>
        <div className={styles.group}>
          <label className={styles.field}>
            You are
            <select
              value={actor}
              onChange={(event) => {
                const member = members.find((m) => m.id === event.target.value);
                if (member) dispatch({ kind: "actAs", id: member.id });
              }}
            >
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {people[member.id]}, {member.role}
                </option>
              ))}
            </select>
          </label>
          <div className={styles.field}>
            <span id="seat-limit">Seat limit</span>
            <fieldset className={styles.stepper} aria-labelledby="seat-limit">
              <button
                type="button"
                aria-label="Lower the seat limit"
                disabled={seatLimit <= SEAT_RANGE.min}
                onClick={() =>
                  dispatch({ kind: "setSeatLimit", seatLimit: seatLimit - 1 })
                }
              >
                <Minus size={16} />
              </button>
              <output>{seatLimit}</output>
              <button
                type="button"
                aria-label="Raise the seat limit"
                disabled={seatLimit >= SEAT_RANGE.max}
                onClick={() =>
                  dispatch({ kind: "setSeatLimit", seatLimit: seatLimit + 1 })
                }
              >
                <Plus size={16} />
              </button>
            </fieldset>
          </div>
        </div>

        <div className={styles.group}>
          <h3>
            {people[selected]}
            {selected === actor ? " (you)" : ""}
          </h3>
          <div className={styles.actions}>
            {selected === actor ? (
              <button type="button" onClick={() => dispatch({ kind: "leave" })}>
                Leave team
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      kind: "setRole",
                      id: selected,
                      role: selectedRole === "admin" ? "member" : "admin",
                    })
                  }
                >
                  {selectedRole === "admin" ? "Make member" : "Make admin"}
                </button>
                {selectedRole !== "owner" && (
                  <button
                    type="button"
                    onClick={() => dispatch({ kind: "transfer", id: selected })}
                  >
                    Make owner
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => dispatch({ kind: "remove", id: selected })}
                >
                  Remove
                </button>
              </>
            )}
          </div>
        </div>

        <div className={styles.group}>
          <h3>Invited</h3>
          <ul className={styles.invites}>
            {invited.map((id: PersonId) => (
              <li key={id}>
                <span>{people[id]}</span>
                <button
                  type="button"
                  className={styles.accept}
                  aria-label={`Accept as ${people[id]}`}
                  onClick={() => dispatch({ kind: "accept", id })}
                >
                  Accept
                </button>
                <button
                  type="button"
                  aria-label={`Revoke the invitation for ${people[id]}`}
                  onClick={() => dispatch({ kind: "revoke", id })}
                >
                  Revoke
                </button>
              </li>
            ))}
          </ul>
          <div className={styles.actions}>
            {guest && (
              <button
                type="button"
                onClick={() => dispatch({ kind: "invite", id: guest })}
              >
                <Plus size={14} /> Invite {people[guest]}
              </button>
            )}
            <button type="button" onClick={() => dispatch({ kind: "reset" })}>
              <RotateCcw size={13} /> Reset
            </button>
          </div>
        </div>
      </div>

      <div className={styles.outcome} role="status" data-kind={outcome.kind}>
        {outcome.kind !== "hint" && (
          <code>
            {outcome.call}
            <b>
              {outcome.kind === "ok"
                ? `→ ${outcome.result}`
                : `Error: ${outcome.message}`}
            </b>
          </code>
        )}
        <p>{outcome.note}</p>
      </div>
    </div>
  );
}
