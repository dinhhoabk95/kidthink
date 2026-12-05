import type { DbConnectionName } from "@mindkid/config";
import { type DbExecutor, getDb, getOwnerDb } from "@mindkid/db";
import { DB } from "@mindkid/db/manager";
import {
  createRepositories,
  type MindKidRepositories,
} from "@mindkid/db/repositories";

function isRepositories(
  target: DbExecutor | MindKidRepositories
): target is MindKidRepositories {
  return "gameLevels" in target;
}

export function resolveRepositories(
  target?: DbExecutor | MindKidRepositories
): MindKidRepositories {
  if (!target) {
    return useRepositories();
  }
  return isRepositories(target) ? target : createRepositories(target);
}

export function resolveOwnerRepositories(
  target?: DbExecutor | MindKidRepositories
): MindKidRepositories {
  if (!target) {
    return useOwnerRepositories();
  }
  return isRepositories(target) ? target : createRepositories(target);
}

export function useRepositories(
  connectionName?: DbConnectionName
): MindKidRepositories {
  const executor =
    connectionName === undefined ? getDb() : DB.connection(connectionName);
  return createRepositories(executor);
}

export function useOwnerRepositories(
  connectionName?: DbConnectionName
): MindKidRepositories {
  const executor =
    connectionName === undefined
      ? getOwnerDb()
      : DB.ownerConnection(connectionName);
  return createRepositories(executor);
}
