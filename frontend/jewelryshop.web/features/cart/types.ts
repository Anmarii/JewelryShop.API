export type CartItemDto = {
  productVariantId: string;
  productName: string | null;
  productSlug: string | null;
  mainImageUrl: string | null;
  sku?: string | null;
  skuSnapshot?: string | null;
  quantity: number;
  availableQuantity: number;
  isActive: boolean;
  unitPrice?: number;
  lineTotal?: number;
  unitPriceSnapshot?: number;
  lineTotalSnapshot?: number;
};

export type CartDto = {
  id: string;
  items: CartItemDto[];
  total: number;
  totalQuantity: number;
};

export type AddCartItemRequestDto = {
  productVariantId: string;
  quantity: number;
};

export type UpdateCartItemQuantityRequestDto = {
  quantity: number;
};

export type CartValidationIssueDto = {
  code: string;
  message: string;
  suggestedQuantity?: number | null;
};

export type CartValidationItemResultDto = {
  productVariantId: string;
  requestedQuantity: number;
  availableQuantity: number;
  isProductActive: boolean;
  currentUnitPrice: number;
  priceAtAdd?: number | null;
  issues: CartValidationIssueDto[];
};

export type ValidateCartResponseDto = {
  isValid: boolean;
  hasWarnings?: boolean;
  items: CartValidationItemResultDto[];
};

export type CartItemViewModel = {
  productVariantId: string;
  productName: string;
  productSlug: string | null;
  imageUrl: string | null;
  sku: string;
  quantity: number;
  availableQuantity: number;
  isActive: boolean;
  unitPrice: number;
  lineTotal: number;
};

export type CartViewModel = {
  id: string;
  items: CartItemViewModel[];
  total: number;
  totalQuantity: number;
  isEmpty: boolean;
};

export type CartValidationIssue = {
  code: string;
  message: string;
  suggestedQuantity?: number | null;
};

export type CartValidationViewModel = {
  isValid: boolean;
  hasWarnings: boolean;
  items: {
    productVariantId: string;
    issues: CartValidationIssue[];
  }[];
};

export type UseCartResult = {
  cart: CartViewModel | null;
  validation: CartValidationViewModel | null;
  issuesByVariant: Map<string, CartValidationIssue[]>;
  isLoading: boolean;
  message: string | null;
  refresh: () => Promise<void>;
  updateQuantity: (variantId: string, quantity: number) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>;
  addItem: (variantId: string, quantity: number) => Promise<void>;
  checkout: () => Promise<void>;
};
