import { Stack } from "expo-router";
import { COLORS } from "@/constants/Colors";

export default function DungeonsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: COLORS.background },
        headerTintColor: COLORS.text,
        headerTitleStyle: { fontFamily: "Cinzel_700Bold", fontSize: 18, color: COLORS.text },
        contentStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: "Dungeons" }} />
    </Stack>
  );
}
