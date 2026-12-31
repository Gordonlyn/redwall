import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet } from 'react-native';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: '#FFFFFF',
        tabBarInactiveTintColor: '#666666',
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarItemStyle: styles.tabBarItem,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: '认识自己',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" color={color} size={size ?? 24} />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: '认识世界',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="earth-outline" color={color} size={size ?? 24} />
          ),
        }}
      />
      <Tabs.Screen
        name="action"
        options={{
          title: '改造世界',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="flash-outline" color={color} size={size ?? 24} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#000000',
    borderTopColor: '#000000',
    borderTopWidth: StyleSheet.hairlineWidth,
    ...Platform.select({
      android: { elevation: 0 },
      default: {},
    }),
  },
  tabBarLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  tabBarItem: {
    paddingTop: 4,
  },
});
