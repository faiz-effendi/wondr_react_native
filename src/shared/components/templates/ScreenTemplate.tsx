import type { Key, ReactNode } from 'react';
import type { ScrollViewProps, StyleProp, ViewStyle } from 'react-native';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import useScreenStyles from '../../hooks/useScreenStyles';
import { globalStyles } from '../../theme/globalStyles';
import ScreenHeader from '../organisms/ScreenHeader';

const createStyles = () => StyleSheet.create({
  keyboard: { flex: 1 },
});

interface ScreenTemplateProps {
  title: string;
  onBack?: () => void;
  backLabel?: string;
  headerRight?: ReactNode;
  /** 'large' is the grey Bantuan / Pengaturan Kartu header. */
  headerVariant?: 'default' | 'large';
  /** Large header only: content under the title. */
  headerContent?: ReactNode;
  /** Large header only: back row height in design units. */
  headerBackHeight?: number;
  headerStyle?: StyleProp<ViewStyle>;
  /** 'fixed': the header stays above the scroll area. 'scroll': it scrolls with the content (large headers today). */
  headerPlacement?: 'fixed' | 'scroll';
  /** 'scroll' wraps the children in a ScrollView. 'none' renders them as they are, for screens with their own FlatList. */
  body?: 'scroll' | 'none';
  /** Wrap the body (and the footer) in a KeyboardAvoidingView, as the form screens do. */
  keyboardAvoiding?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** Extra ScrollView props: style, keyboardShouldPersistTaps, showsVerticalScrollIndicator. */
  scrollProps?: Omit<ScrollViewProps, 'children' | 'contentContainerStyle'>;
  /** React key for the ScrollView: a new key remounts it, which resets the scroll position. */
  scrollKey?: Key;
  /** Pass a ScreenFooter. Without a footer the scroll content gets the bottom safe area plus 24. */
  footer?: ReactNode;
  /** Rendered last, outside the scroll area: dialogs and sheets. */
  overlay?: ReactNode;
  children: ReactNode;
}

/** Screen skeleton: safe area, header, scroll area, keyboard handling and footer. */
export default function ScreenTemplate({
  title, onBack, backLabel, headerRight, headerVariant = 'default', headerContent, headerBackHeight, headerStyle,
  headerPlacement = 'fixed', body = 'scroll', keyboardAvoiding = false, contentContainerStyle, scrollProps, scrollKey,
  footer, overlay, children,
}: ScreenTemplateProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const large = headerVariant === 'large';
  const headerScrolls = headerPlacement === 'scroll';

  const header = (
    <ScreenHeader
      title={title}
      onBack={onBack}
      backLabel={backLabel}
      right={headerRight}
      variant={headerVariant}
      topInset={large ? insets.top : undefined}
      backHeight={headerBackHeight}
      style={headerStyle}
    >
      {headerContent}
    </ScreenHeader>
  );

  const content = body === 'scroll' ? (
    <ScrollView
      key={scrollKey}
      {...scrollProps}
      contentContainerStyle={[contentContainerStyle, footer === undefined && { paddingBottom: insets.bottom + 24 * unit }]}
    >
      {headerScrolls ? header : null}
      {children}
    </ScrollView>
  ) : children;

  const main = keyboardAvoiding ? (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.keyboard}>
      {content}
      {footer}
    </KeyboardAvoidingView>
  ) : (
    <>
      {content}
      {footer}
    </>
  );

  return (
    <View style={[globalStyles.screen, !headerScrolls && { paddingTop: insets.top + 4 * unit }]}>
      {headerScrolls ? null : header}
      {main}
      {overlay}
    </View>
  );
}
