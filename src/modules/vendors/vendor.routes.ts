import type { Request, RequestHandler } from "express";
import { Router } from "express";
import { prisma } from "../../db.js";
import { getRequestMetadata, parseSchema } from "../../http/request.js";
import { authenticate, requireRoles } from "../../middleware/auth.js";
import { requireVendorAccess } from "../../middleware/vendor-access.js";
import {
  categoryIdSchema,
  createCategorySchema,
  createMenuItemSchema,
  createVendorSchema,
  menuItemIdSchema,
  updateCategorySchema,
  updateMenuItemSchema,
  updateVendorSchema,
  vendorIdSchema,
  vendorListQuerySchema,
} from "../../../schemas/vendor.schemas.js";
import type { VendorService } from "./vendor.service.js";

function vendorId(request: Request): string {
  return parseSchema(vendorIdSchema.safeParse(request.params.vendorId));
}

export function createVendorRouter(
  vendorService: VendorService,
  authenticateMiddleware: RequestHandler = authenticate,
): Router {
  const router = Router();
  const vendorManagement = [
    authenticateMiddleware,
    requireRoles("ADMIN", "VENDOR"),
    requireVendorAccess(prisma),
  ];

  router.get("/", async (request, response) => {
    const query = parseSchema(vendorListQuerySchema.safeParse(request.query));
    const result = await vendorService.listPublicVendors(query);
    response.status(200).json({ data: result });
  });

  router.post(
    "/",
    authenticateMiddleware,
    requireRoles("ADMIN"),
    async (request, response) => {
      const input = parseSchema(createVendorSchema.safeParse(request.body));
      const vendor = await vendorService.createVendor(
        request.auth!.id,
        input,
        getRequestMetadata(request),
      );
      response.status(201).json({ data: { vendor } });
    },
  );

  router.get("/:vendorId/menu", async (request, response) => {
    const result = await vendorService.getPublicMenu(vendorId(request));
    response.status(200).json({ data: result });
  });

  router.get("/:vendorId", async (request, response) => {
    const vendor = await vendorService.getPublicVendor(vendorId(request));
    response.status(200).json({ data: { vendor } });
  });

  router.patch(
    "/:vendorId",
    authenticateMiddleware,
    requireRoles("ADMIN"),
    async (request, response) => {
      const input = parseSchema(updateVendorSchema.safeParse(request.body));
      const vendor = await vendorService.updateVendor(
        request.auth!.id,
        vendorId(request),
        input,
        getRequestMetadata(request),
      );
      response.status(200).json({ data: { vendor } });
    },
  );

  router.post(
    "/:vendorId/categories",
    ...vendorManagement,
    async (request, response) => {
      const category = await vendorService.createCategory(
        request.auth!.id,
        vendorId(request),
        parseSchema(createCategorySchema.safeParse(request.body)),
        getRequestMetadata(request),
      );
      response.status(201).json({ data: { category } });
    },
  );

  router.patch(
    "/:vendorId/categories/:categoryId",
    ...vendorManagement,
    async (request, response) => {
      const category = await vendorService.updateCategory(
        request.auth!.id,
        vendorId(request),
        parseSchema(categoryIdSchema.safeParse(request.params.categoryId)),
        parseSchema(updateCategorySchema.safeParse(request.body)),
        getRequestMetadata(request),
      );
      response.status(200).json({ data: { category } });
    },
  );

  router.post(
    "/:vendorId/menu-items",
    ...vendorManagement,
    async (request, response) => {
      const menuItem = await vendorService.createMenuItem(
        request.auth!.id,
        vendorId(request),
        parseSchema(createMenuItemSchema.safeParse(request.body)),
        getRequestMetadata(request),
      );
      response.status(201).json({ data: { menuItem } });
    },
  );

  router.patch(
    "/:vendorId/menu-items/:menuItemId",
    ...vendorManagement,
    async (request, response) => {
      const menuItem = await vendorService.updateMenuItem(
        request.auth!.id,
        vendorId(request),
        parseSchema(menuItemIdSchema.safeParse(request.params.menuItemId)),
        parseSchema(updateMenuItemSchema.safeParse(request.body)),
        getRequestMetadata(request),
      );
      response.status(200).json({ data: { menuItem } });
    },
  );

  return router;
}
