import { defineEventHandler, setResponseHeader } from "h3";
import {
  getManagerSystemStatus,
  type QueueProbeResult,
  type ServiceProbeResult,
  probeDatabase as serviceProbeDatabase,
  probeKeyspace as serviceProbeKeyspace,
  probeQueue as serviceProbeQueue,
} from "#server/services/system-status-service";
import { requireSuperAdminSession } from "#server/utils/admin-auth-runtime";

export type {
  QueueCountsSnapshot,
  QueueProbeResult,
  ServiceProbeResult,
  ServiceRuntimeState,
  SystemHealthStatus,
  SystemStatusResponse,
} from "#server/services/system-status-service";

export function probeDatabase(
  executeQuery?: () => Promise<void>,
  degradedLatencyMs?: number
): Promise<ServiceProbeResult> {
  return serviceProbeDatabase(executeQuery, degradedLatencyMs);
}

export function probeKeyspace(
  pingFn?: () => Promise<boolean>,
  degradedLatencyMs?: number
): Promise<ServiceProbeResult> {
  return serviceProbeKeyspace(pingFn, degradedLatencyMs);
}

export function probeQueue(
  getPort?: Parameters<typeof serviceProbeQueue>[0],
  degradedLatencyMs?: number
): Promise<QueueProbeResult> {
  return serviceProbeQueue(getPort, degradedLatencyMs);
}

export default defineEventHandler(async (event) => {
  // BR-SYS-05: super_admin only
  requireSuperAdminSession(event);

  setResponseHeader(event, "Cache-Control", "no-store");
  return await getManagerSystemStatus();
});
