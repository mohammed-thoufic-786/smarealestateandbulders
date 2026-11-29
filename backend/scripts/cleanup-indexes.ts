import {
  disconnectDatabase,
  initializeDatabase,
} from "../src/config/database";
import {
  ActivityLogModel,
  EnquiryModel,
  LeadModel,
  LocationModel,
  PropertyModel,
  SiteVisitModel,
  UserModel,
} from "../src/models";

const keep = [
  {
    model: UserModel,
    collection: "users",
    indexes: new Set(["_id_", "email_1"]),
  },
  {
    model: PropertyModel,
    collection: "properties",
    indexes: new Set([
      "_id_",
      "slug_1",
      "property_text_search",
      "property_public_listing",
      "property_public_price",
      "property_public_featured_recent_v2",
    ]),
  },
  {
    model: EnquiryModel,
    collection: "enquiries",
    indexes: new Set([
      "_id_",
      "enquiry_status_created",
      "enquiry_assignee_status",
      "enquiry_property_created",
      "enquiry_source_key",
      "enquiry_dedupe_key",
    ]),
  },
  {
    model: LeadModel,
    collection: "leads",
    indexes: new Set(["_id_", "lead_status_created", "lead_assignee_status"]),
  },
  {
    model: SiteVisitModel,
    collection: "site_visits",
    indexes: new Set([
      "_id_",
      "site_visit_status_created",
      "site_visit_assignee_status",
      "site_visit_property_created",
      "site_visit_source_key",
      "site_visit_dedupe_key",
    ]),
  },
  {
    model: LocationModel,
    collection: "locations",
    indexes: new Set(["_id_", "slug_1"]),
  },
  {
    model: ActivityLogModel,
    collection: "activity_logs",
    indexes: new Set(["_id_", "activity_created"]),
  },
];

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply") && process.env.ALLOW_INDEX_CLEANUP === "true";

  await initializeDatabase();

  for (const target of keep) {
    const indexes = await target.model.collection.indexes();
    const stale = indexes.filter(
      (index) => Boolean(index.name) && !target.indexes.has(index.name as string),
    );

    for (const index of stale) {
      const name = index.name as string;
      if (apply) {
        await target.model.collection.dropIndex(name);
      }
      console.log(`${apply ? "DROPPED" : "STALE"} ${target.collection}.${name}`);
    }
  }

  console.log(JSON.stringify({ apply, collections: keep.length }));
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  })
  .finally(() => {
    void disconnectDatabase();
  });
