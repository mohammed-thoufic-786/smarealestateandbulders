import {
  ActivityLogModel,
  EnquiryModel,
  LeadModel,
  PropertyModel,
  SiteVisitModel,
} from "../models";
import { serializeRecord } from "../utils/serialize";

export interface AdminDashboardSummary {
  properties: { total: number; published: number; draft: number; archived: number };
  enquiries: { total: number; new: number };
  leads: { total: number; new: number };
  siteVisits: { total: number; requested: number };
  recentActivity: Record<string, unknown>[];
}

export async function getDashboardSummary(): Promise<AdminDashboardSummary> {
  const [
    propertiesTotal,
    published,
    draft,
    archived,
    enquiriesTotal,
    newEnquiries,
    leadsTotal,
    newLeads,
    siteVisitsTotal,
    requestedSiteVisits,
    activity,
  ] = await Promise.all([
    PropertyModel.countDocuments({}).exec(),
    PropertyModel.countDocuments({ publicationStatus: "PUBLISHED" }).exec(),
    PropertyModel.countDocuments({ publicationStatus: "DRAFT" }).exec(),
    PropertyModel.countDocuments({ publicationStatus: "ARCHIVED" }).exec(),
    EnquiryModel.countDocuments({}).exec(),
    EnquiryModel.countDocuments({ enquiryStatus: "NEW" }).exec(),
    LeadModel.countDocuments({}).exec(),
    LeadModel.countDocuments({ status: "NEW" }).exec(),
    SiteVisitModel.countDocuments({}).exec(),
    SiteVisitModel.countDocuments({ status: "REQUESTED" }).exec(),
    ActivityLogModel.find({}).sort({ createdAt: -1 }).limit(5).lean().exec(),
  ]);

  return {
    properties: { total: propertiesTotal, published, draft, archived },
    enquiries: { total: enquiriesTotal, new: newEnquiries },
    leads: { total: leadsTotal, new: newLeads },
    siteVisits: { total: siteVisitsTotal, requested: requestedSiteVisits },
    recentActivity: activity.map((entry) => serializeRecord(entry)),
  };
}
