import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

export default function RootLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="create-room" />
        <Stack.Screen name="lobby/[roomId]" />
        <Stack.Screen name="swipe/[roomId]" />
        <Stack.Screen name="match/[roomId]" />
      </Stack>
      <StatusBar style="light" />
    </>
  );
}
