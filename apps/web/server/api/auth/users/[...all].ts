// route-validation: exempt — Better Auth internal endpoint schema validation
import { defineEventHandler } from "h3";
import {
  getUserAuth,
  toSanitizedBetterAuthRequest,
} from "#server/utils/better-auth";

export default defineEventHandler((event) =>
  getUserAuth().handler(toSanitizedBetterAuthRequest(event))
);
