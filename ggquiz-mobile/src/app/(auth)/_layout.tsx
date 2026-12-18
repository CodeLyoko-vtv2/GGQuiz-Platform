import { Stack } from "expo-router";
import { useSettings } from "../../context/SettingsContext";

export default function AuthLayout() {
  const { palette: p } = useSettings();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: p.bg } }} />;
}
