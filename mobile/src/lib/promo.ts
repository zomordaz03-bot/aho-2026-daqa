import { MAPS_PROXY_URL } from "./maps";

/** Promo artwork is hosted with the website so the app and site always show the same posters. */
const asset = (path: string) => `${MAPS_PROXY_URL}${path}`;

export const PROMO = {
  p68: asset("/__l5e/assets-v1/a98e48b0-e882-4c7a-8da0-8f7d3593d643/aho-promo-68.png"),
  p69: asset("/__l5e/assets-v1/b1b9254a-e5f4-48af-a55d-7426454ff857/aho-promo-69.png"),
  p70: asset("/__l5e/assets-v1/7e35b8a5-99e4-44dd-bd55-50a68d501c83/aho-promo-70.png"),
  p71: asset("/__l5e/assets-v1/e3f15e84-ad92-4076-931e-8f61de3ea417/aho-promo-71.png"),
  p72: asset("/__l5e/assets-v1/1b20727a-0d90-41ff-be41-90733e19d8d6/aho-promo-72.png"),
  p73: asset("/__l5e/assets-v1/0ff0e255-a911-4289-8f89-621834e73f2c/aho-promo-73.png"),
  p74: asset("/__l5e/assets-v1/32d8b0a9-9abd-4693-af22-621ce0e5b029/aho-promo-74.png"),
  p76: asset("/__l5e/assets-v1/8d78ecec-a892-454a-a881-ca07bd06ad13/aho-promo-76.png"),
  p77: asset("/__l5e/assets-v1/7476613d-2fee-459e-83c6-fa1097811fe2/aho-promo-77.png"),
  p78: asset("/__l5e/assets-v1/9de8f88c-0fd6-4704-9ecf-f511e3f2cddd/aho-promo-78.png"),
  p79: asset("/__l5e/assets-v1/a3ed5f46-2494-4349-b83a-5b53ee00004f/aho-promo-79.png"),
};

/** Same order and labels as the website's "اكتشف مع أهو" row. */
export const POSTERS = [
  { id: "allinone", src: PROMO.p78, label: "كل طلبات البيت" },
  { id: "food", src: PROMO.p73, label: "جعان؟" },
  { id: "offers", src: PROMO.p74, label: "عروض" },
  { id: "market", src: PROMO.p72, label: "البقالة" },
  { id: "pharmacy", src: PROMO.p71, label: "الصيدلية" },
  { id: "arrived", src: PROMO.p68, label: "طلبك وصل" },
  { id: "oneclick", src: PROMO.p70, label: "ضغطة واحدة" },
  { id: "fast-en", src: PROMO.p77, label: "Fast Delivery" },
  { id: "home-en", src: PROMO.p79, label: "All your home needs" },
];

/** Retained illustrated introduction shown after the video launch cover. */
export const ONBOARDING_SLIDES = [
  { id: "egypt", image: PROMO.p76, title: "توصيل لكل محافظات مصر" },
  { id: "shops", image: PROMO.p72, title: "اشتري أونلاين من محلات مدينتك" },
  { id: "delivery", image: PROMO.p69, title: "توصيل سريع وتتبع لحظة بلحظة" },
];
