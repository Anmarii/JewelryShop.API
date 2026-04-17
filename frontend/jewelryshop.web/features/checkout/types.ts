export type CartValidationIssueDto = {
  code: string;
  message: string;
  suggestedQuantity?: number | null;
};

export type CartValidationItemDto = {
  productVariantId: string;
  issues?: CartValidationIssueDto[];
};

export type ValidateCartResponseDto = {
  isValid: boolean;
  items: CartValidationItemDto[];
};

export type CartItemDto = {
  productVariantId: string;
  productName?: string | null;
  productSlug?: string | null;
  mainImageUrl?: string | null;
  quantity?: number;
  unitPrice?: number;
  lineTotal?: number;
  unitPriceSnapshot?: number;
  lineTotalSnapshot?: number;
};

export type CartDto = {
  items: CartItemDto[];
  total: number;
  totalQuantity: number;
};

export type ShippingMethodDto = {
  code: string;
  name: string;
  description?: string | null;
  price: number;
  carrier?: string | null;
};

export type PaymentProvider = "Stripe" | "PayPal";

export type AddressDto = {
  fullName: string;
  company?: string | null;
  line1: string;
  postalCode: string;
  city: string;
  country: string;
  phone?: string | null;
};

export type CheckoutPrefillDto = {
  pendingOrderId?: string | null;
  customerEmail: string;
  shippingMethodCode: string;
  shippingAddress: AddressDto;
  billingAddress: AddressDto;
};

export type MeProfileDto = {
  email: string;
  displayName?: string | null;
  phoneNumber?: string | null;
  defaultAddress?: AddressDto | null;
};

export type CheckoutOrderRequestDto = {
  customerEmail: string;
  customerName?: string | null;
  shippingMethodCode: string;
  useDefaultAddress?: boolean;
  saveAsDefaultAddress?: boolean;
  billingAddress: AddressDto;
  shippingAddress: AddressDto;
};

export type OrderDetailsDto = {
  id: string;
};

export type StartPaymentResponseDto = {
  redirectUrl: string;
};

export type AddressForm = {
  fullName: string;
  company: string;
  phone: string;
  line1: string;
  postalCode: string;
  city: string;
  country: string;
};

export type CheckoutForm = {
  email: string;
  shippingMethodCode: string;
  shippingAddress: AddressForm;
  billingAddress: AddressForm;
};

export type CheckoutState = {
  cart: CartDto | null;
  methods: ShippingMethodDto[];
  validation: ValidateCartResponseDto | null;
  loading: boolean;
  submitting: boolean;
  message: string | null;
  isLoggedIn: boolean;
  hasSavedAddress: boolean;
  useSavedAddress: boolean;
  saveAsDefaultAddress: boolean;
  billingSameAsShipping: boolean;
  paymentProvider: PaymentProvider;
  form: CheckoutForm;
  pendingOrderId: string | null;
};

export type UseCheckoutResult = CheckoutState & {
  selectedShippingPrice: number;
  subtotal: number;
  total: number;
  isCheckoutBlocked: boolean;
  checkoutBlockingReasons: string[];
  setUseSavedAddress: (value: boolean) => void;
  setSaveAsDefaultAddress: (value: boolean) => void;
  setBillingSameAsShipping: (value: boolean) => void;
  setPaymentProvider: (value: PaymentProvider) => void;
  setShippingMethodCode: (value: string) => void;
  setEmail: (value: string) => void;
  setShippingField: (field: keyof AddressForm, value: string) => void;
  setBillingField: (field: keyof AddressForm, value: string) => void;
  submitOrder: () => Promise<void>;
};
