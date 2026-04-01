export type ReturnRequestLineInputDto = {
  orderItemId: string;
  quantityRequested: number;
  reasonCode: string;
  customerNote?: string;
};

export type CreateReturnRequestInputDto = {
  reason: string;
  customerComment?: string;
  lines: ReturnRequestLineInputDto[];
};

export type ReturnRequestLineDto = {
  id: string;
  orderItemId: string;
  productVariantId: string;
  productNameSnapshot?: string | null;
  skuSnapshot?: string | null;
  mainImageUrl?: string | null;
  quantityRequested: number;
  quantityApproved?: number | null;
  quantityReceived?: number | null;
  unitPriceSnapshot: number;
  lineRefundAmount?: number | null;
  reasonCode: string;
  condition?: string | null;
  customerNote?: string | null;
  inspectionNote?: string | null;
};

export type ReturnRequestEventDto = {
  id: string;
  type: string;
  message: string;
  actor?: string | null;
  createdAt: string;
};

export type ReturnShipmentDto = {
  id: string;
  carrier: string;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  labelUrl?: string | null;
  status: string;
};

export type ReturnRequestDetailsDto = {
  id: string;
  orderId: string;
  rmaNumber: string;
  customerName?: string | null;
  customerEmail?: string | null;
  status: string;
  refundStatus: string;
  reason: string;
  customerComment?: string | null;
  currency: string;
  estimatedRefundAmount: number;
  finalRefundAmount?: number | null;
  totalItemsQuantity: number;
  requestedAt: string;
  approvedAt?: string | null;
  receivedAt?: string | null;
  closedAt?: string | null;
  lines: ReturnRequestLineDto[];
  events: ReturnRequestEventDto[];
  shipments: ReturnShipmentDto[];
};

export type ReturnRequestListItemDto = {
  id: string;
  orderId: string;
  rmaNumber: string;
  customerName?: string | null;
  customerEmail?: string | null;
  status: string;
  refundStatus: string;
  estimatedRefundAmount: number;
  finalRefundAmount?: number | null;
  totalItemsQuantity: number;
  requestedAt: string;
};

export type PagedResponseDto<T> = {
  page: number;
  pageSize: number;
  totalItems: number;
  items: T[];
};

export type UpdateReturnStatusDto = {
  status: "Requested" | "Approved" | "Rejected" | "InTransit" | "Received" | "Inspected" | "Completed" | "Cancelled";
  comment?: string;
};

export type InspectReturnLineDto = {
  lineId: string;
  quantityApproved: number;
  quantityReceived: number;
  lineRefundAmount: number;
  condition?: string;
  inspectionNote?: string;
};

export type TriggerRefundDto = {
  finalRefundAmount?: number;
  comment?: string;
};
