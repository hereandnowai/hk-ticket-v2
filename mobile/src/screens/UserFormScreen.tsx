import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import client from '../api/client';

const userSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().optional(),
});

type UserFormData = z.infer<typeof userSchema>;

export default function UserFormScreen({ route, navigation }: any) {
  const { role } = route.params;
  const [loading, setLoading] = useState(false);

  const { control, handleSubmit, formState: { errors } } = useForm<UserFormData>({
    resolver: zodResolver(userSchema),
    defaultValues: { name: '', email: '', password: '', phone: '' },
  });

  const onSubmit = async (data: UserFormData) => {
    setLoading(true);
    try {
      await client.post('/admin/users', { ...data, role });
      Alert.alert('Success', `${role} created successfully`);
      navigation.goBack();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Could not create user');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <Text style={styles.title}>Create New {role.toLowerCase()}</Text>
      
      <Text style={styles.label}>Full Name</Text>
      <Controller
        control={control}
        name="name"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput 
            style={[styles.input, errors.name && styles.errorInput]} 
            onBlur={onBlur}
            onChangeText={onChange}
            value={value} 
            placeholder="John Doe" 
          />
        )}
      />
      {errors.name && <Text style={styles.errorText}>{errors.name.message?.toString()}</Text>}

      <Text style={styles.label}>Email Address</Text>
      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput 
            style={[styles.input, errors.email && styles.errorInput]} 
            onBlur={onBlur}
            onChangeText={onChange}
            value={value} 
            placeholder="user@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
          />
        )}
      />
      {errors.email && <Text style={styles.errorText}>{errors.email.message?.toString()}</Text>}

      <Text style={styles.label}>Password</Text>
      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput 
            style={[styles.input, errors.password && styles.errorInput]} 
            onBlur={onBlur}
            onChangeText={onChange}
            value={value} 
            placeholder="Minimum 6 characters"
            secureTextEntry
          />
        )}
      />
      {errors.password && <Text style={styles.errorText}>{errors.password.message?.toString()}</Text>}

      <Text style={styles.label}>Phone Number (Optional)</Text>
      <Controller
        control={control}
        name="phone"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput 
            style={styles.input} 
            onBlur={onBlur}
            onChangeText={onChange}
            value={value} 
            placeholder="+1 234 567 890"
            keyboardType="phone-pad"
          />
        )}
      />

      <TouchableOpacity 
        style={[styles.button, loading && styles.buttonDisabled]} 
        onPress={handleSubmit(onSubmit)} 
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Create {role}</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scrollContent: { padding: 20 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, color: '#333' },
  label: { fontSize: 16, fontWeight: '600', marginBottom: 5, color: '#444' },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, marginBottom: 10, backgroundColor: '#f9f9f9' },
  errorInput: { borderColor: '#FF3B30', backgroundColor: '#FFF5F5' },
  errorText: { color: '#FF3B30', fontSize: 12, marginBottom: 15, marginLeft: 5 },
  button: { backgroundColor: '#007AFF', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 20, height: 50, justifyContent: 'center' },
  buttonDisabled: { backgroundColor: '#A0CFFF' },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});
