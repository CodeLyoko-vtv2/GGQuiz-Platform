/** Danh sách múi giờ IANA cho ô chọn múi giờ, kèm lọc theo thành phố, quốc gia hoặc mã GMT. */
import { COUNTRY_TIME_ZONES } from "../data/timeZoneCountries";
import { canonicalTimeZone } from "./timeZonePreference";
import { offsetMinutes } from "./zonedTime";

const MIN_OFFSET = -11 * 60;
const MAX_OFFSET = 14 * 60;

// Tên thành phố quen gọi nhưng không phải tên múi giờ
const CITY_ALIASES = {
  "Asia/Ho_Chi_Minh": "Hà Nội Sài Gòn Đà Nẵng",
  "Asia/Shanghai": "Beijing Bắc Kinh",
  "Asia/Kolkata": "Delhi Mumbai",
  "Asia/Tokyo": "Osaka Kyoto",
  "Australia/Sydney": "Canberra",
  "America/New_York": "Washington Boston",
};

// "+7", "gmt+07", "utc -3:30"
const OFFSET_QUERY = /^(?:gmt|utc)?\s*([+-])\s*(\d{1,2})(?::(\d{2}))?$/;

/** Bỏ dấu và hoa thường để gõ "viet nam" vẫn ra "Việt Nam". */
const normalize = (text) =>
  text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/_/g, " ");

/** 420 -> "GMT+07:00" */
function formatOffset(minutes) {
  const abs = Math.abs(minutes);
  const pad = (value) => String(value).padStart(2, "0");
  return `GMT${minutes < 0 ? "-" : "+"}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

const cityOf = (zone) => zone.slice(zone.lastIndexOf("/") + 1).replace(/_/g, " ");

/** Một dòng trong danh sách: "(GMT+07:00) Ho Chi Minh — Asia/Ho_Chi_Minh". */
export function timeZoneOption(zone, now) {
  const offset = offsetMinutes(zone, now);
  const city = cityOf(zone);
  return { id: zone, city, offset, label: `(${formatOffset(offset)}) ${city} — ${zone}` };
}

/** Mã múi giờ -> tên các nước dùng múi đó, theo những ngôn ngữ người dùng có thể gõ. */
function countryNames(locales) {
  const displays = [...new Set(locales)].map((locale) => new Intl.DisplayNames([locale], { type: "region" }));
  const names = new Map();
  Object.entries(COUNTRY_TIME_ZONES).forEach(([region, zones]) => {
    const label = displays.map((display) => display.of(region)).join(" ");
    zones.split(" ").forEach((zone) => names.set(zone, `${names.get(zone) ?? ""} ${label}`));
  });
  return names;
}

function supportedZones() {
  const zones = typeof Intl.supportedValuesOf === "function"
    ? Intl.supportedValuesOf("timeZone")
    : Object.values(COUNTRY_TIME_ZONES).flatMap((list) => list.split(" "));
  return new Set(["UTC", ...zones.map(canonicalTimeZone)]);
}

/**
 * Mọi múi giờ từ GMT-11:00 đến GMT+14:00, xếp theo độ lệch tại `now` (độ lệch đổi theo mùa).
 * `selected` luôn có mặt, kể cả khi trình duyệt không liệt kê nó.
 */
export function listTimeZones(now, locale, selected) {
  const zones = supportedZones();
  if (selected) zones.add(selected);
  const countries = countryNames([locale, "vi", "en"]);

  return [...zones]
    .map((zone) => {
      const option = timeZoneOption(zone, now);
      const words = [option.label, countries.get(zone) ?? "", CITY_ALIASES[zone] ?? ""];
      return { ...option, search: normalize(words.join(" ")) };
    })
    .filter((option) => option.offset >= MIN_OFFSET && option.offset <= MAX_OFFSET)
    .sort((a, b) => a.offset - b.offset || a.city.localeCompare(b.city));
}

export function filterTimeZones(options, query) {
  const needle = normalize(query).trim();
  if (!needle) return options;

  const gmt = needle.match(OFFSET_QUERY);
  // Gõ mã GMT thì so đúng độ lệch, để "+1" không kéo theo +10, +11, +12
  if (gmt) {
    const [, sign, hours, minutes] = gmt;
    return options.filter(
      ({ offset }) =>
        (offset < 0 ? "-" : "+") === sign &&
        Math.floor(Math.abs(offset) / 60) === Number(hours) &&
        (minutes === undefined || Math.abs(offset) % 60 === Number(minutes))
    );
  }
  return options.filter((option) => option.search.includes(needle));
}
