import { Stack } from 'expo-router';

import { FocusProvider } from '@/context/FocusContext';

export default function FocusModuleLayout() {
  return (
    <FocusProvider>
      <Stack
        screenOptions={{
          headerShown: true,
          headerStyle: { backgroundColor: '#000' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '600' },
          contentStyle: { backgroundColor: '#000' },
        }}>
        <Stack.Screen name="index" options={{ title: '专注' }} />
        <Stack.Screen name="stats" options={{ title: '专注统计' }} />
      </Stack>
    </FocusProvider>
  );
}
