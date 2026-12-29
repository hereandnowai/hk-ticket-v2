import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import client from '../api/client';
import { useAuthStore } from '../store/authStore';

export default function TicketListScreen({ navigation }: any) {
  const [tickets, setTickets] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const fetchTickets = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const response = await client.get('/tickets');
      setTickets(response.data);
    } catch (err: any) {
      setError('Failed to load tickets. Please check your connection.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchTickets(true);
    setRefreshing(false);
  }, []);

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

  const getHomeTitle = () => {
    switch (user?.role) {
      case 'ADMIN': return 'Admin Dashboard';
      case 'ENGINEER': return 'Assigned Tasks';
      case 'CLIENT': return 'My Support Tickets';
      default: return 'Tickets';
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.welcome}>Hello, {user?.name}</Text>
          <Text style={styles.roleTag}>{user?.role}</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>{getHomeTitle()}</Text>

      {user?.role === 'ADMIN' && (
        <View style={styles.adminTabs}>
          <TouchableOpacity style={styles.adminTab} onPress={() => navigation.navigate('UserList', { role: 'ENGINEER' })}>
            <Text style={styles.adminTabText}>Engineers</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.adminTab} onPress={() => navigation.navigate('UserList', { role: 'CLIENT' })}>
            <Text style={styles.adminTabText}>Clients</Text>
          </TouchableOpacity>
        </View>
      )}

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => fetchTickets()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Fetching tickets...</Text>
        </View>
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={(item: any) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }: { item: any }) => (
            <TouchableOpacity 
              style={styles.ticketCard} 
              onPress={() => navigation.navigate('TicketDetail', { id: item.id })}
            >
              <View style={styles.ticketHeader}>
                <Text style={styles.ticketTitle} numberOfLines={1}>{item.title}</Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
                  <Text style={styles.statusText}>{item.status}</Text>
                </View>
              </View>
              
              <Text style={styles.description} numberOfLines={2}>{item.description}</Text>
              
              <View style={styles.footer}>
                <Text style={styles.clientName}>By: {item.createdBy?.name || 'Unknown'}</Text>
                <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString()}</Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            !error ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.empty}>No tickets found.</Text>
                <TouchableOpacity onPress={() => fetchTickets()}>
                  <Text style={styles.refreshLink}>Refresh</Text>
                </TouchableOpacity>
              </View>
            ) : null
          }
        />
      )}

      {user?.role === 'CLIENT' && (
        <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('CreateTicket')}>
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f9f9' },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    padding: 20, 
    paddingTop: 60,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  welcome: { fontSize: 18, fontWeight: 'bold' },
  roleTag: { fontSize: 12, color: '#007AFF', fontWeight: '600', textTransform: 'uppercase' },
  logoutBtn: { padding: 8, borderRadius: 8, backgroundColor: '#fff5f5' },
  logoutText: { color: '#FF3B30', fontWeight: '600' },
  title: { fontSize: 22, fontWeight: 'bold', margin: 20, marginBottom: 10 },
  adminTabs: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 10, gap: 10 },
  adminTab: { backgroundColor: '#E1F5FE', paddingVertical: 8, paddingHorizontal: 15, borderRadius: 20 },
  adminTabText: { color: '#0288D1', fontWeight: 'bold', fontSize: 13 },
  listContent: { padding: 15 },
  ticketCard: { 
    backgroundColor: '#fff', 
    padding: 15, 
    borderRadius: 12, 
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2
  },
  ticketHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  ticketTitle: { fontSize: 16, fontWeight: 'bold', flex: 1, marginRight: 10 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  description: { color: '#666', fontSize: 14, marginBottom: 12 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#f0f0f0', paddingTop: 10 },
  clientName: { fontSize: 12, color: '#888' },
  date: { fontSize: 12, color: '#888' },
  emptyContainer: { marginTop: 100, alignItems: 'center' },
  empty: { color: '#888', fontSize: 16 },
  refreshLink: { color: '#007AFF', marginTop: 10, fontWeight: '600' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, color: '#666' },
  errorContainer: { margin: 20, padding: 15, backgroundColor: '#FFF5F5', borderRadius: 10, alignItems: 'center' },
  errorText: { color: '#FF3B30', marginBottom: 10, textAlign: 'center' },
  retryBtn: { paddingVertical: 8, paddingHorizontal: 15, backgroundColor: '#FF3B30', borderRadius: 5 },
  retryText: { color: '#fff', fontWeight: 'bold' },
  fab: { 
    position: 'absolute', 
    bottom: 30, 
    right: 30, 
    backgroundColor: '#007AFF', 
    width: 60, 
    height: 60, 
    borderRadius: 30, 
    justifyContent: 'center', 
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65
  },
  fabText: { color: '#fff', fontSize: 30, fontWeight: 'bold' },
});
