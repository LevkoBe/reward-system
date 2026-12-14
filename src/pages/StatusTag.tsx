import { CircleX, MailQuestionMark, PencilLine, UserRound, type LucideIcon } from "lucide-react";
import { Badge, type Tone } from "@levkobe/c7one-dev";
import type { ItemStatus } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { IconRimBadge } from "./IconRimBadge";

type OwnItemStatus = Exclude<ItemStatus, "public">;

const lookByStatus: Record<OwnItemStatus, { icon: LucideIcon; tone: Tone }> = {
  sponsored: { icon: UserRound, tone: "accent" },
  draft: { icon: PencilLine, tone: "neutral" },
  awaiting: { icon: MailQuestionMark, tone: "warning" },
  declined: { icon: CircleX, tone: "error" },
};

export function StatusTag({ status }: { status: ItemStatus }) {
  const { t } = useI18n();
  if (status === "public") return null;
  return <Badge variant={lookByStatus[status].tone}>{t(`item.status.${status}`)}</Badge>;
}

export function StatusRimMarker({ status }: { status: OwnItemStatus }) {
  const { t } = useI18n();
  const { icon, tone } = lookByStatus[status];
  return <IconRimBadge icon={icon} label={t(`item.status.${status}`)} variant={tone} />;
}
