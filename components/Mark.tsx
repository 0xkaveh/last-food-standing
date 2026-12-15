export function Mark({ className = "mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="#140806" />
      <ellipse cx="32" cy="51" rx="22" ry="7.5" fill="#ffc14d" />
      <ellipse cx="32" cy="49.2" rx="16.5" ry="5" fill="#fff6ea" />
      <ellipse cx="32" cy="50" rx="7.5" ry="2" fill="#f3d2b0" />
      <path
        fill="#e23a22"
        d="M39.2 13.2c1.7 3.6.2 7.2-2.6 9.6 3.8 1.1 6.6 4.5 6.6 8.6 0 5.6-4.8 9.8-10.6 9.8-4.4 0-8-2.4-9.4-6 2.8 1.3 6-.2 7.2-3.1 1.4-3.4-1-7.2-3.6-10 2.8-1 5.6-3.6 7-7.4 1.5-.7 3.4-.9 5.4-1.5z"
      />
      <path d="M36.6 14.4c2.2-3.6 6.4-4.6 8.6-2.2" fill="none" stroke="#1fa971" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M34.8 21.5c1.7 2.5 2.2 4.8 1.8 7.2" fill="none" stroke="#ffd78a" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
