import { useMemo, useState, type ReactNode } from "react";
import { LocalSource } from "@levkobe/c7one-dev/data";
import { GroupDataProvider } from "../data/data";
import { DeviceDataProvider, deviceSource, newGroupStorageKey, useDeviceStatus } from "./deviceData";
import { NewGroupForm } from "./NewGroupForm";
import { StartNewGroupContext } from "./sessionContext";
import { useGroups } from "./useGroups";

function GroupData({ storageKey, children }: { storageKey: string; children: ReactNode }) {
  const source = useMemo(() => new LocalSource(storageKey), [storageKey]);
  return <GroupDataProvider source={source}>{children}</GroupDataProvider>;
}

function CurrentGroupOrSetup({ loading, children }: { loading: ReactNode; children: ReactNode }) {
  const status = useDeviceStatus();
  const { groups, currentGroup } = useGroups();
  const [isAddingGroup, setIsAddingGroup] = useState(false);
  const [newStorageKey, setNewStorageKey] = useState(newGroupStorageKey);

  if (status === "syncing" && groups.length === 0) return loading;

  const isSettingUp = isAddingGroup || !currentGroup;
  const storageKey = isSettingUp ? newStorageKey : currentGroup.storageKey;
  const startNewGroup = () => {
    setNewStorageKey(newGroupStorageKey());
    setIsAddingGroup(true);
  };
  const closeSetup = () => setIsAddingGroup(false);

  return (
    <StartNewGroupContext.Provider value={startNewGroup}>
      <GroupData key={storageKey} storageKey={storageKey}>
        {isSettingUp ? (
          <NewGroupForm storageKey={storageKey} onCreated={closeSetup} onCancel={currentGroup && closeSetup} />
        ) : (
          children
        )}
      </GroupData>
    </StartNewGroupContext.Provider>
  );
}

export function GroupSession({ loading, children }: { loading: ReactNode; children: ReactNode }) {
  return (
    <DeviceDataProvider source={deviceSource}>
      <CurrentGroupOrSetup loading={loading}>{children}</CurrentGroupOrSetup>
    </DeviceDataProvider>
  );
}
