import type { Member } from "../data/data";
import { isMentor } from "./Publications";

export function categoryOwnershipFor(member: Member): { ownerId?: string } {
  return isMentor(member) ? {} : { ownerId: member.id };
}

export function canChangeCategory(category: { ownerId?: string }, member: Member): boolean {
  return category.ownerId === undefined ? isMentor(member) : category.ownerId === member.id;
}
