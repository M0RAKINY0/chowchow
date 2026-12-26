import type { Request, RequestHandler } from "express";
import { Router } from "express";
import { prisma } from "../../db.js";
import { getRequestMetadata, parseSchema } from "../../http/request.js";
import { authenticate, requireRoles } from "../../middleware/auth.js";
import { requireVendorAccess } from "../../middleware/vendor-access.js";
import {
  cancelOrderSchema,
  orderIdSchema,
  orderListQuerySchema,
  updateOrderStatusSchema,
} from "../../../schemas/order.schemas.js";
import type { OrderService } from "./order.service.js";

function orderId(request: Request): string {
  return parseSchema(orderIdSchema.safeParse(request.params.orderId));
}

export function createOrderRouter(
  orderService: OrderService,
  authenticateMiddleware: RequestHandler = authenticate,
): Router {
  const router = Router();
  const orderAccess = [
    authenticateMiddleware,
    requireRoles("CUSTOMER", "VENDOR", "ADMIN"),
  ];

  router.get("/", ...orderAccess, async (request, response) => {
    const result = await orderService.listOrders(
      { id: request.auth!.id, role: request.auth!.role },
      parseSchema(orderListQuerySchema.safeParse(request.query)),
    );
    response.status(200).json({ data: result });
  });

  router.get("/:orderId", ...orderAccess, async (request, response) => {
    const result = await orderService.getOrder(orderId(request), {
      id: request.auth!.id,
      role: request.auth!.role,
    });
    response.status(200).json({ data: result });
  });

  router.patch(
    "/:orderId/status",
    ...orderAccess,
    async (request, response) => {
      const result = await orderService.updateStatus(
        orderId(request),
        { id: request.auth!.id, role: request.auth!.role },
        parseSchema(updateOrderStatusSchema.safeParse(request.body)),
        getRequestMetadata(request),
      );
      response.status(200).json({ data: result });
    },
  );

  router.post("/:orderId/cancel", ...orderAccess, async (request, response) => {
    const cancellation = parseSchema(cancelOrderSchema.safeParse(request.body));
    const result = await orderService.updateStatus(
      orderId(request),
      { id: request.auth!.id, role: request.auth!.role },
      { status: "CANCELLED", note: cancellation.note },
      getRequestMetadata(request),
    );
    response.status(200).json({ data: result });
  });

  return router;
}

export function createVendorOrderRouter(
  orderService: OrderService,
  authenticateMiddleware: RequestHandler = authenticate,
): Router {
  const router = Router();
  router.get(
    "/:vendorId/orders",
    authenticateMiddleware,
    requireRoles("VENDOR", "ADMIN"),
    requireVendorAccess(prisma),
    async (request, response) => {
      const vendorId = request.params.vendorId;
      const query = parseSchema(
        orderListQuerySchema.safeParse({ ...request.query, vendorId }),
      );
      const result = await orderService.listOrders(
        { id: request.auth!.id, role: request.auth!.role },
        query,
      );
      response.status(200).json({ data: result });
    },
  );
  return router;
}
