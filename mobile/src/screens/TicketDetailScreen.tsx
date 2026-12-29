import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, TextInput, ActivityIndicator } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import client from '../api/client';
import { useAuthStore } from '../store/authStore';

export default function TicketDetailScreen({ route, navigation }: any) {
  const { id } = route.params;
  const [ticket, setTicket] = useState<any>(null);
  const [engineers, setEngineers] = useState<any[]>([]);
  const [note, setNote] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [loading, setLoading] = useState(true);
  const [invoiceAmount, setInvoiceAmount] = useState('');
  const [invoicing, setInvoicing] = useState(false);
  const user = useAuthStore((state) => state.user);

  const fetchTicket = async () => {
    try {
      const response = await client.get(`/tickets/${id}`);
      setTicket(response.data);
    } catch (error) {
      Alert.alert('Error', 'Could not fetch ticket details');
    } finally {
      setLoading(false);
    }
  };

  const fetchEngineers = async () => {
    if (user.role !== 'ADMIN') return;
    try {
      const response = await client.get('/auth/engineers');
      setEngineers(response.data);
    } catch (error) {
      console.error('Error fetching engineers', error);
    }
  };

  useEffect(() => {
    fetchTicket();
    fetchEngineers();
  }, []);

  const handleAssign = async (engineerId: string) => {
    try {
      setAssigning(true);
      await client.put(`/tickets/${id}/assign`, { assignEngineerId: engineerId });
      Alert.alert('Success', 'Engineer assigned successfully');
      fetchTicket();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Could not assign engineer');
    } finally {
      setAssigning(false);
    }
  };

  const handleAccept = async () => {
    try {
      await client.put(`/tickets/${id}/accept`);
      Alert.alert('Success', 'Job accepted');
      fetchTicket();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Could not accept job');
    }
  };

  const handleCreateInvoice = async () => {
    if (!invoiceAmount) return;
    try {
      setInvoicing(true);
      await client.post(`/invoices/tickets/${id}/invoice`, { amount: parseFloat(invoiceAmount) });
      Alert.alert('Success', 'Invoice generated');
      fetchTicket();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Could not create invoice');
    } finally {
      setInvoicing(false);
    }
  };

  const handleMarkPaid = async () => {
    try {
      await client.put(`/invoices/${ticket.invoice.id}/mark-paid`);
      Alert.alert('Success', 'Payment confirmed');
      fetchTicket();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Could not mark as paid');
    }
  };

  const updateStatus = async (status: string) => {
    try {
      await client.put(`/tickets/${id}/status`, { status, note });
      Alert.alert('Success', `Status updated to ${status}`);
      setNote('');
      fetchTicket();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Could not update status');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'NEW': return '#007AFF';
      case 'ASSIGNED': return '#5856D6';
      case 'IN_PROGRESS': return '#FF9500';
      case 'RESOLVED': return '#4CD964';
      case 'CLOSED': return '#8E8E93';
      default: return '#000';
    }
  };

  const getUPIString = (amount: number) => {
    const upiId = 'hexagon@upi'; // Move to config/env if possible
    const name = 'Hexagon Komputers';
    return `upi://pay?pa=${upiId}&pn=${encodeURIComponent(name)}&am=${amount}&cu=INR&tn=Ticket-${id}`;
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading ticket details...</Text>
      </View>
    );
  }

  if (!ticket) {
    return (
      <View style={styles.center}>
        <Text>Ticket not found.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.label}>Title</Text>
        <Text style={styles.value}>{ticket.title}</Text>
        
        <Text style={styles.label}>Status</Text>
        <Text style={[styles.value, { color: getStatusColor(ticket.status), fontWeight: 'bold' }]}>
          {ticket.status}
        </Text>

        <Text style={styles.label}>Description</Text>
        <Text style={styles.value}>{ticket.description}</Text>

        <Text style={styles.label}>Client</Text>
        <Text style={styles.value}>{ticket.createdBy.name} ({ticket.createdBy.email})</Text>

        <Text style={styles.label}>Engineer</Text>
        <Text style={styles.value}>
          {ticket.assignedTo ? ticket.assignedTo.name : 'Unassigned'}
        </Text>

        {ticket.estimatedCost && (
          <View style={styles.estimateBox}>
            <Text style={styles.label}>Estimated Cost</Text>
            <Text style={styles.estimateValue}>₹{ticket.estimatedCost}</Text>
            <Text style={styles.disclaimerSmall}>* Estimated only. Subject to change.</Text>
          </View>
        )}
      </View>

      {/* Feature 7: Invoicing UI */}
      {ticket.invoice ? (
        <View style={styles.invoiceCard}>
          <Text style={styles.sectionTitle}>Invoice & Payment</Text>
          <View style={styles.invoiceInfo}>
            <View>
              <Text style={styles.label}>Amount Due</Text>
              <Text style={styles.invoiceAmount}>₹{ticket.invoice.amount}</Text>
            </View>
            <View style={[styles.invoiceBadge, ticket.invoice.status === 'PAID' ? styles.paidBadge : styles.issuedBadge]}>
              <Text style={styles.invoiceBadgeText}>{ticket.invoice.status}</Text>
            </View>
          </View>
          
          {ticket.invoice.status === 'ISSUED' && (
            <View style={styles.qrContainer}>
              <QRCode value={getUPIString(ticket.invoice.amount)} size={150} />
              <Text style={styles.qrHelp}>Scan to pay via UPI</Text>
              
              {user.role === 'ADMIN' && (
                <TouchableOpacity style={styles.paidBtn} onPress={handleMarkPaid}>
                  <Text style={styles.btnText}>Confirm Payment Received</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {ticket.invoice.status === 'PAID' && (
            <Text style={styles.paidDate}>Paid on: {new Date(ticket.invoice.paidAt).toLocaleDateString()}</Text>
          )}
        </View>
      ) : (
        user.role === 'ADMIN' && ticket.status === 'RESOLVED' && (
          <View style={styles.actionCard}>
            <Text style={styles.sectionTitle}>Generate Invoice</Text>
            <TextInput
              style={styles.simpleInput}
              placeholder="Final Amount (eg. 1500)"
              keyboardType="numeric"
              value={invoiceAmount}
              onChangeText={setInvoiceAmount}
            />
            <TouchableOpacity 
              style={[styles.button, invoicing && styles.buttonDisabled]} 
              onPress={handleCreateInvoice}
              disabled={invoicing}
            >
              <Text style={styles.btnText}>{invoicing ? 'Generating...' : 'Issue Invoice'}</Text>
            </TouchableOpacity>
          </View>
        )
      )}

      {/* Engineer Job Acceptance */}
      {user.role === 'ENGINEER' && ticket.status === 'ASSIGNED' && (
        <TouchableOpacity style={styles.acceptBtn} onPress={handleAccept}>
          <Text style={styles.btnText}>Accept Job & Start Work</Text>
        </TouchableOpacity>
      )}

      {user.role === 'ADMIN' && ticket.status === 'NEW' && (
        <View style={styles.actionCard}>
          <Text style={styles.sectionTitle}>Assign Engineer</Text>
          {engineers.map((eng) => (
            <TouchableOpacity 
              key={eng.id} 
              style={styles.engItem} 
              onPress={() => handleAssign(eng.id)}
              disabled={assigning}
            >
              <Text style={styles.engName}>{eng.name}</Text>
              <Text style={styles.engEmail}>{eng.email}</Text>
            </TouchableOpacity>
          ))}
          {engineers.length === 0 && <Text>No engineers available</Text>}
        </View>
      )}

      {user.role === 'ENGINEER' && ticket.assignedEngineerId === user.id && (
        <View style={styles.actionCard}>
          <Text style={styles.label}>Add Worklog Note</Text>
          <TextInput
            style={styles.input}
            placeholder="What did you do?"
            value={note}
            onChangeText={setNote}
            multiline
          />
          <View style={styles.btnRow}>
            {ticket.status === 'ASSIGNED' && (
              <TouchableOpacity style={[styles.btn, styles.progressBtn]} onPress={() => updateStatus('IN_PROGRESS')}>
                <Text style={styles.btnText}>Start Work</Text>
              </TouchableOpacity>
            )}
            {ticket.status === 'IN_PROGRESS' && (
              <TouchableOpacity style={[styles.btn, styles.resolveBtn]} onPress={() => updateStatus('RESOLVED')}>
                <Text style={styles.btnText}>Resolve</Text>
              </TouchableOpacity>
            )}
            {ticket.status === 'RESOLVED' && (
              <TouchableOpacity style={[styles.btn, styles.closeBtn]} onPress={() => updateStatus('CLOSED')}>
                <Text style={styles.btnText}>Close Ticket</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      <Text style={styles.sectionTitle}>Status History</Text>
      {ticket.statusLogs.map((log: any) => (
        <View key={log.id} style={styles.logItem}>
          <View style={styles.logHeader}>
            <Text style={styles.logStatus}>{log.status}</Text>
            <Text style={styles.logDate}>{new Date(log.createdAt).toLocaleString()}</Text>
          </View>
          {log.note && <Text style={styles.logNote}>{log.note}</Text>}
        </View>
      ))}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 15 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, color: '#666' },
  card: { backgroundColor: '#fff', padding: 20, borderRadius: 10, marginBottom: 20 },
  actionCard: { backgroundColor: '#fff', padding: 20, borderRadius: 10, marginBottom: 20 },
  label: { fontSize: 12, color: '#8E8E93', textTransform: 'uppercase', marginBottom: 5 },
  value: { fontSize: 16, marginBottom: 15 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 10, height: 80, textAlignVertical: 'top', marginBottom: 15 },
  btnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  btn: { paddingVertical: 12, borderRadius: 8, flex: 1, alignItems: 'center' },
  progressBtn: { backgroundColor: '#FF9500' },
  resolveBtn: { backgroundColor: '#4CD964' },
  closeBtn: { backgroundColor: '#8E8E93' },
  btnText: { color: '#fff', fontWeight: 'bold' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  engItem: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#eee' },
  engName: { fontSize: 16, fontWeight: '500' },
  engEmail: { fontSize: 12, color: '#666' },
  logItem: { backgroundColor: '#fff', padding: 15, borderRadius: 8, marginBottom: 10, borderLeftWidth: 4, borderLeftColor: '#007AFF' },
  logHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  logStatus: { fontWeight: 'bold', color: '#007AFF' },
  logNote: { color: '#444' },
  logDate: { fontSize: 10, color: '#8E8E93' },
  estimateBox: { marginTop: 10, padding: 10, backgroundColor: '#FFF9C4', borderRadius: 8 },
  estimateValue: { fontSize: 18, fontWeight: 'bold', color: '#F57F17' },
  disclaimerSmall: { fontSize: 10, color: '#F57F17', fontStyle: 'italic' },
  invoiceCard: { backgroundColor: '#fff', padding: 20, borderRadius: 10, marginBottom: 20, borderTopWidth: 4, borderTopColor: '#4CD964' },
  invoiceInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  invoiceAmount: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  invoiceBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  issuedBadge: { backgroundColor: '#FFF3E0' },
  paidBadge: { backgroundColor: '#E8F5E9' },
  invoiceBadgeText: { fontSize: 12, fontWeight: 'bold' },
  qrContainer: { alignItems: 'center', marginTop: 10 },
  qrHelp: { marginTop: 10, color: '#666', fontSize: 12, marginBottom: 20 },
  paidBtn: { backgroundColor: '#4CD964', padding: 12, borderRadius: 8, width: '100%', alignItems: 'center' },
  paidDate: { textAlign: 'center', color: '#4CD964', fontWeight: 'bold' },
  simpleInput: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, marginBottom: 15 },
  button: { backgroundColor: '#007AFF', padding: 15, borderRadius: 10, alignItems: 'center' },
  buttonDisabled: { backgroundColor: '#ccc' },
  acceptBtn: { backgroundColor: '#5856D6', padding: 15, borderRadius: 10, marginBottom: 20, alignItems: 'center' },
});
