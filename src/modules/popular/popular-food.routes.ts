import type { Request } from "express";
import { Router } from "express";
import { parseSchema } from "../../http/request.js";
import {
  popularFoodQuerySchema,
  popularVendorIdSchema,
} from "../../../schemas/popular.schemas.js";
import type { PopularFoodService } from "./popular-food.service.js";

function vendorId(request: Request): string {
  return parseSchema(popularVendorIdSchema.safeParse(request.params.vendorId));
}

export function createPopularFoodRouter(
  popularFoodService: PopularFoodService,
): Router {
  const router = Router();

  router.get("/:vendorId/popular-items", async (request, response) => {
    const query = parseSchema(popularFoodQuerySchema.safeParse(request.query));
    const result = await popularFoodService.listPopularItems(
      vendorId(request),
      query.limit,
    );
    response.status(200).json({ data: result });
  });

  return router;
}
