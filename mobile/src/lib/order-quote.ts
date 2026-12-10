import { useQuery } from "@tanstack/react-query";
import { addressesQuery, useSelectedAddress } from "./addresses";
import { cartSubtotal, type CartState } from "./cart";
import { checkoutTotal } from "./checkout-total";
import { ordersRepo } from "./repository";

export type QuoteInput = {
  state: CartState;
  addressId?: string;
  fulfillment: "delivery" | "pickup";
  couponCode?: string;
  paymentMethod: string;
  enabled?: boolean;
};

/**
 * One server quote shared by the basket, the store's basket bar and checkout.
 * The key matches across screens, so all of them show the same cached price.
 */
export function orderQuoteQuery({ state, addressId, fulfillment, couponCode, paymentMethod, enabled = true }: QuoteInput) {
  const pickup = fulfillment === "pickup";
  const code = couponCode || undefined;
  return {
    // Tip is deliberately left out of the quote; checkoutTotal() adds it once.
    queryKey: ["order-quote", state.storeId, pickup ? undefined : addressId, code, paymentMethod, cartSubtotal(state), fulfillment, state.lines] as const,
    queryFn: () =>
      ordersRepo.quote({
        storeId: state.storeId ?? "",
        addressId: pickup ? undefined : addressId,
        fulfillment,
        couponCode: code,
        paymentMethod,
        items: state.lines.map((l) => ({ productId: l.productId, quantity: l.quantity, selectedOptions: l.options ?? [] })),
      }),
    enabled: enabled && Boolean(state.storeId && (pickup || addressId)) && state.lines.length > 0,
    staleTime: 20_000,
    retry: 1,
  };
}

/** Basket-level price before checkout choices: delivery to the selected address, cash, no tip. */
export function useBasketQuote(state: CartState, couponCode?: string, localDiscount = 0) {
  const addresses = useQuery(addressesQuery());
  const { address } = useSelectedAddress(addresses.data);
  const quote = useQuery(orderQuoteQuery({ state, addressId: address?._id, fulfillment: "delivery", couponCode, paymentMethod: "cash" }));
  const subtotal = quote.data?.subtotal ?? cartSubtotal(state);
  const delivery = quote.data?.deliveryFee ?? (state.lines.length ? state.deliveryFee : 0);
  const discount = quote.data?.discount ?? localDiscount;
  const total = checkoutTotal({ quoteTotal: quote.data?.total, subtotal, delivery, discount, tip: 0 });
  return { quote, subtotal, delivery, discount, total, verified: quote.isSuccess };
}
