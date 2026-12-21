import type { ReactNode } from "react";
import type { Role } from "@/lib/seating";
import styles from "./seating.module.css";

/** A chair seen from above. The back faces away from the table. */
export function ChairShape({
  seat,
  children,
}: {
  seat: Role | null;
  children?: ReactNode;
}) {
  return (
    <span className={styles.shape} data-role={seat ?? "free"}>
      <span className={styles.seat}>{children}</span>
      <span className={styles.back} />
    </span>
  );
}
