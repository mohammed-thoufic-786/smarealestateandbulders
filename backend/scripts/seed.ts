import "../src/config/env";
import { initializeDatabase, disconnectDatabase } from "../src/config/database";
import { PropertyModel } from "../src/models";
import { OFFICIAL_PROPERTIES } from "./official-properties";

function mapPropertyType(category: string): "PLOT" | "VILLA" | "HOUSE" | "APARTMENT" | "COMMERCIAL" | "LAND" {
  if (category.includes("plot")) return "PLOT";
  if (category.includes("villa")) return "VILLA";
  if (category.includes("house")) return "HOUSE";
  if (category.includes("apartment")) return "APARTMENT";
  if (category.includes("commercial") || category.includes("office") || category.includes("shop")) return "COMMERCIAL";
  return "LAND";
}

function mapAvailability(status: string): "AVAILABLE" | "SOLD" | "RENTED" | "RESERVED" | "UNAVAILABLE" {
  if (status === "sold") return "SOLD";
  if (status === "rented") return "RENTED";
  if (status === "reserved") return "RESERVED";
  if (status === "draft") return "UNAVAILABLE";
  return "AVAILABLE";
}

function mapPriceUnit(unit?: string): "TOTAL" | "PER_SQFT" | "PER_MONTH" {
  if (unit === "per_sqft") return "PER_SQFT";
  if (unit === "per_month") return "PER_MONTH";
  return "TOTAL";
}

async function main(): Promise<void> {
  const connection = await initializeDatabase();
  if (!connection) {
    throw new Error("MONGODB_URI is required to seed the backend database");
  }

  let inserted = 0;
  let alreadyPresent = 0;

  for (const property of OFFICIAL_PROPERTIES) {
    const document = {
      title: property.title,
      slug: property.slug,
      description: property.description,
      propertyType: mapPropertyType(property.category),
      listingType: property.listingType === "rent" ? "RENT" : "SALE",
      price: property.price,
      priceUnit: mapPriceUnit(property.priceUnit),
      location: property.location.area || property.location.shortLocation || property.location.address,
      shortLocation: property.location.shortLocation,
      district: property.location.district,
      pincode: property.location.pincode,
      city: property.location.city,
      state: property.location.state || "Tamil Nadu",
      address: property.location.address,
      latitude: property.location.coordinates?.lat,
      longitude: property.location.coordinates?.lng,
      landArea: property.specifications.plotArea,
      areaUnit: "SQFT",
      bedrooms: property.specifications.bedrooms,
      bathrooms: property.specifications.bathrooms,
      facing: property.specifications.facing?.toUpperCase(),
      amenities: property.amenities,
      images: property.images.map((image, index) => ({
        url: image.url,
        alt: image.alt,
        width: image.width,
        height: image.height,
        order: index,
        isFeatured: Boolean(image.isCover),
      })),
      featuredImage: property.images.find((image) => image.isCover)?.url ?? property.images[0]?.url,
      documents: property.documents,
      approvalNotes: property.approvalNotes,
      dtcpNumber: property.dtcpNumber,
      propertyStatus: mapAvailability("available"),
      publicationStatus: "PUBLISHED",
      featured: true,
    };

    const now = new Date();
    const result = await PropertyModel.updateOne(
      { slug: property.slug },
      { $setOnInsert: { ...document, createdAt: now, updatedAt: now } },
      { upsert: true, timestamps: false },
    );

    if (result.upsertedCount > 0) inserted += 1;
    else alreadyPresent += 1;
  }

  console.log(
    `[backend-seed] Inserted ${inserted} official properties; ${alreadyPresent} already present.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("[backend-seed] Failed:", error instanceof Error ? error.message : "Unknown error");
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
