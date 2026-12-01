import { createServer } from "node:http";
import { OFFICIAL_PROPERTIES } from "./official-properties.mjs";

const port = Number(process.env.E2E_MOCK_API_PORT ?? 4100);
const host = "127.0.0.1";
const publicPrefix = "/api/v1/public";

function sendJson(response, status, body) {
  response.writeHead(status, {
    "Access-Control-Allow-Origin": "*",
    "Content-Type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(body));
}

function textMatches(value, query) {
  return typeof value === "string" && value.toLowerCase().includes(query);
}

function propertyMatches(property, params) {
  const query = params.get("q")?.trim().toLowerCase();
  if (query) {
    const haystack = [
      property.title,
      property.description,
      property.location.address,
      property.location.shortLocation,
      property.location.area,
      property.location.city,
      property.location.district,
      property.location.state,
    ];
    if (!haystack.some((value) => textMatches(value, query))) return false;
  }

  const category = params.get("category");
  if (category && property.category !== category) return false;

  const categories = params.getAll("categories");
  if (categories.length > 0 && !categories.includes(property.category)) return false;

  const listingType = params.get("listingType");
  if (listingType && property.listingType !== listingType) return false;

  const city = params.get("city");
  if (city && property.location.city.toLowerCase() !== city.toLowerCase()) return false;

  const district = params.get("district");
  if (district && property.location.district.toLowerCase() !== district.toLowerCase()) return false;

  const area = params.get("area");
  if (area && property.location.area.toLowerCase() !== area.toLowerCase()) return false;

  const featured = params.get("featured");
  if (featured && String(property.featured) !== featured) return false;

  const verified = params.get("verified");
  if (verified && String(property.verified) !== verified) return false;

  return true;
}

function listProperties(searchParams) {
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const limit = Math.max(1, Number(searchParams.get("limit") ?? 9));
  const items = OFFICIAL_PROPERTIES.filter((property) =>
    propertyMatches(property, searchParams),
  );
  const start = (page - 1) * limit;
  const pageItems = items.slice(start, start + limit);

  return {
    success: true,
    data: { items: pageItems },
    pagination: {
      total: items.length,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(items.length / limit)),
    },
  };
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://${request.headers.host ?? host}`);

  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "Access-Control-Allow-Headers": "Content-Type, Accept",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Origin": "*",
    });
    response.end();
    return;
  }

  if (request.method !== "GET") {
    sendJson(response, 405, { success: false, error: { code: "METHOD_NOT_ALLOWED" } });
    return;
  }

  if (url.pathname === `${publicPrefix}/properties`) {
    sendJson(response, 200, listProperties(url.searchParams));
    return;
  }

  if (url.pathname.startsWith(`${publicPrefix}/properties/`)) {
    const slug = decodeURIComponent(url.pathname.slice(`${publicPrefix}/properties/`.length));
    const property = OFFICIAL_PROPERTIES.find((item) => item.slug === slug);
    if (!property) {
      sendJson(response, 404, { success: false, error: { code: "NOT_FOUND" } });
      return;
    }
    sendJson(response, 200, { success: true, data: property });
    return;
  }

  sendJson(response, 404, { success: false, error: { code: "NOT_FOUND" } });
});

server.listen(port, host, () => {
  console.log(`E2E mock property API listening on http://${host}:${port}`);
});

function shutdown() {
  server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
