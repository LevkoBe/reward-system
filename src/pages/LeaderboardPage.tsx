import { useState } from "react";
import { Box, Select, Surface, Table } from "@levkobe/c7one-dev";
import { periodWindow } from "@levkobe/c7one-dev/progression";
import { useRows } from "../data/data";
import { leaderboard, memberName } from "../derived/derived";
import {
  periodOptions,
  reportPeriods,
  type ReportPeriod,
} from "../rules/rules";
import { useI18n } from "../i18n/i18n";
import { MemberAvatar } from "../session/session";
import { useCurrency } from "./useCurrency";

export function LeaderboardPage() {
  const { t } = useI18n();
  const { amount } = useCurrency();
  const members = useRows("members");
  const profiles = useRows("profiles");
  const ledger = useRows("ledger");
  const [period, setPeriod] = useState<ReportPeriod>("all");
  const standings = leaderboard(
    members,
    ledger,
    periodWindow(period, new Date(), periodOptions),
  );
  const periodItems = reportPeriods.map((value) => ({
    value,
    label: t(`period.${value}`),
  }));

  return (
    <Box flow="column" width="fill" className="c7-align gap-4 p-6">
      <Surface elevated width="fill<48rem" title={t("page.leaderboard")}>
        <Select
          aria-label={t("period")}
          items={periodItems}
          value={period}
          onSelect={(value) => setPeriod(value as ReportPeriod)}
          width="40-"
        />
        <Table
          data={standings}
          emptyMessage={t("leaderboard.empty")}
          columns={[
            { key: "rank", header: t("leaderboard.rank"), width: "4rem" },
            {
              key: "member",
              header: t("leaderboard.member"),
              render: (_, standing) => (
                <Box flow="row" className="c7-align gap-2">
                  <MemberAvatar member={standing.member} />
                  {memberName(standing.member, profiles)}
                </Box>
              ),
            },
            {
              key: "earned",
              header: t("member.lifetimeEarned"),
              align: "right",
              render: (earned) => amount(Number(earned)),
            },
          ]}
        />
      </Surface>
    </Box>
  );
}
