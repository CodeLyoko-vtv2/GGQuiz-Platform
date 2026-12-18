// Câu riêng của app mobile (chưa có trong từ điển web). Khóa là câu tiếng Việt như web.
import en from "./en";
import ja from "./ja";
import ko from "./ko";
import zh from "./zh";

type Messages = Record<string, string | { one?: string; other: string }>;
const all: Record<string, Messages> = { en, zh, ko, ja };
export default all;
