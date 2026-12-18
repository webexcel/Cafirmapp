import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { IconButton, Modal, Portal, Text } from 'react-native-paper';
import SearchBar from './SearchBar';
import { colors } from '../theme';

export interface PickerItem {
  key: string;
  label: string;
  /** Extra text to match when searching (e.g. a client's full legal name) */
  searchText?: string;
  /** Small grey line under the label (e.g. a role) */
  sublabel?: string;
}

interface Props {
  /** Field label shown above the input. Omit when the screen renders its own. */
  label?: string;
  /** Title of the popup list; defaults to "Select <label>" */
  title?: string;
  value: string;
  placeholder: string;
  items: PickerItem[];
  onSelect: (key: string) => void;
  /** Key of the current selection, marked with a tick in the list */
  selectedKey?: string;
  error?: string | boolean;
  required?: boolean;
  disabled?: boolean;
  searchPlaceholder?: string;
  /** Custom trigger instead of the default input box; call open() to show the list */
  renderTrigger?: (open: () => void) => React.ReactNode;
}

// A dropdown field that opens a searchable list, for long lists like clients.
const SearchablePicker: React.FC<Props> = ({
  label, title, value, placeholder, items, onSelect, selectedKey, error, required = true, disabled = false,
  searchPlaceholder = 'Search...', renderTrigger,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) => `${i.label} ${i.searchText || ''}`.toLowerCase().includes(q));
  }, [items, query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  const openList = () => { if (!disabled) setOpen(true); };
  const heading = title || (label ? `Select ${label.toLowerCase()}` : placeholder);

  return (
    <View>
      {label ? <Text style={styles.label}>{label}{required ? ' *' : ''}</Text> : null}
      {renderTrigger ? renderTrigger(openList) : (
        <Pressable
          onPress={openList}
          disabled={disabled}
          style={[styles.field, error ? { borderColor: colors.error } : null, disabled && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityLabel={`${label || placeholder}: ${value || placeholder}`}
        >
          <Text style={[styles.fieldText, !value && { color: colors.disabled }]} numberOfLines={1}>
            {value || placeholder}
          </Text>
          <IconButton icon="magnify" size={18} iconColor={colors.textSecondary} style={styles.fieldIcon} />
        </Pressable>
      )}
      {typeof error === 'string' && error ? <Text style={styles.error}>{error}</Text> : null}

      <Portal>
        <Modal visible={open} onDismiss={close} contentContainerStyle={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{heading}</Text>
            <IconButton icon="close" size={22} onPress={close} accessibilityLabel="Close" />
          </View>
          <SearchBar value={query} onChangeText={setQuery} placeholder={searchPlaceholder} />
          <Text style={styles.count}>
            {filtered.length} of {items.length}
          </Text>
          <FlatList
            data={filtered}
            keyExtractor={(i) => i.key}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={20}
            ItemSeparatorComponent={() => <View style={styles.sep} />}
            ListEmptyComponent={<Text style={styles.empty}>No matches for "{query}"</Text>}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => { onSelect(item.key); close(); }}
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.background }]}
              >
                <View style={styles.rowTextWrap}>
                  <Text style={[styles.rowText, item.key === selectedKey && styles.rowSelected]}>{item.label}</Text>
                  {item.sublabel ? <Text style={styles.rowSub}>{item.sublabel}</Text> : null}
                </View>
                {item.key === selectedKey ? <IconButton icon="check" size={18} iconColor={colors.primary} style={styles.fieldIcon} /> : null}
              </Pressable>
            )}
          />
        </Modal>
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6, marginTop: 14 },
  field: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 8, backgroundColor: colors.surface,
    paddingLeft: 14, minHeight: 48, flexDirection: 'row', alignItems: 'center',
  },
  fieldText: { flex: 1, fontSize: 14, color: colors.text },
  fieldIcon: { margin: 0 },
  error: { fontSize: 12, color: colors.error, marginTop: 4 },
  sheet: {
    backgroundColor: colors.surface, marginHorizontal: 16, borderRadius: 12,
    padding: 16, paddingTop: 8, height: '80%',
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  count: { fontSize: 12, color: colors.textSecondary, marginTop: 8, marginBottom: 4 },
  row: { paddingVertical: 14, paddingHorizontal: 4, flexDirection: 'row', alignItems: 'center' },
  rowTextWrap: { flex: 1 },
  rowText: { fontSize: 14, color: colors.text },
  rowSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  rowSelected: { fontWeight: '700', color: colors.primary },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: 24 },
});

export default SearchablePicker;
