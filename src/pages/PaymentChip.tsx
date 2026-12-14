import { CircleDashed, CircleX, Landmark, MailQuestionMark, Store, UserRound, type LucideIcon } from "lucide-react";
import type { Tone } from "@levkobe/c7one-dev";
import type { DeedPayment, DeedPaymentKind } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { IconBadge } from "./IconBadge";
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
  const description = `${t(`payment.${kind}`, { name })}. ${t(`payment.${kind}.sentence`, { name })}`;
  return { ...lookByPaymentKind[kind], description };
}

export function PaymentChip({ payment }: { payment: DeedPayment }) {
  const { icon, tone, description } = usePaymentMark(payment);
  return <IconBadge icon={icon} label={description} variant={tone} />;
}

export function PaymentRimMarker({ payment }: { payment: DeedPayment }) {
  const { icon, tone, description } = usePaymentMark(payment);
  return <IconRimBadge icon={icon} label={description} variant={tone} />;
}
