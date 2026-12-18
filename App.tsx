import React, {useEffect, useState} from 'react';
import {ActivityIndicator, StatusBar, StyleSheet, Text, View} from 'react-native';
import {NavigationContainer, DarkTheme, DefaultTheme} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {DictionaryScreen} from './src/screens/DictionaryScreen';
import {ReviewScreen} from './src/screens/ReviewScreen';
import {TrainerScreen} from './src/screens/TrainerScreen';
import {SettingsScreen} from './src/screens/SettingsScreen';
import {initDatabase} from './src/db/database';
import {colors} from './src/ui/theme';

export type RootTabParamList = {
  Dictionary: undefined;
  Review: undefined;
  Trainer: undefined;
  Settings: undefined;
};
const Tab = createBottomTabNavigator<RootTabParamList>();

export default function App(): React.JSX.Element {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    initDatabase().then(() => setReady(true)).catch((e: unknown) =>
      setError(e instanceof Error ? e.message : 'Не удалось открыть базу данных'),
    );
  }, []);

  if (!ready) {
    return <SafeAreaProvider><View style={styles.center}>
      {error ? <Text style={styles.error}>{error}</Text> : <ActivityIndicator size="large" color={colors.accent} />}
      {!error && <Text style={styles.muted}>Подготовка словаря…</Text>}
    </View></SafeAreaProvider>;
  }

  return <SafeAreaProvider>
    <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
    <NavigationContainer theme={{...DefaultTheme, colors: {...DefaultTheme.colors, background: colors.background, card: colors.surface, text: colors.text, border: colors.border, primary: colors.accent}}}>
      <Tab.Navigator screenOptions={{
        headerShown: false, tabBarActiveTintColor: colors.accent, tabBarInactiveTintColor: colors.muted,
        tabBarStyle: styles.tabBar, tabBarLabelStyle: styles.tabLabel,
      }}>
        <Tab.Screen name="Dictionary" component={DictionaryScreen} options={{title: 'Словарь', tabBarLabel: 'Словарь'}} />
        <Tab.Screen name="Review" component={ReviewScreen} options={{title: 'Повторение', tabBarLabel: 'Повторение'}} />
        <Tab.Screen name="Trainer" component={TrainerScreen} options={{title: 'Чат-тренажёр', tabBarLabel: 'Чат-тренажёр'}} />
        <Tab.Screen name="Settings" component={SettingsScreen} options={{title: 'Настройки', tabBarLabel: 'Настройки'}} />
      </Tab.Navigator>
    </NavigationContainer>
  </SafeAreaProvider>;
}
const styles = StyleSheet.create({
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, padding: 24},
  muted: {color: colors.muted, marginTop: 12}, error: {color: colors.danger, textAlign: 'center'},
  tabBar: {height: 64, paddingTop: 7, paddingBottom: 7, backgroundColor: colors.surface, borderTopColor: colors.border},
  tabLabel: {fontSize: 11, fontWeight: '600'},
});
