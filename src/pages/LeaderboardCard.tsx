import { Box, Surface, Table } from "@levkobe/c7one-dev";
import type { TimeWindow } from "@levkobe/c7one-dev/progression";
import { useRows } from "../data/data";
import { leaderboard, memberName } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { MemberAvatar } from "../session/session";
import { useCoins } from "./useCoins";

export function LeaderboardCard({ window }: { window: TimeWindow }) {
  const { t } = useI18n();
  const coins = useCoins();
  const members = useRows("members");
  const profiles = useRows("profiles");
  const ledger = useRows("ledger");
  return (
    <Surface elevated width="fill<48rem" title={t("leaderboard.title")}>
      <Table
        data={leaderboard(members, ledger, window)}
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
            header: t("leaderboard.earned"),
            align: "right",
            render: (earned) => coins.worth(Number(earned)),
          },
        ]}
      />
    </Surface>
  );
}
