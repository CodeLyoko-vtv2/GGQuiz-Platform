import { useLocalSearchParams } from "expo-router";
import { ProfileView } from "../../components/profile/ProfileView";
import { Screen } from "../../components/ui/Screen";

export default function PublicProfile() {
  const { username } = useLocalSearchParams<{ username: string }>();
  return (
    <Screen>
      <ProfileView username={String(username)} />
    </Screen>
  );
}
