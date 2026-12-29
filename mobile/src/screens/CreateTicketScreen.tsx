import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import client from '../api/client';

const ticketSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  estimatedCost: z.string().optional().transform(v => v ? parseFloat(v) : undefined),
  estimateDisclaimerAccepted: z.boolean().refine(v => v === true, {
    message: 'You must accept the estimate disclaimer',
  }),
});

type TicketFormData = z.infer<typeof ticketSchema>;

export default function CreateTicketScreen({ navigation }: any) {
  const [loading, setLoading] = useState(false);

  const { control, handleSubmit, watch, setValue, formState: { errors } } = useForm<any>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      title: '',
      description: '',
      estimatedCost: '',
      estimateDisclaimerAccepted: false,
    },
  });

  const disclaimerAccepted = watch('estimateDisclaimerAccepted');

  const onSubmit = async (data: TicketFormData) => {
    setLoading(true);
    try {
      await client.post('/tickets', data);
      Alert.alert('Success', 'Ticket created successfully');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', 'Could not create ticket');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <Text style={styles.title}>New Service Request</Text>
      
      <Text style={styles.label}>Title</Text>
      <Controller
        control={control}
        name="title"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput 
            style={[styles.input, errors.title && styles.errorInput]} 
            onBlur={onBlur}
            onChangeText={onChange}
            value={value} 
            placeholder="e.g. Broken Laptop Screen" 
          />
        )}
      />
      {errors.title && <Text style={styles.errorText}>{errors.title.message?.toString()}</Text>}
      
      <Text style={styles.label}>Description</Text>
      <Controller
        control={control}
        name="description"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput 
            style={[styles.input, styles.textArea, errors.description && styles.errorInput]} 
            onBlur={onBlur}
            onChangeText={onChange}
            value={value} 
            placeholder="Describe the issue in detail..." 
            multiline
          />
        )}
      />
      {errors.description && <Text style={styles.errorText}>{errors.description.message?.toString()}</Text>}

      <Text style={styles.label}>Estimated Cost (Optional)</Text>
      <Controller
        control={control}
        name="estimatedCost"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput 
            style={[styles.input, errors.estimatedCost && styles.errorInput]} 
            onBlur={onBlur}
            onChangeText={onChange}
            value={value} 
            placeholder="e.g. 1500"
            keyboardType="numeric"
          />
        )}
      />
      {errors.estimatedCost && <Text style={styles.errorText}>{errors.estimatedCost.message?.toString()}</Text>}

      <View style={styles.checkboxContainer}>
        <Text style={styles.disclaimerText}>
          ⚠️ This is only an estimated cost. Final price may vary after inspection/service.
        </Text>
        <TouchableOpacity 
          style={styles.checkboxContainer} 
          onPress={() => setValue('estimateDisclaimerAccepted', !disclaimerAccepted)}
        >
          <View style={[styles.checkbox, disclaimerAccepted && styles.checkboxChecked]} />
          <Text style={styles.checkboxLabel}>I understand and accept</Text>
        </TouchableOpacity>
        {errors.estimateDisclaimerAccepted && <Text style={styles.errorText}>{(errors.estimateDisclaimerAccepted as any).message}</Text>}
      </View>

      <TouchableOpacity 
        style={[styles.button, loading && styles.buttonDisabled]} 
        onPress={handleSubmit(onSubmit)} 
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Submit Ticket</Text>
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
  textArea: { height: 150, textAlignVertical: 'top' },
  errorInput: { borderColor: '#FF3B30', backgroundColor: '#FFF5F5' },
  errorText: { color: '#FF3B30', fontSize: 12, marginBottom: 15, marginLeft: 5 },
  disclaimerBox: { backgroundColor: '#FFF9C4', padding: 15, borderRadius: 8, marginBottom: 20 },
  disclaimerText: { fontSize: 13, color: '#F57F17', marginBottom: 10, lineHeight: 18 },
  checkboxContainer: { flexDirection: 'row', alignItems: 'center' },
  checkbox: { width: 20, height: 20, borderWidth: 2, borderColor: '#F57F17', borderRadius: 4, marginRight: 10 },
  checkboxChecked: { backgroundColor: '#F57F17' },
  checkboxLabel: { fontSize: 14, fontWeight: '600', color: '#333' },
  button: { backgroundColor: '#007AFF', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 20, height: 50, justifyContent: 'center' },
  buttonDisabled: { backgroundColor: '#A0CFFF' },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});
