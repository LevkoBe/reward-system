import { Box, Collection, Surface } from "@levkobe/c7one-dev";
import { RecordEditForm, useRows } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { useMemberEarnings } from "./useMemberEarnings";

export function Inbox({ memberId }: { memberId: string }) {
  const { t, locale } = useI18n();
  const deeds = useRows("deeds");
  const { records } = useMemberEarnings(memberId);
  const questioned = records.claimsInState("questioned", memberId);

  const questionOf = (requestId: string) => {
    const note = records.latestReview(requestId)?.note;
    return note ? t("earn.question", { note }) : t("earn.questionWithoutNote");
  };
  const unitLabel = (sign: number, at: string) =>
    t("earn.unit", {
      sign: sign > 0 ? "+1" : "−1",
      date: new Date(at).toLocaleString(locale),
    });

  return (
    <Box flow="column" width="fill" className="gap-4 p-6">
      <Collection
        items={questioned}
        keyExtractor={(unit) => unit.id}
        emptyMessage={t("earn.inboxEmpty")}
        renderItem={(unit) => (
          <Surface
            elevated
            title={deeds.find((deed) => deed.id === unit.deedId)?.name}
            description={`${unitLabel(unit.sign, unit.at)} · ${questionOf(unit.id)}`}
          >
            <RecordEditForm
              table="claims"
              id={unit.id}
              fields={["note"]}
              submit={t("earn.answer")}
            />
          </Surface>
        )}
      />
    </Box>
  );
}
