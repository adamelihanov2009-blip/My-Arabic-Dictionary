import React from 'react';
import {Pressable, StyleSheet, Text, TextInput, View, type TextInputProps} from 'react-native';
import {colors} from './theme';
export function Screen({title, subtitle, children}: {title: string; subtitle?: string; children: React.ReactNode}): React.JSX.Element {
  return <View style={s.screen}><View style={s.header}><Text style={s.title}>{title}</Text>{subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}</View>{children}</View>;
}
export function Button({title, onPress, secondary = false, disabled = false}: {title: string; onPress: () => void; secondary?: boolean; disabled?: boolean}): React.JSX.Element {
  return <Pressable onPress={onPress} disabled={disabled} style={[s.button, secondary && s.secondary, disabled && s.disabled]}><Text style={[s.buttonText, secondary && s.secondaryText]}>{title}</Text></Pressable>;
}
export function Field(props: TextInputProps): React.JSX.Element {
  return <TextInput placeholderTextColor={colors.muted} style={[s.input, props.multiline && {minHeight: 84, textAlignVertical: 'top'}]} {...props}/>;
}
export function Empty({text}: {text: string}): React.JSX.Element {
  return <View style={s.empty}><Text style={s.emptyText}>{text}</Text></View>;
}
const s = StyleSheet.create({
  screen: {flex: 1, paddingHorizontal: 20, paddingTop: 18, backgroundColor: colors.background},
  header: {marginBottom: 18}, title: {fontSize: 27, fontWeight: '700', color: colors.text, letterSpacing: -0.5},
  subtitle: {fontSize: 13, color: colors.muted, marginTop: 5}, button: {backgroundColor: colors.accent, borderRadius: 13, paddingVertical: 13, paddingHorizontal: 16, alignItems: 'center', marginVertical: 5},
  buttonText: {color: '#FFF', fontWeight: '700', fontSize: 14}, secondary: {backgroundColor: colors.accentSoft}, secondaryText: {color: colors.accent}, disabled: {opacity: 0.45},
  input: {backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 12, color: colors.text, fontSize: 15, marginBottom: 10},
  empty: {padding: 24, backgroundColor: colors.surface, borderRadius: 16, alignItems: 'center'}, emptyText: {color: colors.muted, textAlign: 'center', lineHeight: 21},
});
