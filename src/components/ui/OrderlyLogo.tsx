interface OrderlyLogoProps {
  variant?: "light" | "dark";
  showText?: boolean;
  showAdminBadge?: boolean;
}

export function OrderlyLogo({
  variant = "light",
  showText = true,
  showAdminBadge = false,
}: OrderlyLogoProps) {
  const isDarkSurface = variant === "dark";

  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        width="30"
        height="30"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="36"
          height="36"
          rx="10"
          fill={isDarkSurface ? "#ffffff" : "#141414"}
        />
        <circle
          cx="18"
          cy="18"
          r="9.5"
          stroke={isDarkSurface ? "#141414" : "#ffffff"}
          strokeWidth="4.2"
        />
        <circle cx="25.5" cy="10.5" r="2.6" fill="#f95738" />
      </svg>

      {showText ? (
        <span
          className={`text-xl font-bold tracking-tight ${
            isDarkSurface ? "text-white" : "text-neutral-900"
          }`}
        >
          Orderly<span className="text-[#f95738]">.</span>
        </span>
      ) : null}

      {showAdminBadge ? (
        <span className="rounded-md bg-[#f95738]/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#f95738]">
          Admin
        </span>
      ) : null}
    </span>
  );
}
