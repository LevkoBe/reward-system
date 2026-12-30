import { useLayoutEffect, useMemo, useRef, type CSSProperties } from "react";
import { Minus, X } from "lucide-react";
import { Box, Icon, cn, toneStripeStyleOf } from "@levkobe/c7one-dev";
import type { StreakmapCell, StreakmapMark, StreakmapRow } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useCategoryColors } from "../look/look";
import { StreakBadge } from "./StreakMarks";

const deedColumnClassName = "sticky left-0 z-10 p-0 text-left font-normal";

const rowTintClassName = "bg-[color-mix(in_oklab,var(--tone)_10%,var(--color-bg-elevated))]";

function CellContent({ mark, streak }: Pick<StreakmapCell, "streak"> & { mark: StreakmapMark }) {
  if (mark === "done") return streak;
  return <Icon icon={mark === "missed" ? X : Minus} className="size-3" />;
}

function useCellLabel() {
  const { t, locale } = useI18n();
  const dateFormat = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: "medium" }), [locale]);
  return ({ date, mark, streak }: StreakmapCell) => {
    const day = dateFormat.format(date);
    if (mark === undefined) return day;
    return `${day}: ${mark === "done" ? t("earn.streak", { count: streak }) : t(`stats.day.${mark}`)}`;
  };
}

function DayCell({ cell, label }: { cell: StreakmapCell; label: string }) {
  return (
    <td title={label} data-streakmap-mark={cell.mark} className={cn("p-px", rowTintClassName)}>
      <span
        role="img"
        aria-label={label}
        className={cn(
          "flex size-5.5 c7-center c7-round-sm text-[10px] leading-none tracking-tight text-fg-muted",
          cell.mark === "done" && "bg-(--tone)/45 text-fg-primary",
        )}
      >
        {cell.mark && <CellContent mark={cell.mark} streak={cell.streak} />}
      </span>
    </td>
  );
}

function rowToneStyleOf(categoryColor: string | undefined): CSSProperties {
  return { "--tone": categoryColor ?? "var(--color-accent)" } as CSSProperties;
}

function useScrolledToEnd() {
  const scrollerRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller) scroller.scrollLeft = scroller.scrollWidth;
  }, []);
  return scrollerRef;
}

export function Streakmap({ rows }: { rows: readonly StreakmapRow[] }) {
  const { t } = useI18n();
  const labelOf = useCellLabel();
  const scrollerRef = useScrolledToEnd();
  const categoryColors = useCategoryColors();
  return (
    <Box ref={scrollerRef} width="fill" className="overflow-x-auto">
      <table className="border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th scope="col" className={cn(deedColumnClassName, "bg-bg-elevated")}>
              <span className="sr-only">{t("stats.deed")}</span>
            </th>
            {rows[0].cells.map(({ date }) => (
              <th key={date.getTime()} scope="col" className="text-center text-[10px] font-normal text-fg-muted">
                {date.getDate()}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ deed, currentStreak, cells }) => (
            <tr key={deed.id} style={rowToneStyleOf(categoryColors.colorOf(deed.categoryId))}>
              <th scope="row" className={cn(deedColumnClassName, rowTintClassName)} style={toneStripeStyleOf("var(--tone)")}>
                <span className="flex w-36 items-center gap-2 pr-2 pl-3 sm:w-56">
                  <span title={deed.name} className="min-w-0 flex-1 truncate">
                    {deed.name}
                  </span>
                  {currentStreak > 0 && <StreakBadge streak={currentStreak} />}
                </span>
              </th>
              {cells.map((cell) => (
                <DayCell key={cell.date.getTime()} cell={cell} label={labelOf(cell)} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Box>
  );
}
