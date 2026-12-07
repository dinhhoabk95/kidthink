// route-validation: exempt — Better Auth internal endpoint schema validation
import { defineEventHandler } from "h3";
import {
  getManagerAuth,
  toSanitizedBetterAuthRequest,
} from "#server/utils/better-auth";

export default defineEventHandler((event) =>
  getManagerAuth().handler(toSanitizedBetterAuthRequest(event))
);
