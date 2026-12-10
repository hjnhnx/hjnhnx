// The 63 provinces and cities (before the 2025 merger), in the order "Dẫn đoàn" rides through them:
// from Hà Giang at the northern tip, down the country, to Cà Mau.

export const PROVINCES = [
  "Hà Giang",
  "Cao Bằng",
  "Lào Cai",
  "Lai Châu",
  "Điện Biên",
  "Sơn La",
  "Yên Bái",
  "Tuyên Quang",
  "Bắc Kạn",
  "Lạng Sơn",
  "Thái Nguyên",
  "Phú Thọ",
  "Vĩnh Phúc",
  "Hà Nội",
  "Bắc Giang",
  "Quảng Ninh",
  "Bắc Ninh",
  "Hưng Yên",
  "Hải Dương",
  "Hải Phòng",
  "Thái Bình",
  "Hà Nam",
  "Nam Định",
  "Hòa Bình",
  "Ninh Bình",
  "Thanh Hóa",
  "Nghệ An",
  "Hà Tĩnh",
  "Quảng Bình",
  "Quảng Trị",
  "Thừa Thiên Huế",
  "Đà Nẵng",
  "Quảng Nam",
  "Quảng Ngãi",
  "Kon Tum",
  "Gia Lai",
  "Bình Định",
  "Phú Yên",
  "Đắk Lắk",
  "Đắk Nông",
  "Khánh Hòa",
  "Lâm Đồng",
  "Ninh Thuận",
  "Bình Thuận",
  "Bình Phước",
  "Đồng Nai",
  "Bà Rịa - Vũng Tàu",
  "Bình Dương",
  "Tây Ninh",
  "TP Hồ Chí Minh",
  "Long An",
  "Tiền Giang",
  "Bến Tre",
  "Đồng Tháp",
  "An Giang",
  "Vĩnh Long",
  "Trà Vinh",
  "Cần Thơ",
  "Hậu Giang",
  "Kiên Giang",
  "Sóc Trăng",
  "Bạc Liêu",
  "Cà Mau",
] as const;

/** A province is crossed every this many points when leading a convoy… */
export const PLACE_EVERY = 500;
/** … so a score says how far the convoy got: provinces crossed, the last one's name, and whether it went the
 * whole way (the "Xuyên Việt" badge, for all 63). */
export function convoyReach(score: number) {
  const n = Math.floor(Math.max(0, score) / PLACE_EVERY);
  return { n, name: n > 0 ? PROVINCES[(n - 1) % PROVINCES.length] : "", whole: n >= PROVINCES.length };
}
export const XUYEN_VIET = "🏅";
