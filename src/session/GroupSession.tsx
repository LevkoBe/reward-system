import { useEffect, useRef, useState, type ReactNode } from "react";
import { Toast, useHashRoute } from "@levkobe/c7one-dev";
import { SheetsSource } from "@levkobe/c7one-dev/data-sheets";
import { GroupDataProvider, useDataStatus } from "../data/data";
import { useI18n } from "../i18n/i18n";
import {
  DeviceDataProvider,
  deviceSource,
  newGroupStorageKey,
  useDeviceStatus,
  type GroupKind,
} from "./deviceData";
import { SheetsSourceContext, sourceOf, type GroupPlace } from "./groupSource";
import { NewGroupForm } from "./NewGroupForm";
import { StartNewGroupContext } from "./sessionContext";
import { useGroups } from "./useGroups";

const joinRoutePrefix = "join/";

function placeKeyOf({ kind, storageKey }: GroupPlace): string {
  return `${kind}:${storageKey}`;
}

function GroupData({
  place,
  children,
}: {
  place: GroupPlace;
  children: ReactNode;
}) {
  const [source] = useState(() => sourceOf(place));
  const sheetsSource = source instanceof SheetsSource ? source : undefined;
  return (
    <SheetsSourceContext.Provider value={sheetsSource}>
      <GroupDataProvider source={source}>{children}</GroupDataProvider>
    </SheetsSourceContext.Provider>
  );
}

function ForgetWhenMissing({ onForgotten }: { onForgotten: (groupName: string) => void }) {
  const status = useDataStatus();
  const { currentGroup, removeGroup } = useGroups();
  useEffect(() => {
    if (status !== "missing" || !currentGroup) return;
    removeGroup(currentGroup);
    onForgotten(currentGroup.name);
  }, [status, currentGroup]);
  return null;
}

function useJoinRoute(): void {
  const { t } = useI18n();
  const [routePath, navigate] = useHashRoute();
  const { groups, openGroup, addGroup } = useGroups();
  const status = useDeviceStatus();
  const joinedRoute = useRef<string>(undefined);

  useEffect(() => {
    if (
      status === "syncing" ||
      !routePath.startsWith(joinRoutePrefix) ||
      joinedRoute.current === routePath
    )
      return;
    joinedRoute.current = routePath;
    const sheetId = routePath.slice(joinRoutePrefix.length);
    const joined = groups.find((group) => group.sheetId === sheetId);
    if (joined) openGroup(joined.id);
    else
      addGroup({
        name: t("join.groupName"),
        kind: "shared",
        storageKey: newGroupStorageKey(),
        sheetId,
      });
    navigate("");
  }, [routePath, status, groups, openGroup, addGroup, navigate, t]);
}

function CurrentGroupOrSetup({
  loading,
  children,
}: {
  loading: ReactNode;
  children: ReactNode;
}) {
  const status = useDeviceStatus();
  const { groups, currentGroup } = useGroups();
  const { t } = useI18n();
  const [setup, setSetup] = useState<GroupPlace>();
  const [missingGroupName, setMissingGroupName] = useState<string>();
  const [firstSetup, setFirstSetup] = useState<GroupPlace>(() => ({
    kind: "local",
    storageKey: newGroupStorageKey(),
  }));
  useJoinRoute();

  if (status === "syncing" && groups.length === 0) return loading;

  const setupPlace = setup ?? (currentGroup ? undefined : firstSetup);
  const place = setupPlace ?? currentGroup!;
  const startNewGroup = (kind: GroupKind) =>
    setSetup({ kind, storageKey: newGroupStorageKey() });
  const changeSetupKind = (kind: GroupKind) => {
    if (setup) setSetup({ ...setup, kind });
    else setFirstSetup({ ...firstSetup, kind });
  };
  const closeSetup = () => setSetup(undefined);

  return (
    <StartNewGroupContext.Provider value={startNewGroup}>
      <GroupData key={placeKeyOf(place)} place={place}>
        {setupPlace ? (
          <NewGroupForm
            place={setupPlace}
            onKindChange={changeSetupKind}
            onCreated={closeSetup}
            onCancel={currentGroup && closeSetup}
          />
        ) : (
          <>
            <ForgetWhenMissing onForgotten={setMissingGroupName} />
            {children}
          </>
        )}
      </GroupData>
      <Toast
        variant="warning"
        open={missingGroupName !== undefined}
        onOpenChange={(open) => !open && setMissingGroupName(undefined)}
        title={t("group.missingTitle")}
        description={t("group.missing", { name: missingGroupName ?? "" })}
      />
    </StartNewGroupContext.Provider>
  );
}

export function GroupSession({
  loading,
  children,
}: {
  loading: ReactNode;
  children: ReactNode;
}) {
  return (
    <DeviceDataProvider source={deviceSource}>
      <CurrentGroupOrSetup loading={loading}>{children}</CurrentGroupOrSetup>
    </DeviceDataProvider>
  );
}
