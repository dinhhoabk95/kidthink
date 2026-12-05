import { writeAudit } from "@mindkid/audit";
import {
  PROOF_ALLOWED_MIME_TYPES,
  PROOF_MAX_IMAGE_SIZE_BYTES,
} from "@mindkid/config";
import {
  ENTITLEMENT_SOURCE,
  ENTITLEMENT_STATUS,
  isUniqueConstraintError,
  PAYMENT_ORDER_STATUS,
  PAYMENT_ORDER_STATUS_CODEC,
  type PaymentOrderEntity,
} from "@mindkid/db";
import {
  createRepositories,
  type MindKidRepositories,
} from "@mindkid/db/repositories";
import { OrderAlreadyProcessedError } from "@mindkid/errors/billing";
import { NotFoundError, PayloadTooLargeError } from "@mindkid/errors/common";
import {
  InvalidStatusTransitionError,
  UnsupportedMediaTypeError,
} from "@mindkid/errors/content";
import {
  canTransitionPaymentOrderStatus,
  computeSoftUnlockExpiresAt,
  PACKAGE_CATALOG,
  type PaymentOrderStatus as SharedPaymentOrderStatus,
} from "@mindkid/shared";
import {
  detectImageMimeType,
  isSvgContent,
  uploadPrivateAsset,
} from "@mindkid/storage";
import { invalidateUserEntitlementsCache } from "#server/utils/entitlements-runtime";
import { useRepositories } from "#server/utils/repositories";

const LIVE_ENTITLEMENT_UNIQUE_COLUMNS = [
  "entitlements.user_id",
  "entitlements.entitlement_key",
] as const;

export interface ProofFileUploadInput {
  readonly data: Buffer;
  readonly type?: string;
  readonly filename?: string;
}

export interface SubmitUserOrderProofInput {
  readonly userId: number;
  readonly orderUuid: string;
  readonly bankTxnRef: string;
  readonly proofFile?: ProofFileUploadInput;
  readonly ipAddress: string;
  readonly userAgent: string | null;
}

export async function uploadProofFileIfProvided(
  proofFile: ProofFileUploadInput | undefined,
  orderUuid: string
): Promise<string | undefined> {
  if (!proofFile) {
    return undefined;
  }

  if (proofFile.data.length > PROOF_MAX_IMAGE_SIZE_BYTES) {
    throw new PayloadTooLargeError("Ảnh chứng từ không được vượt quá 1,5 MB.");
  }

  if (isSvgContent(proofFile.data)) {
    throw new UnsupportedMediaTypeError(
      "Chỉ chấp nhận tệp ảnh định dạng JPEG, PNG hoặc WEBP."
    );
  }

  const detectedMime = detectImageMimeType(proofFile.data);
  if (
    !(
      detectedMime &&
      PROOF_ALLOWED_MIME_TYPES.includes(
        detectedMime as (typeof PROOF_ALLOWED_MIME_TYPES)[number]
      )
    )
  ) {
    throw new UnsupportedMediaTypeError(
      "Chỉ chấp nhận tệp ảnh định dạng JPEG, PNG hoặc WEBP."
    );
  }

  if (proofFile.type) {
    const declaredMime = proofFile.type.toLowerCase();
    if (
      !PROOF_ALLOWED_MIME_TYPES.includes(
        declaredMime as (typeof PROOF_ALLOWED_MIME_TYPES)[number]
      )
    ) {
      throw new UnsupportedMediaTypeError(
        "Chỉ chấp nhận tệp ảnh định dạng JPEG, PNG hoặc WEBP."
      );
    }
  }

  const ext = detectedMime.split("/")[1] || "jpg";
  const storageKey = `proofs/${orderUuid}/${Date.now()}.${ext}`;

  const uploadResult = await uploadPrivateAsset({
    key: storageKey,
    body: proofFile.data,
    contentType: detectedMime,
  });
  return uploadResult.path;
}

function assertOrderAcceptsProof(
  order: PaymentOrderEntity,
  now: Date
): SharedPaymentOrderStatus {
  const currentStatus = PAYMENT_ORDER_STATUS_CODEC.toLabel(
    order.status
  ) as SharedPaymentOrderStatus;
  const isExpiredPending =
    (order.status === PAYMENT_ORDER_STATUS.PENDING ||
      order.status === PAYMENT_ORDER_STATUS.PENDING_PROOF) &&
    order.expiresAt !== null &&
    order.expiresAt.getTime() <= now.getTime();

  if (
    isExpiredPending ||
    (order.status !== PAYMENT_ORDER_STATUS.SUBMITTED &&
      !canTransitionPaymentOrderStatus(currentStatus, "submitted"))
  ) {
    throw new InvalidStatusTransitionError({
      current_status: currentStatus,
      reason: "Đơn hàng đã kết thúc xử lý hoặc đã hết hạn.",
    });
  }
  return currentStatus;
}

async function tryGrantSoftUnlockForKey(
  txRepos: MindKidRepositories,
  order: PaymentOrderEntity,
  key: string,
  softUnlockExpiresAt: Date
): Promise<boolean> {
  const existingEntitlement = await txRepos.entitlements.findByUserAndKey(
    order.userId,
    key
  );

  try {
    if (!existingEntitlement) {
      await txRepos.entitlements.grantEntitlement({
        userId: order.userId,
        entitlementKey: key,
        source: ENTITLEMENT_SOURCE.PACKAGE_ORDER,
        sourceRef: order.uuid,
        status: ENTITLEMENT_STATUS.SOFT_UNLOCK,
        expiresAt: softUnlockExpiresAt,
      });
      return true;
    }

    const canReopen =
      existingEntitlement.status === ENTITLEMENT_STATUS.EXPIRED ||
      existingEntitlement.status === ENTITLEMENT_STATUS.CANCELLED;
    if (!canReopen) {
      return false;
    }

    await txRepos.entitlements.updateEntitlementById(existingEntitlement.id, {
      status: ENTITLEMENT_STATUS.SOFT_UNLOCK,
      source: ENTITLEMENT_SOURCE.PACKAGE_ORDER,
      sourceRef: order.uuid,
      expiresAt: softUnlockExpiresAt,
      updatedAt: new Date(),
    });
    return true;
  } catch (err) {
    if (
      err instanceof Error &&
      isUniqueConstraintError(err, LIVE_ENTITLEMENT_UNIQUE_COLUMNS)
    ) {
      return false;
    }
    throw err;
  }
}

async function grantSoftUnlockEntitlements(
  txRepos: MindKidRepositories,
  order: PaymentOrderEntity,
  softUnlockExpiresAt: Date
): Promise<boolean> {
  const hasPrior = await txRepos.orders.hasPriorUnapprovedOrder(
    order.userId,
    order.id
  );

  if (hasPrior) {
    return false;
  }

  const pkg = PACKAGE_CATALOG[order.packageCode];
  const entitlementKeysToGrant = pkg?.entitlements || [];
  let grantedAny = false;

  for (const key of entitlementKeysToGrant) {
    const granted = await tryGrantSoftUnlockForKey(
      txRepos,
      order,
      key,
      softUnlockExpiresAt
    );
    if (granted) {
      grantedAny = true;
    }
  }

  return grantedAny;
}

export async function submitUserOrderProof(input: SubmitUserOrderProofInput) {
  const repos = useRepositories();
  const order = await repos.orders.findByUuidForUser(
    input.orderUuid,
    input.userId
  );

  if (!order) {
    throw new NotFoundError();
  }

  const now = new Date();
  assertOrderAcceptsProof(order, now);

  const uploadedPath = await uploadProofFileIfProvided(
    input.proofFile,
    order.uuid
  );
  const softUnlockExpiresAt = computeSoftUnlockExpiresAt(now);
  let grantedSoftUnlock = false;

  await repos.orders.transaction(async (tx) => {
    const txRepos = createRepositories(tx);
    const lockedOrder = await txRepos.orders.findByUuidForUserForUpdate(
      input.orderUuid,
      input.userId
    );

    if (!lockedOrder) {
      throw new NotFoundError();
    }

    const lockedStatus = assertOrderAcceptsProof(lockedOrder, now);
    const isFirstSubmission =
      lockedStatus === "pending" || lockedStatus === "pending_proof";
    const newProofPath = uploadedPath ?? lockedOrder.proofPath;

    const updatedOrder = await txRepos.orders.updateProof(
      lockedOrder.id,
      lockedOrder.userId,
      {
        ...(isFirstSubmission
          ? {
              status: PAYMENT_ORDER_STATUS.SUBMITTED,
              submittedAt: now,
            }
          : {}),
        bankTxnRef: input.bankTxnRef,
        proofPath: newProofPath,
        updatedAt: now,
      }
    );

    if (!updatedOrder) {
      throw new OrderAlreadyProcessedError({
        current_status: lockedStatus,
        reason: "Đơn hàng đã được nộp chứng từ hoặc xử lý trước đó.",
      });
    }

    if (isFirstSubmission) {
      grantedSoftUnlock = await grantSoftUnlockEntitlements(
        txRepos,
        lockedOrder,
        softUnlockExpiresAt
      );
    }

    await writeAudit(tx, {
      actor_type: "user",
      actor_id: lockedOrder.userId,
      action: "payment_proof_submitted",
      entity_type: "payment_order",
      entity_id: lockedOrder.uuid,
      before_data: { status: lockedStatus },
      after_data: {
        status: "submitted",
        soft_unlock_granted: grantedSoftUnlock,
      },
      ip_address: input.ipAddress,
      user_agent: input.userAgent,
    });
  });

  if (order.userId > 0) {
    await invalidateUserEntitlementsCache(order.userId);
  }

  return {
    status: "submitted",
    soft_unlock_until: grantedSoftUnlock ? softUnlockExpiresAt : null,
    message:
      "Bạn đã có thể dùng ngay. Chúng tôi sẽ xác nhận trong 12 giờ làm việc.",
  };
}
