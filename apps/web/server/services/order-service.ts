import { writeAudit } from "@mindkid/audit";
import { MissingEnvError } from "@mindkid/config";
import {
  isUniqueConstraintError,
  type JsonValue,
  PAYMENT_ORDER_STATUS,
  PAYMENT_ORDER_STATUS_CODEC,
  type PaymentOrderEntity,
  type PaymentOrderStatus,
  type PaymentOrderStatusLabel,
  USER_STATUS_CODEC,
} from "@mindkid/db";
import { createRepositories } from "@mindkid/db/repositories";
import { UnauthenticatedError } from "@mindkid/errors/auth";
import {
  OfferNotFoundError,
  OrderAlreadyPendingError,
  OrderAlreadyProcessedError,
  OrderCannotBeCancelledError,
  OrderNotFoundError,
  PackageNotFoundError,
  PackageNotSellableError,
} from "@mindkid/errors/billing";
import {
  InternalError,
  NotFoundError,
  ServiceUnavailableError,
  ValidationError,
} from "@mindkid/errors/common";
import {
  type AutomatedPaymentProvider,
  assertPaymentOrderTransition,
  computeOrderPendingExpiresAt,
  formatTransferNote,
  generateVietQrPayload,
  type Offer,
  PACKAGE_CATALOG,
  type PaymentOrderStatus as SharedPaymentOrderStatus,
  type VietQrPayloadResult,
} from "@mindkid/shared";
import { assertUnrestrictedUser } from "#server/utils/auth-runtime";
import { useRepositories } from "#server/utils/repositories";

const VALID_ORDER_STATUS_LABELS = [
  "draft",
  "pending",
  "pending_proof",
  "submitted",
  "under_review",
  "approved",
  "rejected",
  "expired",
  "cancelled",
] as const satisfies readonly SharedPaymentOrderStatus[];

function parseValidOrderStatus(val: string): PaymentOrderStatus | null {
  const matched = VALID_ORDER_STATUS_LABELS.find((s) => s === val);
  return matched ? PAYMENT_ORDER_STATUS_CODEC.toCode(matched) : null;
}

export interface CreateUserOrderInput {
  readonly userId: number;
  readonly packageCode: string;
  readonly offerCode: string;
  readonly ipAddress: string;
  readonly userAgent: string | null;
}

export interface CreatedUserOrderResult {
  readonly uuid: string;
  readonly package_code: string;
  readonly offer_code: string;
  readonly amount_vnd: number;
  readonly currency: string;
  readonly status: PaymentOrderStatusLabel;
  readonly transfer_note: string | null;
  readonly qr_payload: string;
  readonly qr_image_url: string;
  readonly bank_info: VietQrPayloadResult["bankInfo"];
  readonly expires_at: Date | null;
  readonly created_at: Date;
}

export interface ListManagerOrdersQuery {
  readonly status: string;
  readonly package_code?: string;
  readonly amount_min?: number;
  readonly amount_max?: number;
  readonly submitted_from?: string;
  readonly submitted_to?: string;
  readonly q?: string;
  readonly sort: "oldest" | "newest";
  readonly limit: number;
}

export interface ManagerOrderItem {
  readonly uuid: string;
  readonly user: {
    readonly id: number;
    readonly email: string;
    readonly display_name: string;
    readonly child_profiles_count: number;
  };
  readonly package_code: string;
  readonly offer_code: string;
  readonly amount_vnd: number;
  readonly currency: string;
  readonly status: PaymentOrderStatusLabel;
  readonly transfer_note: string | null;
  readonly bank_txn_ref: string | null;
  readonly has_proof: boolean;
  readonly submitted_at: Date | null;
  readonly reviewed_at: Date | null;
  readonly created_at: Date;
  readonly expires_at: Date | null;
  readonly flags: {
    readonly duplicate_bank_txn_ref: boolean;
    readonly user_has_prior_rejected_order: boolean;
  };
}

export interface ManagerOrdersQueueResult {
  readonly items: readonly ManagerOrderItem[];
  readonly next_cursor: string | null;
  readonly stats: {
    readonly pending_count: number;
    readonly oldest_waiting_hours: number;
  };
}

export interface CreateCheckoutSessionInput {
  readonly userId: number;
  readonly orderUuid: string;
  readonly provider: AutomatedPaymentProvider;
}

function parseDbPackageOffers(rawOffers: JsonValue | undefined): Offer[] {
  if (!Array.isArray(rawOffers)) {
    return [];
  }
  const offers: Offer[] = [];
  for (const item of rawOffers) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      continue;
    }
    const offerCode = Reflect.get(item, "offer_code");
    const billingPeriod = Reflect.get(item, "billing_period");
    const priceVnd = Reflect.get(item, "price_vnd");
    const durationDays = Reflect.get(item, "duration_days");
    if (
      typeof offerCode === "string" &&
      typeof billingPeriod === "string" &&
      typeof priceVnd === "number" &&
      (typeof durationDays === "number" || durationDays === null)
    ) {
      offers.push({
        offer_code: offerCode,
        billing_period: billingPeriod,
        price_vnd: priceVnd,
        duration_days: durationDays,
      });
    }
  }
  return offers;
}

const OPEN_ORDER_UNIQUE_COLUMNS = [
  "payment_orders.user_id",
  "payment_orders.package_code",
] as const;

export function buildVietQrOrThrow(
  amountVnd: number,
  transferNote: string
): VietQrPayloadResult {
  try {
    return generateVietQrPayload({ amountVnd, transferNote });
  } catch (error) {
    // Chỉ lỗi thiếu cấu hình mới đổi thành 503; lỗi khác (bug) phải nổi lên nguyên trạng.
    if (!(error instanceof MissingEnvError)) {
      throw error;
    }
    console.error(
      JSON.stringify({
        level: "ERROR",
        event: "order.vietqr_env_missing",
        missingEnv: error.varName,
      })
    );
    throw new ServiceUnavailableError(
      "Hệ thống thanh toán tạm thời chưa cấu hình tài khoản nhận chuyển khoản."
    );
  }
}

async function resolveSellableOfferPrice(
  repos: ReturnType<typeof useRepositories>,
  packageCode: CreateUserOrderInput["packageCode"],
  offerCode: string
): Promise<{
  packageCode: CreateUserOrderInput["packageCode"];
  offerCode: string;
  priceVnd: number;
}> {
  const pkg = PACKAGE_CATALOG[packageCode];
  if (!pkg) {
    throw new PackageNotFoundError();
  }
  if (!pkg.is_public || pkg.status !== "active") {
    throw new PackageNotSellableError();
  }

  const dbPkg = await repos.packages.findByCode(pkg.code);
  const dbOffers = parseDbPackageOffers(dbPkg?.offers);
  const resolvedOffer =
    dbOffers.find((o) => o.offer_code === offerCode) ??
    pkg.offers.find((o) => o.offer_code === offerCode);
  if (!resolvedOffer) {
    throw new OfferNotFoundError();
  }

  if (
    !Number.isFinite(resolvedOffer.price_vnd) ||
    resolvedOffer.price_vnd <= 0
  ) {
    throw new ValidationError("Gói dịch vụ hiện chưa có mức giá bán hợp lệ.");
  }

  return {
    packageCode: pkg.code,
    offerCode: resolvedOffer.offer_code,
    priceVnd: resolvedOffer.price_vnd,
  };
}

async function insertUserOrderOrThrowPending(params: {
  repos: ReturnType<typeof useRepositories>;
  input: CreateUserOrderInput;
  orderUuid: string;
  packageCode: CreateUserOrderInput["packageCode"];
  offerCode: string;
  priceVnd: number;
  transferNote: string;
  expiresAt: Date;
}): Promise<PaymentOrderEntity> {
  const { repos, input } = params;
  try {
    return await repos.orders.transaction(async (tx) => {
      const txRepos = createRepositories(tx);
      const existingOrder =
        await txRepos.orders.findActivePendingForUserPackage(
          input.userId,
          input.packageCode
        );
      if (existingOrder) {
        throw new OrderAlreadyPendingError({
          existing_order_uuid: existingOrder.uuid,
          package_code: input.packageCode,
        });
      }

      const created = await txRepos.orders.createOrder({
        uuid: params.orderUuid,
        userId: input.userId,
        packageCode: params.packageCode,
        offerCode: params.offerCode,
        amountVnd: params.priceVnd,
        currency: "VND",
        status: PAYMENT_ORDER_STATUS.PENDING,
        transferNote: params.transferNote,
        expiresAt: params.expiresAt,
      });

      await writeAudit(tx, {
        actor_type: "user",
        actor_id: input.userId,
        action: "order_created",
        entity_type: "payment_order",
        entity_id: created.uuid,
        after_data: {
          package_code: created.packageCode,
          offer_code: created.offerCode,
          amount_vnd: created.amountVnd,
          status: PAYMENT_ORDER_STATUS_CODEC.toLabel(created.status),
        },
        ip_address: input.ipAddress,
        user_agent: input.userAgent,
      });

      return created;
    });
  } catch (err) {
    if (
      err instanceof Error &&
      isUniqueConstraintError(err, OPEN_ORDER_UNIQUE_COLUMNS)
    ) {
      const existingOrder = await repos.orders.findActivePendingForUserPackage(
        input.userId,
        input.packageCode
      );
      throw new OrderAlreadyPendingError(
        existingOrder
          ? {
              existing_order_uuid: existingOrder.uuid,
              package_code: input.packageCode,
            }
          : { package_code: input.packageCode }
      );
    }
    throw err;
  }
}

export async function createUserOrder(
  input: CreateUserOrderInput
): Promise<CreatedUserOrderResult> {
  const repos = useRepositories();
  const userRecord = await repos.users.findById(input.userId);
  if (!userRecord) {
    throw new UnauthenticatedError();
  }

  assertUnrestrictedUser(USER_STATUS_CODEC.toLabel(userRecord.status));

  const { packageCode, offerCode, priceVnd } = await resolveSellableOfferPrice(
    repos,
    input.packageCode,
    input.offerCode
  );

  const orderUuid = crypto.randomUUID();
  const transferNote = formatTransferNote(orderUuid);
  const expiresAt = computeOrderPendingExpiresAt();
  const vietQr = buildVietQrOrThrow(priceVnd, transferNote);

  const insertedOrder = await insertUserOrderOrThrowPending({
    repos,
    input,
    orderUuid,
    packageCode,
    offerCode,
    priceVnd,
    transferNote,
    expiresAt,
  });

  return {
    uuid: insertedOrder.uuid,
    package_code: insertedOrder.packageCode,
    offer_code: insertedOrder.offerCode,
    amount_vnd: insertedOrder.amountVnd,
    currency: insertedOrder.currency,
    status: PAYMENT_ORDER_STATUS_CODEC.toLabel(insertedOrder.status),
    transfer_note: insertedOrder.transferNote,
    qr_payload: vietQr.qrPayload,
    qr_image_url: vietQr.qrImageUrl,
    bank_info: vietQr.bankInfo,
    expires_at: insertedOrder.expiresAt,
    created_at: insertedOrder.createdAt,
  };
}

export async function getUserOrderDetail(userId: number, orderUuid: string) {
  const repos = useRepositories();
  const order = await repos.orders.findByUuidForUser(orderUuid, userId);

  if (!order) {
    throw new NotFoundError();
  }

  let vietQr: VietQrPayloadResult | null = null;
  if (
    order.status === PAYMENT_ORDER_STATUS.PENDING ||
    order.status === PAYMENT_ORDER_STATUS.PENDING_PROOF
  ) {
    const safeTransferNote = order.transferNote || "";
    vietQr = buildVietQrOrThrow(order.amountVnd, safeTransferNote);
  }

  let userRejectionReason: string | undefined;
  if (order.status === PAYMENT_ORDER_STATUS.REJECTED) {
    userRejectionReason =
      "Thông tin chứng từ hoặc mã giao dịch chưa khớp với sao kê ngân hàng. Vui lòng kiểm tra lại hoặc liên hệ hỗ trợ.";
  }

  return {
    uuid: order.uuid,
    package_code: order.packageCode,
    offer_code: order.offerCode,
    amount_vnd: order.amountVnd,
    currency: order.currency,
    status: PAYMENT_ORDER_STATUS_CODEC.toLabel(order.status),
    transfer_note: order.transferNote,
    bank_txn_ref: order.bankTxnRef,
    has_proof: Boolean(order.proofPath),
    submitted_at: order.submittedAt,
    reviewed_at: order.reviewedAt,
    expires_at: order.expiresAt,
    created_at: order.createdAt,
    rejection_reason: userRejectionReason,
    qr_payload: vietQr?.qrPayload,
    qr_image_url: vietQr?.qrImageUrl,
    bank_info: vietQr?.bankInfo,
  };
}

export async function cancelUserOrder(userId: number, orderUuid: string) {
  const repos = useRepositories();
  const order = await repos.orders.findByUuidForUser(orderUuid, userId);

  if (!order) {
    throw new NotFoundError();
  }

  const currentStatus = PAYMENT_ORDER_STATUS_CODEC.toLabel(
    order.status
  ) as SharedPaymentOrderStatus;
  if (
    order.status !== PAYMENT_ORDER_STATUS.PENDING &&
    order.status !== PAYMENT_ORDER_STATUS.PENDING_PROOF
  ) {
    throw new OrderCannotBeCancelledError({
      status: currentStatus,
      reason: "Chỉ có thể huỷ đơn hàng ở trạng thái chờ thanh toán.",
    });
  }

  assertPaymentOrderTransition(
    order.status === PAYMENT_ORDER_STATUS.PENDING_PROOF
      ? "pending"
      : currentStatus,
    "cancelled"
  );

  const updatedOrder = await repos.orders.cancelByUser(
    orderUuid,
    userId,
    new Date()
  );

  if (!updatedOrder) {
    throw new InternalError("Huỷ đơn hàng thất bại");
  }

  return {
    uuid: updatedOrder.uuid,
    status: PAYMENT_ORDER_STATUS_CODEC.toLabel(updatedOrder.status),
  };
}

export async function createUserOrderCheckoutSession(
  input: CreateCheckoutSessionInput
) {
  const repos = useRepositories();
  const order = await repos.orders.findByUuidForUser(
    input.orderUuid,
    input.userId
  );

  if (!order) {
    throw new OrderNotFoundError(input.orderUuid);
  }

  if (
    order.status !== PAYMENT_ORDER_STATUS.PENDING &&
    order.status !== PAYMENT_ORDER_STATUS.DRAFT &&
    order.status !== PAYMENT_ORDER_STATUS.PENDING_PROOF
  ) {
    throw new OrderAlreadyProcessedError();
  }

  const pkg = PACKAGE_CATALOG[order.packageCode];
  if (!pkg) {
    throw new PackageNotFoundError();
  }
  if (!pkg.is_public || pkg.status !== "active") {
    throw new PackageNotSellableError();
  }

  const offer = pkg.offers.find((o) => o.offer_code === order.offerCode);
  if (!offer) {
    throw new OfferNotFoundError();
  }

  // BR-APM-03: Price is strictly determined by server-side PACKAGE_CATALOG
  const catalogAmountVnd =
    offer.price_vnd > 0 ? offer.price_vnd : order.amountVnd;
  const transferNote = order.transferNote || formatTransferNote(order.uuid);
  const vietQr = buildVietQrOrThrow(catalogAmountVnd, transferNote);

  const checkoutUrl = `https://checkout.${input.provider}.vn/pay/${order.uuid}?amount=${catalogAmountVnd}`;

  return {
    order_uuid: order.uuid,
    provider: input.provider,
    amount_vnd: catalogAmountVnd,
    currency: order.currency,
    transfer_note: transferNote,
    checkout_url: checkoutUrl,
    qr_payload: vietQr.qrPayload,
    qr_image_url: vietQr.qrImageUrl,
    bank_info: vietQr.bankInfo,
    expires_at: order.expiresAt,
  };
}

export async function listManagerOrdersQueue(
  filter: ListManagerOrdersQuery
): Promise<ManagerOrdersQueueResult> {
  const repos = useRepositories();
  const statuses = filter.status
    .split(",")
    .map((s) => parseValidOrderStatus(s.trim()))
    .filter((s): s is PaymentOrderStatus => s !== null);

  const [queuePage, stats] = await Promise.all([
    repos.orders.listQueueForManager({
      statuses: statuses.length > 0 ? statuses : undefined,
      packageCode: filter.package_code,
      amountMin: filter.amount_min,
      amountMax: filter.amount_max,
      submittedFrom: filter.submitted_from,
      submittedTo: filter.submitted_to,
      q: filter.q,
      sort: filter.sort,
      limit: filter.limit,
    }),
    repos.orders.getQueueStats(),
  ]);

  const userIds = [...new Set(queuePage.items.map((order) => order.userId))];
  const bankTxnRefs = [
    ...new Set(
      queuePage.items
        .map((order) => order.bankTxnRef)
        .filter((ref): ref is string => Boolean(ref && ref.length > 0))
    ),
  ];

  const [childCountsMap, priorRejectedUsersSet, duplicateRefsSet] =
    await Promise.all([
      repos.childProfiles.countAllByUsers(userIds),
      repos.orders.listPriorRejectedUserIds(userIds),
      repos.orders.listDuplicateBankTxnRefs(bankTxnRefs),
    ]);

  const items: ManagerOrderItem[] = queuePage.items.map((order) => {
    return {
      uuid: order.uuid,
      user: {
        id: order.userId,
        email: order.user.email,
        display_name: order.user.displayName,
        child_profiles_count: childCountsMap.get(order.userId) ?? 0,
      },
      package_code: order.packageCode,
      offer_code: order.offerCode,
      amount_vnd: order.amountVnd,
      currency: order.currency,
      status: PAYMENT_ORDER_STATUS_CODEC.toLabel(order.status),
      transfer_note: order.transferNote,
      bank_txn_ref: order.bankTxnRef,
      has_proof: Boolean(order.proofPath),
      submitted_at: order.submittedAt,
      reviewed_at: order.reviewedAt,
      created_at: order.createdAt,
      expires_at: order.expiresAt,
      flags: {
        duplicate_bank_txn_ref: Boolean(
          order.bankTxnRef && duplicateRefsSet.has(order.bankTxnRef)
        ),
        user_has_prior_rejected_order: priorRejectedUsersSet.has(order.userId),
      },
    };
  });

  return {
    items,
    next_cursor: queuePage.nextCursor,
    stats: {
      pending_count: stats.pendingCount,
      oldest_waiting_hours: stats.oldestWaitingHours,
    },
  };
}
