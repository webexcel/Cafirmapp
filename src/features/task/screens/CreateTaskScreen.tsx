import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, TextInput, Button } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { colors } from '../../../theme';
import AppHeader from '../../../components/AppHeader';
import OverlayLoader from '../../../components/OverlayLoader';
import SearchablePicker from '../../../components/SearchablePicker';
import { useTasks } from '../hooks/useTasks';
import { clientApi } from '../../../api/clientMgmt.api';
import { taskApi } from '../../../api/task.api';
import { employeeApi } from '../../../api/employee.api';
import { masterApi } from '../../../api/master.api';
import { useSelector } from 'react-redux';
import { RootState } from '../../../app/store';
import { formatDateToYYYYMMDD } from '../../../utils/dateFormat';
import { usePermission } from '../../../context/PermissionProvider';

const schema = yup.object({
  taskName: yup.string().required('Task name is required'),
  client: yup.string().required('Client is required'),
  service: yup.string().required('Service is required'),
  priority: yup.string().required('Priority is required'),
  year: yup.string().required('Financial year is required'),
  otherService: yup.string().max(255, 'Keep it under 255 characters'),
});

// The master "Others" service: the user types the real service name for it
const isOthersService = (s: any) =>
  !!s && (/^others?$/i.test(String(s.service_name || '').trim()) || /^oth$/i.test(String(s.service_short_name || '').trim()));

const priorities = ['Low', 'Medium', 'Critical'];

const CreateTaskScreen: React.FC = () => {
  const navigation = useNavigation();
  const { addMutation } = useTasks();
  const user = useSelector((s: RootState) => s.auth.user);
  const { getOperationFlagsByName } = usePermission();
  const createFlags = getOperationFlagsByName('Create Task');

  const [clients, setClients] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [years, setYears] = useState<any[]>([]);
  const [assignError, setAssignError] = useState('');
  const [selectedEmployees, setSelectedEmployees] = useState<number[]>([]);

  const { control, handleSubmit, setValue, getValues, setError, clearErrors, watch, formState: { errors } } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { taskName: '', client: '', service: '', priority: '', year: '', otherService: '' },
  });

  const watchClient = watch('client');
  const watchService = watch('service');

  useEffect(() => {
    clientApi.getAll().then((r) => setClients(r.data.data || [])).catch(() => {});
    masterApi.getYears()
      .then((r) => {
        const list = r.data.data || [];
        setYears(list);
        // Default to the financial year (Apr–Mar) containing today
        const now = new Date();
        const fyStart = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
        const current = list.find((y: any) => {
          const m = String(y.year).match(/\d{4}|\d{2}/);
          if (!m) return false;
          return (m[0].length === 2 ? 2000 + Number(m[0]) : Number(m[0])) === fyStart;
        }) || list[list.length - 1];
        if (current) setValue('year', String(current.id));
      })
      .catch(() => setYears([]));
  }, []);

  useEffect(() => {
    if (watchClient) {
      // include_others: keep "Others" available, since each one has its own typed name
      taskApi.getServicesForTask({ client_id: watchClient, include_others: true })
        // "Others" goes last in the list
        .then((r) => setServices([...(r.data.data || [])].sort((a: any, b: any) => Number(isOthersService(a)) - Number(isOthersService(b)))))
        .catch(() => setServices([]));
      setValue('service', '');
      setSelectedEmployees([]);
    }
  }, [watchClient]);

  // A new service clears the typed name
  useEffect(() => {
    setValue('otherService', '');
    clearErrors('otherService');
  }, [watchService]);

  useEffect(() => {
    if (watchService) {
      // Everyone can assign teammates (the server hides super-admins and
      // validates the ids). Non-admins start with themselves selected.
      employeeApi.getAll()
        .then((r) => {
          const list = r.data.data || [];
          setEmployees(list);
          const isAdminUser = Number(user?.role) === 1 || Number(user?.role) === 2;
          if (!isAdminUser && user?.employee_id && list.some((e: any) => e.employee_id === user.employee_id)) {
            setSelectedEmployees((prev) => (prev.length ? prev : [user.employee_id as number]));
          }
        })
        .catch(() => setEmployees([]));
    }
  }, [watchService]);

  const selectedClient = clients.find((c) => String(c.client_id) === watchClient);
  const selectedService = services.find((s) => String(s.service_id || s.id) === watchService);
  const isOthers = isOthersService(selectedService);
  const watchOtherService = watch('otherService');

  // Task name = "<client>-<service short name>", as the web app names tasks
  // (for "Others", the typed service name). It follows the client and service
  // until the user edits it.
  const lastAutoName = useRef('');
  useEffect(() => {
    const clientName = String(selectedClient?.display_name || selectedClient?.client_name || '').trim();
    const serviceName = isOthers
      ? String(watchOtherService || '').trim()
      : String(selectedService?.service_short_name || selectedService?.service_name || '').trim();
    const suggested = clientName && serviceName ? `${clientName}-${serviceName}` : clientName;
    const current = String(getValues('taskName') || '');
    if (current === '' || current === lastAutoName.current) {
      setValue('taskName', suggested, { shouldValidate: !!suggested && !!errors.taskName });
    }
    lastAutoName.current = suggested;
  }, [selectedClient, selectedService, isOthers, watchOtherService]);
  const selectedPriority = watch('priority');
  const selectedYear = years.find((y) => String(y.id) === watch('year'));

  const toggleEmployee = (id: number) => {
    setAssignError('');
    setSelectedEmployees((prev) =>
      prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id],
    );
  };

  if (!createFlags.showCREATE) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Create Task" showBack showDrawer={false} />
        <View style={styles.accessDenied}>
          <Text style={styles.accessDeniedText}>Access Denied</Text>
          <Text style={styles.accessDeniedSub}>You do not have permission to create tasks.</Text>
          <Button mode="contained" onPress={() => navigation.goBack()} style={styles.backBtn}>
            Go Back
          </Button>
        </View>
      </View>
    );
  }

  const onSubmit = (data: any) => {
    const otherServiceName = String(data.otherService || '').trim();
    if (isOthers && !otherServiceName) {
      setError('otherService', { message: 'Enter the service name' });
      return;
    }
    if (selectedEmployees.length === 0) {
      setAssignError('Select at least one employee');
      return;
    }
    const today = formatDateToYYYYMMDD(new Date());
    addMutation.mutate(
      {
        name: data.taskName,
        client: data.client,
        service: data.service,
        ...(isOthers ? { other_service_name: otherServiceName } : {}),
        assignTo: selectedEmployees,
        assignDate: today,
        dueDate: today,
        priority: data.priority,
        year_id: data.year,
        description: '',
      },
      { onSuccess: () => navigation.goBack() },
    );
  };

  // Every select field opens a searchable list
  // A plain render function (not a component defined in render), so the
  // picker isn't remounted, and its list closed, whenever this screen re-renders.
  const renderDropdown = ({ label, menuKey, value, placeholder, items, onSelect, error }: {
    label: string; menuKey: string; value: string; placeholder: string;
    items: { key: string; label: string }[]; onSelect: (v: string) => void; error?: string;
  }) => (
    <SearchablePicker
      label={label} value={value} placeholder={placeholder} items={items}
      selectedKey={watch(menuKey as any) as string}
      onSelect={onSelect} error={error}
      searchPlaceholder={`Search ${label.toLowerCase()}...`}
    />
  );

  return (
    <View style={styles.flex}>
      <AppHeader title="Create Task" showBack showDrawer={false} />
      <OverlayLoader visible={addMutation.isPending} />

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <SearchablePicker label="Client" value={selectedClient?.display_name || selectedClient?.client_name || ''}
          placeholder="Select client" searchPlaceholder="Search clients..."
          items={clients.map((c) => ({
            key: String(c.client_id),
            label: c.display_name || c.client_name,
            searchText: c.client_name,
          }))}
          onSelect={(v) => setValue('client', v, { shouldValidate: true })} error={errors.client?.message} />

        {renderDropdown({ label: 'Service', menuKey: 'service', value: selectedService?.service_name || '', placeholder: 'Select service', items: services.map((s) => ({ key: String(s.service_id || s.id), label: s.service_name })), onSelect: (v) => setValue('service', v, { shouldValidate: true }), error: errors.service?.message })}

        {isOthers && (
          <View>
            <Text style={styles.label}>Service Name *</Text>
            <Controller
              control={control}
              name="otherService"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput mode="outlined" placeholder="Type the service name" value={value}
                  onChangeText={(t) => { onChange(t); if (t.trim()) clearErrors('otherService'); }} onBlur={onBlur}
                  maxLength={255} autoFocus
                  outlineColor={errors.otherService ? colors.error : colors.border}
                  activeOutlineColor={colors.primary} style={styles.input} outlineStyle={styles.outline} />
              )}
            />
            {errors.otherService && <Text style={styles.error}>{errors.otherService.message}</Text>}
          </View>
        )}

        <Text style={styles.label}>Task Name *</Text>
        <Controller
          control={control}
          name="taskName"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput mode="outlined" placeholder="Filled in from the client and service" value={value}
              onChangeText={onChange} onBlur={onBlur}
              outlineColor={errors.taskName ? colors.error : colors.border}
              activeOutlineColor={colors.primary} style={styles.input} outlineStyle={styles.outline} />
          )}
        />
        {errors.taskName
          ? <Text style={styles.error}>{errors.taskName.message}</Text>
          : <Text style={styles.hint}>Filled in from the client and service; you can change it.</Text>}

        {renderDropdown({ label: 'Priority', menuKey: 'priority', value: selectedPriority, placeholder: 'Select priority', items: priorities.map((p) => ({ key: p, label: p })), onSelect: (v) => setValue('priority', v, { shouldValidate: true }), error: errors.priority?.message })}

        {renderDropdown({ label: 'Financial Year', menuKey: 'year', value: selectedYear?.year || '', placeholder: years.length ? 'Select financial year' : 'No financial years available', items: years.map((y) => ({ key: String(y.id), label: String(y.year) })), onSelect: (v) => setValue('year', v, { shouldValidate: true }), error: errors.year?.message })}

        {/* Employee Selection */}
        {employees.length > 0 && (
          <View>
            <Text style={styles.label}>Assign To</Text>
            <View style={styles.empGrid}>
              {employees.map((e: any) => (
                <View
                  key={e.employee_id}
                  style={[styles.empChip, selectedEmployees.includes(e.employee_id) && styles.empChipActive]}
                >
                  <Text
                    style={[styles.empChipText, selectedEmployees.includes(e.employee_id) && { color: '#FFF' }]}
                    onPress={() => toggleEmployee(e.employee_id)}
                  >
                    {e.name}
                  </Text>
                </View>
              ))}
            </View>
            {assignError ? <Text style={styles.error}>{assignError}</Text> : null}
          </View>
        )}

        <Button mode="contained" onPress={handleSubmit(onSubmit)} style={styles.submitBtn}
          contentStyle={{ height: 48 }} labelStyle={{ fontWeight: '600' }}>
          Create Task
        </Button>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  form: { padding: 20, paddingBottom: 40 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6, marginTop: 14 },
  input: { backgroundColor: colors.surface, fontSize: 14, height: 48 },
  outline: { borderRadius: 8 },
  error: { fontSize: 12, color: colors.error, marginTop: 4 },
  hint: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  dropdownInput: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 8,
    backgroundColor: colors.surface, paddingHorizontal: 14, paddingVertical: 14,
    minHeight: 48, justifyContent: 'center',
  },
  dropdownText: { fontSize: 14, color: colors.text },
  empGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  empChip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  empChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  empChipText: { fontSize: 13, color: colors.text },
  submitBtn: { marginTop: 24, borderRadius: 8, backgroundColor: colors.primary },
  accessDenied: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  accessDeniedText: { fontSize: 18, fontWeight: '700', color: colors.error, marginBottom: 8 },
  accessDeniedSub: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginBottom: 20 },
  backBtn: { borderRadius: 8, backgroundColor: colors.primary },
});

export default CreateTaskScreen;
