/** Chia thành từng đợt `size` phần tử để mỗi yêu cầu gửi thư không quá lâu. */
export function inBatches(list, size) {
  return Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
}

/** Đợt tối đa `maxCount` phần tử và `maxSize` tổng dung lượng; phần tử quá lớn đi riêng một đợt. */
export function batchesBySize(list, maxCount, maxSize, sizeOf) {
  const batches = [];
  let size = 0;
  list.forEach((item) => {
    const batch = batches[batches.length - 1];
    if (!batch || batch.length >= maxCount || size + sizeOf(item) > maxSize) {
      batches.push([item]);
      size = sizeOf(item);
    } else {
      batch.push(item);
      size += sizeOf(item);
    }
  });
  return batches;
}
