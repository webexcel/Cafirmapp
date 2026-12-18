import React, { useState } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Text, TextInput, Button, IconButton } from 'react-native-paper';
import { colors } from '../../../theme';
import AppHeader from '../../../components/AppHeader';
import EmptyState from '../../../components/EmptyState';
import ConfirmDialog from '../../../components/ConfirmDialog';
import OverlayLoader from '../../../components/OverlayLoader';
import { useMenuConfig } from '../hooks/useConfig';
import { useSelector } from 'react-redux';
import { RootState } from '../../../app/store';
import { useNavigation } from '@react-navigation/native';
import SearchablePicker from '../../../components/SearchablePicker';

const MenuScreen: React.FC = () => {
  const user = useSelector((s: RootState) => s.auth.user);
  const navigation = useNavigation<any>();
  const { list, parentMenus, addMutation, deleteMutation } = useMenuConfig();

  const [menuType, setMenuType] = useState<'0' | '1'>('0'); // 0=parent, 1=child
  const [menuName, setMenuName] = useState('');
  const [parentId, setParentId] = useState('');
  const [subMenuName, setSubMenuName] = useState('');
  const [typeMenuVisible, setTypeMenuVisible] = useState(false);
  const [parentMenuVisible, setParentMenuVisible] = useState(false);
  const [deleteItem, setDeleteItem] = useState<any>(null);

  const selectedParent = (parentMenus.data || []).find((p: any) => String(p.menu_id) === parentId);

  if (user?.role !== 1) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Menu Config" showBack />
        <View style={styles.accessDenied}>
          <Text style={styles.accessDeniedText}>Access Denied</Text>
          <Text style={styles.accessDeniedSub}>You do not have permission to access this screen.</Text>
          <Button mode="contained" onPress={() => navigation.goBack()} style={styles.backBtn}>
            Go Back
          </Button>
        </View>
      </View>
    );
  }

  const handleAdd = () => {
    if (menuType === '0' && !menuName.trim()) return;
    if (menuType === '1' && (!parentId || !subMenuName.trim())) return;

    addMutation.mutate(
      {
        type: menuType,
        parent_id: menuType === '1' ? parentId : null,
        menu_name: menuType === '0' ? menuName.trim() : subMenuName.trim(),
        user_id: user?.employee_id,
      },
      { onSuccess: () => { setMenuName(''); setSubMenuName(''); setParentId(''); } },
    );
  };

  const handleDelete = () => {
    if (deleteItem) {
      deleteMutation.mutate({ menu_id: deleteItem.menu_id });
      setDeleteItem(null);
    }
  };

  const renderItem = ({ item, index }: { item: any; index: number }) => (
    <View style={[styles.row, index % 2 === 0 && styles.rowEven]}>
      <Text style={styles.sno}>{index + 1}</Text>
      <Text style={styles.itemText} numberOfLines={1}>{item.menu_name}</Text>
      <IconButton icon="delete-outline" iconColor={colors.error} size={18}
        onPress={() => setDeleteItem(item)} style={{ margin: 0 }} />
    </View>
  );

  return (
    <View style={styles.flex}>
      <AppHeader title="Menu Config" showBack />
      <OverlayLoader visible={addMutation.isPending || deleteMutation.isPending} />

      <View style={styles.addSection}>
        {/* Menu Type */}
        <Text style={styles.label}>Type</Text>
        <SearchablePicker
          title="Select menu type" value={menuType === '0' ? 'Parent Menu' : 'Sub Menu'} placeholder="Select menu type"
          selectedKey={menuType}
          items={[{ key: '0', label: 'Parent Menu' }, { key: '1', label: 'Sub Menu' }]}
          onSelect={(k) => setMenuType(k as '0' | '1')}
        />

        {menuType === '0' ? (
          <>
            <Text style={styles.label}>Menu Name</Text>
            <TextInput mode="outlined" placeholder="Enter menu name" value={menuName} onChangeText={setMenuName}
              style={styles.addInput} outlineStyle={styles.outline} outlineColor={colors.border}
              activeOutlineColor={colors.primary} />
          </>
        ) : (
          <>
            <Text style={styles.label}>Parent Menu</Text>
            <SearchablePicker
              title="Select parent menu" value={selectedParent?.menu_name || ''} placeholder="Select parent menu" searchPlaceholder="Search menus..."
              selectedKey={parentId}
              items={(parentMenus.data || []).map((p: any) => ({ key: String(p.menu_id), label: p.menu_name }))}
              onSelect={(k) => setParentId(k)}
            />

            <Text style={styles.label}>Sub Menu Name</Text>
            <TextInput mode="outlined" placeholder="Enter sub menu name" value={subMenuName}
              onChangeText={setSubMenuName} style={styles.addInput} outlineStyle={styles.outline}
              outlineColor={colors.border} activeOutlineColor={colors.primary} />
          </>
        )}

        <Button mode="contained" onPress={handleAdd} style={styles.addBtn}
          contentStyle={{ height: 42 }} icon="plus">
          Add Menu
        </Button>
      </View>

      <FlatList
        data={list.data || []}
        keyExtractor={(item) => String(item.menu_id)}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshing={list.isRefetching}
        onRefresh={() => list.refetch()}
        ListEmptyComponent={list.isLoading ? null : <EmptyState icon="menu" title="No menus" />}
      />

      <ConfirmDialog visible={!!deleteItem} message="Delete this menu?" onConfirm={handleDelete} onCancel={() => setDeleteItem(null)} />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  addSection: { backgroundColor: colors.surface, padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  label: { fontSize: 12, fontWeight: '600', color: colors.text, marginBottom: 4, marginTop: 10 },
  addInput: { backgroundColor: colors.surface, fontSize: 14, height: 44 },
  outline: { borderRadius: 8 },
  dropdownInput: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 8, backgroundColor: colors.surface,
    paddingHorizontal: 12, paddingVertical: 12,
  },
  dropdownText: { fontSize: 14, color: colors.text },
  addBtn: { marginTop: 12, borderRadius: 8, backgroundColor: colors.primary },
  listContent: { padding: 16 },
  row: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 12,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  rowEven: { backgroundColor: colors.surface, borderRadius: 8 },
  sno: { width: 32, fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  itemText: { flex: 1, fontSize: 14, fontWeight: '500', color: colors.text },
  accessDenied: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  accessDeniedText: { fontSize: 18, fontWeight: '700', color: colors.error, marginBottom: 8 },
  accessDeniedSub: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginBottom: 20 },
  backBtn: { borderRadius: 8, backgroundColor: colors.primary },
});

export default MenuScreen;
