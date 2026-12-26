import type { Request, RequestHandler } from "express";
import { Router } from "express";
import { getRequestMetadata, parseSchema } from "../../http/request.js";
import { authenticate, requireRoles } from "../../middleware/auth.js";
import {
  addCartItemSchema,
  cartItemIdSchema,
  checkoutSchema,
  idempotencyKeySchema,
  updateCartItemSchema,
  vendorIdSchema,
} from "../../../schemas/cart.schemas.js";
import type { CartService } from "./cart.service.js";

function vendorId(request: Request): string {
  return parseSchema(vendorIdSchema.safeParse(request.params.vendorId));
}

function idempotencyKey(request: Request): string {
  return parseSchema(
    idempotencyKeySchema.safeParse(request.get("Idempotency-Key")),
  );
}

export function createCartRouter(
  cartService: CartService,
  authenticateMiddleware: RequestHandler = authenticate,
): Router {
  const router = Router();
  const customerAccess = [authenticateMiddleware, requireRoles("CUSTOMER")];

  router.get("/:vendorId", ...customerAccess, async (request, response) => {
    const cart = await cartService.getCart(request.auth!.id, vendorId(request));
    response.status(200).json({ data: cart });
  });

  router.post(
    "/:vendorId/items",
    ...customerAccess,
    async (request, response) => {
      const cart = await cartService.addItem(
        request.auth!.id,
        vendorId(request),
        parseSchema(addCartItemSchema.safeParse(request.body)),
      );
      response.status(201).json({ data: cart });
    },
  );

  router.patch(
    "/:vendorId/items/:cartItemId",
    ...customerAccess,
    async (request, response) => {
      const cart = await cartService.updateItem(
        request.auth!.id,
        vendorId(request),
        parseSchema(cartItemIdSchema.safeParse(request.params.cartItemId)),
        parseSchema(updateCartItemSchema.safeParse(request.body)),
      );
      response.status(200).json({ data: cart });
    },
  );

  router.delete(
    "/:vendorId/items/:cartItemId",
    ...customerAccess,
    async (request, response) => {
      await cartService.removeItem(
        request.auth!.id,
        vendorId(request),
        parseSchema(cartItemIdSchema.safeParse(request.params.cartItemId)),
      );
      response.status(204).send();
    },
  );

  return router;
}

export function createCheckoutRouter(
  cartService: CartService,
  authenticateMiddleware: RequestHandler = authenticate,
): Router {
  const router = Router();
  router.post(
    "/",
    authenticateMiddleware,
    requireRoles("CUSTOMER"),
    async (request, response) => {
      const result = await cartService.checkout(
        request.auth!.id,
        parseSchema(checkoutSchema.safeParse(request.body)),
        idempotencyKey(request),
        getRequestMetadata(request),
      );
      response.status(result.replayed ? 200 : 201).json({ data: result });
    },
  );
  return router;
}
