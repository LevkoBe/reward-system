import { CircleDashed, CircleX, Landmark, MailQuestionMark, Store, UserRound, type LucideIcon } from "lucide-react";
import { Badge, Icon, type Tone } from "@levkobe/c7one-dev";
import type { DeedPayment, DeedPaymentKind } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { IconRimBadge } from "./IconRimBadge";
import { useMemberNameById } from "./useMemberNameById";

interface PaymentLook {
  icon: LucideIcon;
  tone: Tone;
}

const lookByPaymentKind: Record<DeedPaymentKind, PaymentLook> = {
  bank: { icon: Landmark, tone: "success" },
  sponsor: { icon: UserRound, tone: "success" },
  awaiting: { icon: MailQuestionMark, tone: "warning" },
  declined: { icon: CircleX, tone: "error" },
  offered: { icon: Store, tone: "accent" },
  unpaid: { icon: CircleDashed, tone: "neutral" },
};

function usePaymentMark({ kind, sponsorId }: DeedPayment) {
  const { t } = useI18n();
  const nameById = useMemberNameById();
  const name = (sponsorId && nameById.get(sponsorId)) || "";
  return { ...lookByPaymentKind[kind], label: t(`payment.${kind}`, { name }), sentence: t(`payment.${kind}.sentence`, { name }) };
}

export function PaymentChip({ payment }: { payment: DeedPayment }) {
  const { icon, tone, label, sentence } = usePaymentMark(payment);
  return (
    <Badge variant={tone} title={sentence} data-payment={payment.kind} className="inline-flex items-center gap-1">
      <Icon icon={icon} className="size-3" />
      {label}
    </Badge>
  );
}

export function PaymentRimMarker({ payment }: { payment: DeedPayment }) {
  const { icon, tone, label, sentence } = usePaymentMark(payment);
  return <IconRimBadge icon={icon} label={`${label}. ${sentence}`} variant={tone} />;
}
