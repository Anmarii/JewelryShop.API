import type {
  CartDto,
  CartItemDto,
  CartItemViewModel,
  CartValidationIssue,
  CartValidationIssueDto,
  CartValidationViewModel,
  CartViewModel,
  ValidateCartResponseDto,
} from "@/features/cart/types";

function mapIssue(issue: CartValidationIssueDto): CartValidationIssue {
  return {
    code: issue.code,
    message: issue.message,
    suggestedQuantity: issue.suggestedQuantity ?? null,
  };
}

function mapItem(item: CartItemDto): CartItemViewModel {
  const unitPrice = item.unitPrice ?? item.unitPriceSnapshot ?? 0;

  return {
    productVariantId: item.productVariantId,
    productName: item.productName?.trim() || "Produkt",
    productSlug: item.productSlug,
    imageUrl: item.mainImageUrl,
    sku: item.sku ?? item.skuSnapshot ?? "-",
    quantity: item.quantity,
    availableQuantity: item.availableQuantity,
    isActive: item.isActive,
    unitPrice,
    lineTotal: item.lineTotal ?? item.lineTotalSnapshot ?? unitPrice * item.quantity,
  };
}

export function mapCartDtoToViewModel(cart: CartDto): CartViewModel {
  return {
    id: cart.id,
    items: cart.items.map(mapItem),
    total: cart.total,
    totalQuantity: cart.totalQuantity,
    isEmpty: cart.items.length === 0,
  };
}

export function mapValidationDtoToViewModel(validation: ValidateCartResponseDto): CartValidationViewModel {
  return {
    isValid: validation.isValid,
    hasWarnings: Boolean(validation.hasWarnings),
    items: validation.items.map((item) => ({
      productVariantId: item.productVariantId,
      issues: (item.issues ?? []).map(mapIssue),
    })),
  };
}

export function mapValidationToIssuesByVariant(validation: CartValidationViewModel | null): Map<string, CartValidationIssue[]> {
  const issuesByVariant = new Map<string, CartValidationIssue[]>();

  for (const item of validation?.items ?? []) {
    issuesByVariant.set(item.productVariantId, item.issues);
  }

  return issuesByVariant;
}
