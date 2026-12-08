import { useState } from "react";
import { Check, HelpCircle, X } from "lucide-react";
import { Box, Surface } from "@levkobe/c7one-dev";
import type { RecordAction } from "@levkobe/c7one-dev/data";
import {
  useEarnCommands,
  useEarnRecords,
  type Verdict,
} from "../commands/commands";
import { RecordTable, type Claim } from "../data/data";
import type { RequestState } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { QuestionPrompt } from "./QuestionPrompt";

const claimColumns = ["memberId", "deedId", "sign", "at", "note"] as const;

export function ReviewTab() {
  const { t } = useI18n();
  const records = useEarnRecords();
  const { review } = useEarnCommands();
  const [questionedClaim, setQuestionedClaim] = useState<Claim>();

  const decide = (verdict: Verdict) => (reviewedClaim: Claim) =>
    review(reviewedClaim, verdict);
  const approve: RecordAction<Claim> = {
    label: t("admin.approve"),
    icon: Check,
    tone: "success",
    run: decide("approved"),
  };
  const question: RecordAction<Claim> = {
    label: t("admin.question"),
    icon: HelpCircle,
    tone: "warning",
    run: setQuestionedClaim,
  };
  const reject: RecordAction<Claim> = {
    label: t("admin.reject"),
    icon: X,
    tone: "error",
    run: decide("rejected"),
  };
  const inState = (state: RequestState) => (unit: Claim) =>
    records.requestState(unit.id) === state;

  return (
    <Box flow="column" width="fill" className="gap-4 p-6">
      <Surface elevated title={t("admin.pending")}>
        <RecordTable
          table="claims"
          columns={claimColumns}
          filter={inState("pending")}
          sort={{ by: "at", direction: "asc" }}
          actions={[approve, question, reject]}
          emptyMessage={t("admin.noPending")}
        />
      </Surface>
      <Surface elevated title={t("admin.questioned")}>
        <RecordTable
          table="claims"
          columns={claimColumns}
          filter={inState("questioned")}
          sort={{ by: "at", direction: "asc" }}
          actions={[approve, reject]}
          emptyMessage={t("admin.noQuestioned")}
        />
      </Surface>
      <QuestionPrompt
        questionedClaim={questionedClaim}
        onSend={(unit, note) => review(unit, "questioned", note)}
        onClose={() => setQuestionedClaim(undefined)}
      />
    </Box>
  );
}
