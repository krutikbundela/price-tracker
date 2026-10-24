import { StyleSheet, type TextStyle } from 'react-native';
import {
  themes,
  palette,
  typography,
  layout,
  breakpoint,
  radius,
  border,
  size,
  elevation,
  type ThemeName,
} from '@price-tracker/design-tokens';
export function nativeThemeStyles(theme: ThemeName, width: number) {
  const color = themes[theme];
  const text = (name: keyof typeof typography): TextStyle => ({
    fontSize: typography[name].size,
    lineHeight: typography[name].lineHeight,
    fontWeight: String(typography[name].weight) as '400' | '600' | '700',
    letterSpacing: typography[name].letterSpacing,
    color: color['color.text.primary'],
  });
  const inset =
    width >= breakpoint.wide
      ? layout.pageInset.wide
      : width >= breakpoint.medium
        ? layout.pageInset.medium
        : layout.pageInset.compact;
  const shadow = elevation.native.low;
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: color['color.background.page'] },
    content: { padding: inset, gap: layout.stackGap, flexGrow: 1 },
    title: text('page'),
    body: text('body'),
    label: text('label'),
    meta: { ...text('meta'), color: color['color.text.secondary'] },
    themeChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: layout.inlineGap },
    choice: {
      minHeight: size.native.target.minimum,
      minWidth: size.native.target.minimum,
      paddingHorizontal: layout.controlPaddingInline,
      paddingVertical: layout.controlPaddingBlock,
      borderWidth: border.width.default,
      borderColor: color['color.border.control'],
      borderRadius: radius.control,
      backgroundColor: color['color.background.surface'],
    },
    selected: {
      borderWidth: border.width.emphasis,
      borderColor: color['color.selection.border'],
      backgroundColor: color['color.selection.background'],
    },
    selectedLabel: { ...text('label'), color: color['color.selection.foreground'] },
    surface: {
      backgroundColor: color['color.background.surface'],
      borderRadius: radius.card,
      padding: layout.cardPadding.compact,
      shadowColor: theme === 'light' ? themes.light['color.text.primary'] : palette.black,
      shadowOffset: shadow.offset,
      shadowOpacity: shadow.opacity[theme === 'light' ? 0 : 1],
      shadowRadius: shadow.radius,
      elevation: shadow.android,
    },
  });
}
