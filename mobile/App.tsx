import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore } from './src/store/authStore';
import LoginScreen from './src/screens/LoginScreen';
import TicketListScreen from './src/screens/TicketListScreen';
import CreateTicketScreen from './src/screens/CreateTicketScreen';
import TicketDetailScreen from './src/screens/TicketDetailScreen';
import UserListScreen from './src/screens/UserListScreen';
import UserFormScreen from './src/screens/UserFormScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {!token ? (
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        ) : (
          <>
            <Stack.Screen 
              name="Home" 
              component={TicketListScreen} 
              options={{ 
                headerShown: false, 
              }} 
            />
            <Stack.Screen name="TicketDetail" component={TicketDetailScreen} options={{ title: 'Ticket Details' }} />
            <Stack.Screen name="CreateTicket" component={CreateTicketScreen} options={{ title: 'Raise Request' }} />
            <Stack.Screen name="UserList" component={UserListScreen} options={({ route }: any) => ({ title: `${route.params.role}s` })} />
            <Stack.Screen name="UserForm" component={UserFormScreen} options={({ route }: any) => ({ title: `Add ${route.params.role}` })} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
