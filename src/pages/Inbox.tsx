import { Box, Collection, Surface } from "@levkobe/c7one-dev";
import { RecordEditForm } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { useCategoryColors } from "../look/look";
import { useMemberEarnings } from "./useMemberEarnings";

export function Inbox({ memberId }: { memberId: string }) {
  const { t, locale } = useI18n();
  const colors = useCategoryColors();
  const { records, deedById } = useMemberEarnings(memberId);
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
        renderItem={(unit) => {
          const deed = deedById.get(unit.deedId);
          return (
          <Surface
            elevated
            style={{ backgroundColor: colors.shadeOf(deed?.categoryId, unit.sign * (deed?.bills ?? 0)) }}
            title={deed?.name}
            description={`${unitLabel(unit.sign, unit.at)} · ${questionOf(unit.id)}`}
          >
            <RecordEditForm
              table="claims"
              id={unit.id}
              fields={["note"]}
              submit={t("earn.answer")}
            />
          </Surface>
          );
        }}
      />
    </Box>
  );
}
