import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  InputAccessoryView,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { colors } from '../lib/theme';
import { t } from '../lib/i18n';

const ACCESSORY_ID = 'keyboard-done-bar';
// 入力欄とキーボードの間にあける余白
const GAP = 16;

const KeyboardCtx = createContext(null);

// 入力欄がキーボードで隠れないように、自動でスクロールする ScrollView
export function KeyboardAwareScroll({ children, contentContainerStyle, ...rest }) {
  const scrollRef = useRef(null);
  const offsetY = useRef(0);
  const focusedRef = useRef(null);
  const keyboardHeight = useRef(0);
  const [padding, setPadding] = useState(0);
  const { height: windowHeight } = useWindowDimensions();

  // 入力欄の下端がキーボードより下にあれば、その分だけスクロールする
  const ensureVisible = useCallback(
    (inputRef) => {
      const kb = keyboardHeight.current;
      if (!inputRef?.current || !kb) return;
      inputRef.current.measureInWindow((x, y, w, h) => {
        const visibleBottom = windowHeight - kb - GAP;
        const overflow = y + h - visibleBottom;
        if (overflow > 0) {
          scrollRef.current?.scrollTo({ y: offsetY.current + overflow, animated: true });
        }
      });
    },
    [windowHeight]
  );

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, (e) => {
      keyboardHeight.current = e.endCoordinates.height;
      setPadding(e.endCoordinates.height);
      // 余白が反映されてからスクロールする
      setTimeout(() => ensureVisible(focusedRef.current), 120);
    });
    const hide = Keyboard.addListener(hideEvent, () => {
      keyboardHeight.current = 0;
      setPadding(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, [ensureVisible]);

  const ctx = {
    onFocus(inputRef) {
      focusedRef.current = inputRef;
      // キーボードがすでに出ているとき（別の欄に移ったとき）
      if (keyboardHeight.current) setTimeout(() => ensureVisible(inputRef), 50);
    },
    onGrow(inputRef) {
      if (focusedRef.current === inputRef) ensureVisible(inputRef);
    },
  };

  return (
    <KeyboardCtx.Provider value={ctx}>
      <ScrollView
        ref={scrollRef}
        onScroll={(e) => {
          offsetY.current = e.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={[contentContainerStyle, padding ? { paddingBottom: padding + 40 } : null]}
        {...rest}
      >
        {children}
      </ScrollView>
      {Platform.OS === 'ios' && (
        <InputAccessoryView nativeID={ACCESSORY_ID}>
          <View style={styles.bar}>
            <Pressable onPress={Keyboard.dismiss} hitSlop={10} style={styles.doneBtn}>
              <Text style={styles.doneText}>{t('完了', 'Done')}</Text>
            </Pressable>
          </View>
        </InputAccessoryView>
      )}
    </KeyboardCtx.Provider>
  );
}

// 見やすい入力欄。KeyboardAwareScroll の中で使うと、キーボードで隠れない
export function Field({ style, multiline, onFocus, onBlur, ...rest }) {
  const ctx = useContext(KeyboardCtx);
  const ref = useRef(null);
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      ref={ref}
      multiline={multiline}
      placeholderTextColor={colors.faint}
      inputAccessoryViewID={ACCESSORY_ID}
      onFocus={(e) => {
        setFocused(true);
        ctx?.onFocus(ref);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      onContentSizeChange={multiline ? () => ctx?.onGrow(ref) : undefined}
      style={[styles.input, multiline && styles.multiline, focused && styles.inputFocused, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    backgroundColor: colors.bg,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 17,
    color: colors.text,
  },
  inputFocused: {
    borderColor: colors.water,
    backgroundColor: '#FFFFFF',
  },
  multiline: {
    minHeight: 110,
    paddingTop: 12,
    textAlignVertical: 'top',
    lineHeight: 24,
  },
  bar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    backgroundColor: '#F1F1F3',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#C9C9CE',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  doneBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  doneText: {
    color: colors.water,
    fontSize: 17,
    fontWeight: '700',
  },
});
