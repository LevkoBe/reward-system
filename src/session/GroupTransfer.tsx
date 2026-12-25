import { TransferDialog, TransferShortcuts, useLookPart, type TransferMode } from "@levkobe/c7one-dev";
import type { Member } from "../data/data";
import { useGroupTransferParts } from "../transfer/transfer";
import { useLookTitles } from "./useLookTitles";
import { useGroups } from "./useGroups";

function useGroupFileName(): string {
  return useGroups().currentGroup?.name || "reward-system";
}

interface GroupTransferDialogProps {
  member: Member;
  mode: TransferMode | undefined;
  onClose: () => void;
}

export function GroupTransferDialog({ member, mode, onClose }: GroupTransferDialogProps) {
  return <TransferDialog mode={mode} parts={useGroupTransferParts(member)} fileName={useGroupFileName()} onClose={onClose} />;
}

export function GroupTransferShortcuts({ member }: { member: Member }) {
  const parts = [...useGroupTransferParts(member), useLookPart(useLookTitles())];
  return <TransferShortcuts parts={parts} fileName={useGroupFileName()} />;
}
