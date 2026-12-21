import compression from "compression";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import executionRoutes from "./routes/executionRoutes";
import { executionReadiness } from "./services/readinessService";
import { executionAvailable } from "./services/executionPolicy";
import { isSupportedLanguage } from "./types/execution";
import {
  getRuntimeManagerSnapshot,
  primeRuntimeManagerSnapshot,
} from "./services/runtimeManagerService";

const app = express();
if (executionAvailable() && env.executorMode === "local") primeRuntimeManagerSnapshot();

const isOriginAllowed = (origin?: string) =>
  !origin ||
  (!env.isProduction && env.frontendOrigins.length === 0 && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) ||
  env.frontendOrigins.includes(origin);

const corsOptions: cors.CorsOptions = {
  origin(origin, callback) {
    if (isOriginAllowed(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error("Origin not allowed by CORS."));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
};

const executeLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  limit: env.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, response) => {
    response.setHeader("Retry-After", Math.ceil(env.rateLimitWindowMs / 1000));
    response.status(429).json({
      message: "Too many execution requests. Please wait before trying again.",
    });
  },
  message: {
    message: "Too many execution requests. Please wait a moment and try again.",
  },
});

app.disable("x-powered-by");
app.set("trust proxy", env.trustProxy);
app.use(
  pinoHttp({
    redact: ["req.headers.authorization", "req.headers.cookie", "req.headers.x-executor-token", "req.headers.referer"],
    level: env.logLevel,
    quietReqLogger: !env.isProduction,
  }),
);

app.use((request, response, next) => {
  const requestId = String(request.id);
  response.setHeader("X-Request-ID", requestId);
  next();
});
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  }),
);
app.options("{*path}", cors(corsOptions));
app.use(cors(corsOptions));
app.use(compression());
app.use(express.json({ limit: env.bodyLimit }));

app.get("/health", async (_request, response, next) => {
  try {
    const runtimeManager = env.executorMode === "remote" || !executionAvailable() ? null : await getRuntimeManagerSnapshot();

    response.json({
      status: "ok",
      service: "api",
      executorMode: env.executorMode,
      executionProvider: env.executionProvider,
      executionEnabled: executionAvailable(),
      runtimeManager,
    });
  } catch (error) {
    next(error);
  }
});

app.get("/live", (_request, response) => {
  response.json({ status: "ok", service: "api" });
});

app.get("/ready", async (request, response) => {
  const language = request.query.language;
  if (language !== undefined && (typeof language !== "string" || !isSupportedLanguage(language))) {
    return response.status(400).json({ message: "Unsupported language." });
  }
  const readiness = await executionReadiness(language);
  response.setHeader("Cache-Control", "no-store");
  return response.status(readiness.status === "ready" ? 200 : 503).json(readiness);
});

app.get("/runtimes", async (request, response, next) => {
  try {
    const refreshRequested =
      request.query.refresh === "1" || request.query.refresh === "true";
    const runtimeManager = await getRuntimeManagerSnapshot({
      refresh: refreshRequested,
    });

    response.json(runtimeManager);
  } catch (error) {
    next(error);
  }
});

app.use("/execute", executeLimiter);
app.use(executionRoutes);

app.use(
  (
    error: Error & { status?: number; type?: string; statusCode?: number },
    _request: express.Request,
    response: express.Response,
    next: express.NextFunction,
  ) => {
    if (response.headersSent) {
      next(error);
      return;
    }

    if (error.message.includes("Origin not allowed by CORS")) {
      response.status(403).json({ message: error.message });
      return;
    }

    const statusCode =
      error.type === "entity.too.large" || error.statusCode === 413
        ? 413
        : error instanceof SyntaxError
          ? 400
          : error.status && error.status >= 400 && error.status < 500
            ? error.status
            : 500;

    response.status(statusCode).json({
      message:
        statusCode === 413
          ? "Request body is too large."
          : statusCode === 400
            ? "Request body must be valid JSON."
            : env.isProduction
              ? "Internal server error."
              : error.message,
    });
  },
);

app.use((_request, response) => {
  response.status(404).json({ message: "Route not found." });
});

export default app;
