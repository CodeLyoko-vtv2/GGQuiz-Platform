// Viền trên và trái của mặt cắt, lặp lại lùi ra sau thành các khía của ổ bánh
const RIM = "M9.600 14.600V12.600L8.200 11.200V8.800L11 6H17L19.800 8.800";

/**
 * Biểu trưng "Bánh mì chuyển ngữ" của Valorant: ổ bánh mì gối vát cạnh, một lát cắt rời phía trước và
 * đường mạch laser đỏ cắt ngang (màu ở styles/breadSlice.css). Fantasy dùng GiSlicedBread.
 */
function BanhMiLogo({ className = "h-5 w-5", ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
      data-icon="banh-mi"
      {...props}
    >
      <g fill="none" stroke="currentColor" strokeLinejoin="bevel">
        <path d={RIM} strokeWidth="1.600" transform="translate(-2.900 -2.400)" />
        <path d={RIM} strokeWidth="1.700" transform="translate(-5.600 -4.800)" />
      </g>
      <path d="M8.200 8.800 11 6H17L19.800 8.800V11.200L18.400 12.600V14.600H9.600V12.600L8.200 11.200Z" />
      <path d="M9.200 19.200 13 17.200H20.600L23 19.200 19.400 21H12.200Z" />
      <path d="M9.200 20.400 12.200 22.200H19.400L23 20.400V21.600L19.400 23.400H12.200L9.200 21.600Z" />
      <path className="gg-bm__laser" d="M1 18H5L7 16H22.800" />
      <path className="gg-bm__node" d="M0 17.100h1.800v1.800H0ZM22.200 15.100H24v1.800h-1.800Z" />
    </svg>
  );
}

export default BanhMiLogo;
