import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  iconOnly?: boolean;
}

/**
 * Wordmark propio de DQC SAS: reemplazar por el logo oficial (SVG/PNG) cuando
 * esté disponible el archivo de marca. Usa el rojo exacto del logo y un
 * motivo de frasco de laboratorio (Dotaciones Quimico Clinicas).
 */
export function Logo({ className, iconOnly = false }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <svg
        viewBox="0 0 40 40"
        className="h-9 w-9 shrink-0"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="10" className="fill-destructive" />
        <path
          d="M17 10h6v6.2l4.8 8.9c1.1 2 -.4 4.4 -2.7 4.4H14.9c-2.3 0-3.8-2.4-2.7-4.4l4.8-8.9V10Z"
          fill="none"
          stroke="white"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M15.6 24.5h8.8" stroke="white" strokeWidth="1.6" />
        <circle cx="19" cy="21" r="1" fill="white" />
        <circle cx="21.4" cy="27" r="1.1" fill="white" />
      </svg>
      {!iconOnly && (
        <div className="leading-tight">
          <p className="font-heading text-lg font-bold tracking-tight text-foreground">
            DQC
          </p>
          <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Dotaciones Q. Clínicas
          </p>
        </div>
      )}
    </div>
  );
}
