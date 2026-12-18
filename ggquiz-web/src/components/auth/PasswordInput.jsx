import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { inputClass } from "../../utils/authForm";
import { t } from "../../i18n";

function PasswordInput(props) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="relative">
      <input {...props} type={visible ? "text" : "password"} className={`${inputClass} pr-12`} />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? t("Ẩn mật khẩu") : t("Hiện mật khẩu")}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-gg-muted hover:text-gg-accent"
      >
        <Icon className="h-4 w-4" />
      </button>
    </div>
  );
}

export default PasswordInput;
