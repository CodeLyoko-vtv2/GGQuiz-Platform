/** Vòng sóng âm quanh Siêu thú; `active` thì lan ra (styles/roleplay.css). */
function SoundWave({ active }) {
  return (
    <span className="gg-rp-wave" data-active={active || undefined} aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
  );
}

export default SoundWave;
