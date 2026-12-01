export interface ServiceLocation {
  slug: string;
  name: string;
  district: string;
  image?: string;
  intro: string;
  metaDescription: string;
  seoTitle?: string;
  localContext: string;
  buyingNotes: string[];
  nearbyAreas: string[];
  propertySlugs: string[];
}

export const SERVICE_LOCATIONS: ServiceLocation[] = [
  {
    slug: "salem",
    name: "Salem",
    district: "Salem",
    intro:
      "SMA Real Estate & Builders publishes official plot listings in Salem district, including PRESTIGE GARDEN in Karipatti and K.M.B GARDEN in Omalur. Inspect the original layout drawings and enquire about current availability.",
    metaDescription:
      "SMA publishes official plots in Karipatti and Omalur, Salem district. Inspect the layout drawings and ask about current availability.",
    localContext:
      "Salem district includes Salem city and nearby localities such as Karipatti and Omalur. Our published plots are outside the city core, so confirm the exact address, layout and road access before shortlisting.",
    buyingNotes: [
      "Ask for the original layout drawing and identify the exact plot number.",
      "Confirm road frontage and whether the plot suits your planned use.",
      "Request the latest availability and document list before making a payment.",
    ],
    nearbyAreas: [],
    propertySlugs: ["prestige-garden", "kmb-garden"],
  },
  {
    slug: "ulundurpet",
    name: "Ulundurpet",
    district: "Kallakurichi",
    image: "/locations/ulundurpet.jpg",
    intro:
      "SMA Real Estate & Builders helps buyers enquire about plots in Ulundurpet, Tamil Nadu. No current official SMA listing is published for Ulundurpet itself, but our team can discuss options across Kallakurichi and nearby Villupuram district.",
    metaDescription:
      "SMA has no official plot listed in Ulundurpet, Kallakurichi district. Ask about plot enquiries in nearby Villupuram and Vikravandi.",
    seoTitle: "Property in Ulundurpet | SMA Real Estate & Builders",
    localContext:
      "Ulundurpet is in Kallakurichi district. Buyers comparing it with Villupuram and Vikravandi should first fix the exact village, then verify survey numbers, layout approval and site access.",
    buyingNotes: [
      "Confirm whether the site is in Kallakurichi or nearby Villupuram district.",
      "Check the survey number, patta and layout approval together.",
      "Ask about road access and the current availability of utilities.",
    ],
    nearbyAreas: ["villupuram", "vikravandi"],
    propertySlugs: [],
  },
  {
    slug: "villupuram",
    name: "Villupuram",
    district: "Villupuram",
    intro:
      "SMA Real Estate & Builders publishes official plotted developments around Villupuram, Tamil Nadu. KURUNJI GARDEN in Narasinganur and S.M.A GARDEN near Orathur Koot Road have original layout drawings available to inspect.",
    metaDescription:
      "SMA publishes official plots at Narasinganur and Orathur Koot Road in Villupuram district. Inspect the layout drawings and enquire.",
    localContext:
      "Villupuram district includes the town and surrounding village locations. SMA listings at Narasinganur and near Orathur Koot Road should be reviewed by exact plot location rather than by town name alone.",
    buyingNotes: [
      "Compare Narasinganur and Orathur Koot Road plots by exact location, not just district name.",
      "Inspect the original layout drawing and plot dimensions.",
      "Ask which approvals and documents are available for the specific plot.",
    ],
    nearbyAreas: ["vikravandi", "ulundurpet"],
    propertySlugs: ["kurunji-garden", "sma-garden"],
  },
  {
    slug: "vikravandi",
    name: "Vikravandi",
    district: "Villupuram",
    image: "/locations/vikravandi.jpg",
    intro:
      "SMA Real Estate & Builders helps buyers enquire about plots in Vikravandi, Tamil Nadu. We do not currently publish an official property in Vikravandi, but our team can help compare options across Villupuram district.",
    metaDescription:
      "SMA has no official plot listed in Vikravandi, Villupuram district. Ask about plot enquiries in Villupuram town and nearby Ulundurpet.",
    seoTitle: "Property in Vikravandi | SMA Real Estate & Builders",
    localContext:
      "Vikravandi is a taluk in Villupuram district. Buyers often compare it with Villupuram town and Ulundurpet; document status and the exact village boundary are the first checks.",
    buyingNotes: [
      "Confirm the village and taluk details before shortlisting a plot.",
      "Check the layout plan, boundaries and road access in person.",
      "Ask our team whether any current SMA option better matches your budget and timeline.",
    ],
    nearbyAreas: ["villupuram", "ulundurpet"],
    propertySlugs: [],
  },
  {
    slug: "acharapakam",
    name: "Acharapakam",
    district: "Chengalpattu",
    image: "/locations/acharapakam.jpg",
    intro:
      "SMA Real Estate & Builders helps buyers enquire about plots in Acharapakam, Tamil Nadu. We do not currently publish an official property here, but our team can discuss plot options across Chengalpattu district.",
    metaDescription:
      "SMA has no official plot listed in Acharapakam, Chengalpattu district. Ask about plot enquiries around Madurantakam and Melmaruvathur.",
    seoTitle: "Property in Acharapakam | SMA Real Estate & Builders",
    localContext:
      "Acharapakam is in Chengalpattu district, alongside Madurantakam and Melmaruvathur. For plots in developing village areas, confirm land-use classification, layout approval and revenue records before payment.",
    buyingNotes: [
      "Verify the exact revenue village and district records for the plot.",
      "Check whether the layout has the required approvals.",
      "Confirm site access, boundaries and any development conditions before booking.",
    ],
    nearbyAreas: ["madurantakam", "melmaruvathur"],
    propertySlugs: [],
  },
  {
    slug: "melmaruvathur",
    name: "Melmaruvathur",
    district: "Chengalpattu",
    image: "/locations/melmaruvathur.jpg",
    intro:
      "SMA Real Estate & Builders helps buyers enquire about plots in Melmaruvathur, Tamil Nadu. We do not currently publish an official property here, but our team can share available options in Chengalpattu district.",
    metaDescription:
      "SMA has no official plot listed in Melmaruvathur, Chengalpattu district. Ask about nearby plot enquiries and site visit details.",
    seoTitle: "Property in Melmaruvathur | SMA Real Estate & Builders",
    localContext:
      "Melmaruvathur is in Chengalpattu district. Enquiries here should start with the exact plot location, as nearby villages may fall under different local records and approval routes.",
    buyingNotes: [
      "Confirm the plot's revenue village, since nearby addresses may use different records.",
      "Ask for the current layout drawing and approval details.",
      "Check access, drainage and utility availability during the site visit.",
    ],
    nearbyAreas: ["acharapakam", "madurantakam"],
    propertySlugs: [],
  },
  {
    slug: "madurantakam",
    name: "Madurantakam",
    district: "Chengalpattu",
    image: "/locations/madurantakam.jpg",
    intro:
      "SMA Real Estate & Builders helps buyers enquire about plots in Madurantakam, Tamil Nadu. We do not currently publish an official property here, but our team can discuss available options in Chengalpattu district.",
    metaDescription:
      "SMA has no official plot listed in Madurantakam, Chengalpattu district. Ask about plot enquiries around Acharapakam and Melmaruvathur.",
    seoTitle: "Property in Madurantakam | SMA Real Estate & Builders",
    localContext:
      "Madurantakam is in Chengalpattu district and is often compared with Acharapakam and Melmaruvathur. Check whether the land is inside an approved layout and whether the access road is clearly recorded.",
    buyingNotes: [
      "Ask whether the plot is inside an approved layout or a standalone land parcel.",
      "Verify boundaries, road access and drainage during a site visit.",
      "Confirm which documents and approvals will be shared before booking.",
    ],
    nearbyAreas: ["melmaruvathur", "acharapakam"],
    propertySlugs: [],
  },
  {
    slug: "kanchipuram",
    name: "Kanchipuram",
    district: "Kanchipuram",
    image: "/locations/kanchipuram.jpg",
    intro:
      "SMA Real Estate & Builders helps buyers enquire about plots in Kanchipuram, Tamil Nadu. We do not currently publish an official property here, but our team can share available options across Kanchipuram district.",
    metaDescription:
      "SMA has no official plot listed in Kanchipuram district. Ask our team about plot enquiries in the town and nearby areas.",
    seoTitle: "Property in Kanchipuram | SMA Real Estate & Builders",
    localContext:
      "Kanchipuram district includes established town areas and surrounding plotted developments. Buyers should confirm whether a site is within town limits, a panchayat area or an approved layout before proceeding.",
    buyingNotes: [
      "Confirm whether the site is inside municipal, panchayat or layout jurisdiction.",
      "Ask for the layout drawing, plot number and latest approval records.",
      "Check road width and neighbouring land use during a site visit.",
    ],
    nearbyAreas: ["vandavasi", "madurantakam"],
    propertySlugs: [],
  },
  {
    slug: "vandavasi",
    name: "Vandavasi",
    district: "Tiruvannamalai",
    image: "/locations/vandavasi.jpg",
    intro:
      "SMA Real Estate & Builders helps buyers enquire about plots in Vandavasi, Tamil Nadu. We do not currently publish an official property here, but our team can discuss options across Tiruvannamalai district and nearby locations.",
    metaDescription:
      "SMA has no official plot listed in Vandavasi, Tiruvannamalai district. Ask about nearby plot enquiries and site visit details.",
    seoTitle: "Property in Vandavasi | SMA Real Estate & Builders",
    localContext:
      "Vandavasi is in Tiruvannamalai district. Buyers comparing it with Kanchipuram or Chengalpattu locations should check district-specific land records, exact village details and site access.",
    buyingNotes: [
      "Confirm Tiruvannamalai district land records for the exact survey number.",
      "Ask for the layout plan and available approval documents.",
      "Compare road access and plot shape before deciding between nearby towns.",
    ],
    nearbyAreas: ["kanchipuram", "melmaruvathur"],
    propertySlugs: [],
  },
];

export function getServiceLocation(slug: string): ServiceLocation | undefined {
  return SERVICE_LOCATIONS.find((location) => location.slug === slug);
}
