import { useCallback, useEffect, useState } from "react";
import { Alert, Segmented, Space, Table } from "antd";
import api from "../../api/client";
import useRemote from "../../hooks/useRemote";
import { STATUS_OPTIONS } from "../../domain/support";

/**
 * Bảng dùng chung của hai tab: lọc theo trạng thái, phân trang ở máy chủ.
 * `columns(reload)` dựng cột; `path` là API, `rowsKey` là tên danh sách trong phản hồi.
 */
export default function SupportTable({ path, rowsKey, columns, filters, params, emptyText }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [status, setStatus] = useState("pending");
  const paramsKey = JSON.stringify(params || {});

  const load = useCallback(
    async () => (await api.get(path, { params: { page, pageSize, status, ...JSON.parse(paramsKey) } })).data,
    [path, page, pageSize, status, paramsKey]
  );
  const { data, error, loading, reload } = useRemote(load);
  const rows = data?.[rowsKey] || [];

  // Đổi bộ lọc thì về trang đầu; xử lý xong mục cuối của một trang thì lùi một trang
  useEffect(() => setPage(1), [paramsKey]);
  // Cố ý chỉ chạy khi có dữ liệu mới: thêm `page` sẽ lùi trang ngay lúc người dùng vừa bấm sang trang chưa kịp tải
  useEffect(() => {
    if (data && !rows.length && page > 1) setPage(page - 1);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Segmented
          value={status}
          onChange={(value) => {
            setPage(1);
            setStatus(value);
          }}
          options={[...STATUS_OPTIONS, { value: "", label: "Tất cả" }]}
        />
        {filters}
      </Space>
      {error ? <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} /> : null}
      <Table
        rowKey="id"
        loading={loading}
        dataSource={rows}
        columns={columns(reload)}
        scroll={{ x: 1100 }}
        locale={{ emptyText }}
        pagination={{
          current: page,
          pageSize,
          total: data?.total || 0,
          showSizeChanger: true,
          pageSizeOptions: [10, 20, 50],
          onChange: (next, size) => {
            setPage(next);
            setPageSize(size);
          },
        }}
      />
    </>
  );
}
