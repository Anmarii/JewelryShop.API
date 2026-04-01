import type { AddressDto, AddressForm, CheckoutForm, MeProfileDto, CheckoutPrefillDto } from 
"@/features/checkout/types.ts";

export const initialAddress: AddressForm = {
  fullName: "",
  company: "",
  phone: "",
  line1: "",
  postalCode: "",
  city: "",
  country: "PL",
};

export const initialForm: CheckoutForm = {
  email: "",
  shippingMethodCode: "",
  shippingAddress: { ...initialAddress },
  billingAddress: { ...initialAddress },
};

function mapAddress(source?: AddressDto | null, fallback?: AddressForm): AddressForm {
  return {
    fullName: source?.fullName || fallback?.fullName || "",
    company: source?.company || fallback?.company || "",
    phone: source?.phone || fallback?.phone || "",
    line1: source?.line1 || fallback?.line1 || "",
    postalCode: source?.postalCode || fallback?.postalCode || "",
    city: source?.city || fallback?.city || "",
    country: source?.country || fallback?.country || "PL",
  };
}

export function mapPrefillToForm(prefill: CheckoutPrefillDto | undefined, me: MeProfileDto | null, previous: CheckoutForm, fallbackMethodCode: string): CheckoutForm {
  const defaultAddress = me?.defaultAddress;

  const shipping = mapAddress(prefill?.shippingAddress, {
    ...mapAddress(defaultAddress, {
      ...initialAddress,
      fullName: me?.displayName || "",
      phone: me?.phoneNumber || "",
    }),
  });

  const billing = mapAddress(prefill?.billingAddress, shipping);

  return {
    email: previous.email || prefill?.customerEmail || me?.email || "",
    shippingMethodCode: previous.shippingMethodCode || prefill?.shippingMethodCode || fallbackMethodCode,
    shippingAddress: mapAddress(undefined, {
      ...shipping,
      ...previous.shippingAddress,
    }),
    billingAddress: mapAddress(undefined, {
      ...billing,
      ...previous.billingAddress,
    }),
  };
}
