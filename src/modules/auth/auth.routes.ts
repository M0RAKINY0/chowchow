import { Router, type RequestHandler } from "express";
import rateLimit from "express-rate-limit";
import { getRequestMetadata, parseSchema } from "../../http/request.js";
import { authenticate } from "../../middleware/auth.js";
import {
  loginSchema,
  refreshSchema,
  registerSchema,
} from "../../../schemas/auth.schemas.js";
import type { AuthService } from "./auth.service.js";

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

function responseData(result: Awaited<ReturnType<AuthService["register"]>>) {
  return {
    user: result.user,
    accessToken: result.tokens.accessToken,
    refreshToken: result.tokens.refreshToken,
    accessTokenExpiresIn: result.tokens.accessTokenExpiresIn,
  };
}

export function createAuthRouter(
  authService: AuthService,
  authenticateMiddleware: RequestHandler = authenticate,
): Router {
  const router = Router();

  router.post("/register", authRateLimiter, async (request, response) => {
    const input = parseSchema(registerSchema.safeParse(request.body));
    const result = await authService.register(
      input,
      getRequestMetadata(request),
    );
    response.status(201).json({ data: responseData(result) });
  });

  router.post("/login", authRateLimiter, async (request, response) => {
    const input = parseSchema(loginSchema.safeParse(request.body));
    const result = await authService.login(input, getRequestMetadata(request));
    response.status(200).json({ data: responseData(result) });
  });

  router.post("/refresh", authRateLimiter, async (request, response) => {
    const input = parseSchema(refreshSchema.safeParse(request.body));
    const result = await authService.refresh(
      input,
      getRequestMetadata(request),
    );
    response.status(200).json({ data: responseData(result) });
  });

  router.post("/logout", authRateLimiter, async (request, response) => {
    const input = parseSchema(refreshSchema.safeParse(request.body));
    await authService.logout(input, getRequestMetadata(request));
    response.status(204).send();
  });

  router.get("/me", authenticateMiddleware, async (request, response) => {
    const user = await authService.getCurrentUser(request.auth!.id);
    response.status(200).json({ data: { user } });
  });

  return router;
}
