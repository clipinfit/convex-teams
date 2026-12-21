/** Four chairs around a table. Keep in step with app/icon.svg. */
export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="20" y="1" width="24" height="12" rx="5" fill="var(--owner)" />
      <rect x="51" y="20" width="12" height="24" rx="5" fill="var(--admin)" />
      <rect x="20" y="51" width="24" height="12" rx="5" fill="var(--admin)" />
      <rect x="1" y="20" width="12" height="24" rx="5" fill="var(--admin)" />
      <circle cx="32" cy="32" r="15.5" fill="var(--table)" />
    </svg>
  );
}
