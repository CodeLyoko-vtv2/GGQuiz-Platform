/**
 * Tủ sách 2.5D của một kệ (styles/bookshelf.css): Fantasy là tủ gỗ cổ, Valorant là holo-rack dữ liệu.
 * Tủ vẽ sẵn 55 gáy sách; số gáy đầu tiên (đọc từ trái sang, từ tầng trên xuống) bằng số sách điện tử
 * trong kệ là "sách thật": rê chuột thì cùng nghiêng 27.5° ra phía người xem. Chỉ để trang trí.
 */

// Số gáy mỗi tầng
const TIERS = [19, 17, 19];
// Hai cuốn thật đầu tiên cao, dày hơn một chút và có tên sách trên gáy
const TITLED_WIDTH = 22;

// Cùng một kệ luôn ra cùng một cách xếp
function random(seed) {
  let value = (seed % 2147483646) + 1;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

function Bookcase({ seed, code, bookCount = 0, titles = [] }) {
  const next = random(seed * 997 + 13);
  let slot = 0;
  const tiers = TIERS.map((count) =>
    Array.from({ length: count }, () => {
      const index = slot++;
      const width = Math.round(10 + next() * 11);
      const height = Math.round(64 + next() * 30);
      const tone = Math.floor(next() * 6);
      const real = index < bookCount;
      const title = real && index < 2 ? titles[index] : undefined;
      // Gáy có tên thì cao và dày hơn để đọc được nhiều chữ hơn
      return { index, real, title, tone, height: title ? 94 : height, width: title ? TITLED_WIDTH : width };
    })
  );

  return (
    <span className="gg-case" aria-hidden="true">
      <span className="gg-case__crown">
        <span className="gg-case__code">RACK-{code}</span>
      </span>
      <span className="gg-case__body">
        {tiers.map((books, tier) => (
          <span key={tier} className="gg-case__tier">
            <span className="gg-case__row">
              {books.map((book) => (
                <span
                  key={book.index}
                  className="gg-book"
                  data-tone={book.tone}
                  data-real={book.real || undefined}
                  style={{ flexGrow: book.width, "--h": `${book.height}%`, "--i": book.index }}
                >
                  {book.title ? <span className="gg-book__title">{book.title}</span> : null}
                </span>
              ))}
            </span>
            <span className="gg-case__board" />
          </span>
        ))}
      </span>
      <span className="gg-case__base" />
    </span>
  );
}

export default Bookcase;
