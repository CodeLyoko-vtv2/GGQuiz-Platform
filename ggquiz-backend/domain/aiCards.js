// Tách văn bản thành câu rồi cắt mỗi câu thành một thẻ (thuật ngữ / định nghĩa). Hàm thuần túy;
// `random` truyền vào để kiểm thử cho kết quả cố định (mặc định Math.random như trước).

function splitIntoSentences(text) {
  return String(text || "")
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?。！？])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean)
    .map((sentence) => sentence.replace(/[.!?。！？]+$/g, "").trim())
    .filter((sentence) => sentence.length >= 12);
}

function pickSentences(sentences, random = Math.random) {
  if (sentences.length === 0) return [];

  const shuffled = [...sentences].sort(() => random() - 0.5);
  const targetCount = Math.min(5, Math.max(3, shuffled.length));
  const mediumPreferred = shuffled.filter(
    (sentence) => sentence.length >= 20 && sentence.length <= 180
  );

  const pool = mediumPreferred.length >= 3 ? mediumPreferred : shuffled;
  return pool.slice(0, Math.min(targetCount, pool.length));
}

function splitSentenceToCard(sentence, random = Math.random) {
  const words = sentence.split(" ").filter(Boolean);

  if (words.length < 2) {
    const mid = Math.max(1, Math.floor(sentence.length / 2));
    return {
      term: sentence.slice(0, mid).trim(),
      definition: sentence.slice(mid).trim() || sentence.slice(0, mid).trim(),
    };
  }

  const minCut = 1;
  const maxCut = words.length - 1;
  const cutAt = Math.floor(random() * (maxCut - minCut + 1)) + minCut;

  return {
    term: words.slice(0, cutAt).join(" "),
    definition: words.slice(cutAt).join(" "),
  };
}

module.exports = { splitIntoSentences, pickSentences, splitSentenceToCard };
