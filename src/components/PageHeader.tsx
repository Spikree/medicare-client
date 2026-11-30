import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PageHeaderProps = {
  title: string;
  titleBadge?: ReactNode;
  description?: string;
  /** Actions rendered at the trailing edge — buttons, menus, filters. */
  actions?: ReactNode;
  className?: string;
};

/**
 * Shared page masthead. Every authenticated screen opens with one so titles,
 * spacing, and action placement stay identical across the app.
 */
export function PageHeader({
  title,
  titleBadge,
  description,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between",
        className
      )}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="min-w-0 truncate text-xl font-semibold tracking-tight sm:text-2xl">
            {title}
          </h1>
          {titleBadge}
        </div>
        {description && (
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}

export default PageHeader;
