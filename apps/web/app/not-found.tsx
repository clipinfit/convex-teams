import Link from "next/link";
import styles from "./home.module.css";

export default function NotFound() {
  return (
    <main className={`${styles.site} ${styles.missing}`}>
      <h1>Nobody is sitting here</h1>
      <p>This page does not exist.</p>
      <Link href="/docs" className={styles.button}>
        Go to the docs
      </Link>
    </main>
  );
}
