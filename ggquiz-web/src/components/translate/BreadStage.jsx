import BreadSlice from "./BreadSlice";

/** Mặt bàn với một lát bánh lớn: khung chung của các tab Hình ảnh, Tài liệu và Trang web. */
function BreadStage({ icon: Icon, title, busy = false, pulse = "", children }) {
  return (
    <div className="gg-bread-board flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-4 sm:px-4">
      <BreadSlice className="mx-auto w-full max-w-3xl shrink-0" busy={busy} pulse={pulse}>
        <p className="gg-loaf-title">
          <Icon className="h-4 w-4" />
          {title}
        </p>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 py-3 text-center">{children}</div>
      </BreadSlice>
    </div>
  );
}

export default BreadStage;
