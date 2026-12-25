import { previewHourCount } from "../../rules/rules";
import { HourMarch } from "./HourMarch";
import { KingdomMap, noPlans, type MarchOrder, type Plan, type Realm } from "./KingdomMap";
import { nextHourAfter } from "./nextHourAfter";

function planWithoutAttacks(plan: Plan): Plan {
  return plan.strategy.contact === "attack" ? { ...plan, strategy: { ...plan.strategy, contact: "holdLine" } } : plan;
}

function realmWithoutAttacks(realm: Realm): Realm {
  const plans = [...realm.planByAudience].map(([audience, plan]) => [audience, planWithoutAttacks(plan)] as const);
  return { ...realm, planByAudience: new Map(plans) };
}

function copyOf(map: KingdomMap): KingdomMap {
  return KingdomMap.fromSnapshot(map.board, map.gameInfo, map.toSnapshot());
}

function copyWhereOnlyMemberMoves(map: KingdomMap, memberId: string): KingdomMap {
  const snapshot = map.toSnapshot();
  const realms = snapshot.realms.map((entry) => ({
    ...entry,
    realm: entry.memberId === memberId ? realmWithoutAttacks(entry.realm) : { ...entry.realm, planByAudience: noPlans },
  }));
  return KingdomMap.fromSnapshot(map.board, map.gameInfo, { ...snapshot, realms });
}

export function marchPreviewOf(map: KingdomMap, memberId: string, now: Date, order?: MarchOrder): KingdomMap[] {
  const marchingMap = copyWhereOnlyMemberMoves(map, memberId);
  if (order) marchingMap.setPlan(memberId, order.audience, planWithoutAttacks(map.planAfterMarch(memberId, order)));
  const nextHour = nextHourAfter(now.getTime());
  return Array.from({ length: previewHourCount }, (_, hoursLater) => {
    new HourMarch(marchingMap, nextHour + hoursLater).run();
    return copyOf(marchingMap);
  });
}
