export type OrderAddressDto = {
  fullName: string;
  company?: string | null;
  line1: string;
  line2?: string | null;
  postalCode: string;
  city: string;
  country: string;
  region?: string | null;
  phone?: string | null;
};

export type CheckoutOrderRequestDto = {
  cartId?: string;
  customerEmail: string;
  customerName?: string | null;
  shippingMethodCode: string;
  useDefaultAddress?: boolean;
  saveAsDefaultAddress?: boolean;
  billingAddress?: OrderAddressDto;
  shippingAddress?: OrderAddressDto;
};

export type CheckoutPrefillDto = {
  pendingOrderId?: string | null;
  customerEmail: string;
  customerName?: string | null;
  shippingMethodCode: string;
  shippingAddress: OrderAddressDto;
  billingAddress: OrderAddressDto;
};

export type OrderItemDto = {
  id?: string;
  productVariantId: string;
  quantity: number;
  remainingReturnableQuantity?: number;
  unitPriceSnapshot: number;
  lineTotalSnapshot: number;
  productNameSnapshot?: string;
  skuSnapshot: string;
  variantAttributesSnapshot?: string;
  productSlug?: string | null;
  mainImageUrl?: string | null;
};

export type ShipmentDto = {
  id: string;
  carrier: string;
  serviceCode?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  status: string;
  shippedAt?: string | null;
  deliveredAt?: string | null;
};

export type OrderHistoryDto = {
  id: string;
  field: string;
  oldValue?: string | null;
  newValue: string;
  comment?: string | null;
  changedBy?: string | null;
  createdAt: string;
};

export type OrderDetailsDto = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  currency: string;
  subtotalAmount: number;
  shippingAmount: number;
  discountAmount: number;
  totalAmount: number;
  totalQuantity: number;
  createdAt: string;
  paidAt?: string | null;
  customerEmail: string;
  customerName?: string | null;
  shippingMethodCode?: string | null;
  shippingMethodName?: string | null;
  shippingCarrier?: string | null;
  billingAddress: OrderAddressDto;
  shippingAddress: OrderAddressDto;
  shipments: ShipmentDto[];
  history: OrderHistoryDto[];
  items: OrderItemDto[];
  canRetryPayment?: boolean;
  canCancel?: boolean;
};

export type MyOrderListItemDto = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  currency: string;
  totalAmount: number;
  totalQuantity: number;
  createdAt: string;
  paidAt?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  firstItemImageUrl?: string | null;
  canRetryPayment?: boolean;
  canCancel?: boolean;
};

export type AdminOrderListItemDto = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  currency: string;
  totalAmount: number;
  totalQuantity: number;
  createdAt: string;
  customerEmail: string;
  customerName?: string | null;
};

export type ShippingMethodDto = {
  code: string;
  name: string;
  description?: string | null;
  price: number;
  estimatedDaysMin?: number | null;
  estimatedDaysMax?: number | null;
  carrier?: string | null;
  supportsPickupPoint: boolean;
};

export type PagedResponseDto<T> = {
  page: number;
  pageSize: number;
  totalItems: number;
  items: T[];
};
