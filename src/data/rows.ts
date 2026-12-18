import type { NewRowOfTable, RowOfTable } from "@levkobe/c7one-dev/data";
import type { schema } from "./schema";

type AppSchema = typeof schema;
export type TableName = keyof AppSchema & string;
export type RowIn<Name extends TableName> = RowOfTable<AppSchema, Name>;
export type NewRowIn<Name extends TableName> = NewRowOfTable<AppSchema, Name>;

export type Member = RowIn<"members">;
export type Profile = RowIn<"profiles">;
export type Settings = RowIn<"settings">;
export type Category = RowIn<"categories">;
export type Deed = RowIn<"deeds">;
export type Claim = RowIn<"claims">;
export type Roll = RowIn<"rolls">;
export type StepTick = RowIn<"stepTicks">;
export type Submission = RowIn<"submissions">;
export type Review = RowIn<"reviews">;
export type LedgerEntry = RowIn<"ledger">;
export type Reward = RowIn<"rewards">;
export type Order = RowIn<"orders">;
export type Achievement = RowIn<"achievements">;
export type Idea = RowIn<"ideas">;
export type Offer = RowIn<"offers">;
export type Acceptance = RowIn<"acceptances">;
export type Publication = RowIn<"publications">;
export type Campaign = RowIn<"campaigns">;
export type SponsorReview = RowIn<"sponsorReviews">;
export type Exchange = RowIn<"exchanges">;
