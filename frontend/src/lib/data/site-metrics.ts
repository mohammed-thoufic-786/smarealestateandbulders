import { SERVICE_LOCATIONS } from "./locations";

export const LOCATIONS_SERVED = SERVICE_LOCATIONS.length;
export const PROJECTS_PUBLISHED = new Set(
  SERVICE_LOCATIONS.flatMap((location) => location.propertySlugs),
).size;
export const DISTRICTS_COVERED = new Set(SERVICE_LOCATIONS.map((location) => location.district)).size;
