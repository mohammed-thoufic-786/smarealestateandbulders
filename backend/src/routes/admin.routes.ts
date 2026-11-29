import { Router } from "express";
import { getAdminDashboard } from "../controllers/admin-dashboard.controller";
import {
  archiveAdminProperty,
  createAdminProperty,
  getAdminProperty,
  listAdminProperties,
  updateAdminProperty,
} from "../controllers/admin-property.controller";
import {
  getAdminEnquiry,
  getAdminSiteVisit,
  listAdminEnquiries,
  listAdminSiteVisits,
  updateAdminEnquiry,
  getAdminLead,
  listAdminLeads,
  updateAdminLead,
  updateAdminSiteVisit,
} from "../controllers/admin-records.controller";
import {
  createAdminUploadSignature,
  deleteAdminUpload,
  listAdminUploads,
} from "../controllers/admin-upload.controller";
import { requireAuth, requireRole } from "../middleware/auth";
import { validateObjectId } from "../middleware/object-id";

export const adminRouter = Router();

const writeRoles = requireRole("SUPER_ADMIN", "ADMIN");

adminRouter.use(requireAuth);

adminRouter.get("/dashboard", getAdminDashboard);

adminRouter.get("/properties", listAdminProperties);
adminRouter.get("/properties/:id", validateObjectId(), getAdminProperty);
adminRouter.post("/properties", writeRoles, createAdminProperty);
adminRouter.patch("/properties/:id", validateObjectId(), writeRoles, updateAdminProperty);
adminRouter.delete("/properties/:id", validateObjectId(), writeRoles, archiveAdminProperty);

adminRouter.get("/leads", listAdminLeads);
adminRouter.get("/leads/:id", validateObjectId(), getAdminLead);
adminRouter.patch("/leads/:id", validateObjectId(), writeRoles, updateAdminLead);

adminRouter.get("/enquiries", listAdminEnquiries);
adminRouter.get("/enquiries/:id", validateObjectId(), getAdminEnquiry);
adminRouter.patch("/enquiries/:id", validateObjectId(), writeRoles, updateAdminEnquiry);

adminRouter.get("/site-visits", listAdminSiteVisits);
adminRouter.get("/site-visits/:id", validateObjectId(), getAdminSiteVisit);
adminRouter.patch("/site-visits/:id", validateObjectId(), writeRoles, updateAdminSiteVisit);

adminRouter.get("/uploads", listAdminUploads);
adminRouter.post("/uploads/sign", writeRoles, createAdminUploadSignature);
adminRouter.delete("/uploads", writeRoles, deleteAdminUpload);
