import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { StyleSheet, Text, View, SafeAreaView, TouchableOpacity, TextInput, ScrollView } from 'react-native';

// Mock Login Screen
function LoginScreen({ onLogin }) {
  return (
    <View style={styles.card}>
      <Text style={styles.logo}>CYBER_ARENA</Text>
      <Text style={styles.subtitle}>Mobile Ecosystem Access</Text>
      <View style={styles.neonLine} />
      
      <TextInput 
        style={styles.input} 
        placeholder="Neon ID / Username" 
        placeholderTextColor="#4a5568"
      />
      <TextInput 
        style={styles.input} 
        placeholder="Neural Password" 
        placeholderTextColor="#4a5568"
        secureTextEntry
      />
      
      <TouchableOpacity style={styles.button} onPress={onLogin}>
        <Text style={styles.buttonText}>INITIALIZE LINK</Text>
      </TouchableOpacity>
    </View>
  );
}

// Mock Dashboard Screen
function DashboardScreen({ onLogout }) {
  return (
    <View style={{ flex: 1, width: '100%', padding: 20 }}>
      <View style={styles.header}>
        <Text style={styles.logoSmall}>CYBER_ARENA</Text>
        <TouchableOpacity onPress={onLogout}>
          <Text style={styles.logoutText}>DISCONNECT</Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>ACTIVE TOURNAMENTS</Text>
        
        <View style={styles.tournamentCard}>
          <Text style={styles.tourneyName}>Neon Genesis Masters</Text>
          <Text style={styles.tourneyStatus}>LIVE - BR Arena</Text>
          <View style={styles.neonLineSmall} />
          <Text style={styles.tourneyPrize}>Prize Pool: $50,000</Text>
        </View>

        <View style={styles.tournamentCard}>
          <Text style={styles.tourneyName}>Shadow Syndicate Cup</Text>
          <Text style={styles.tourneyStatus}>Registrations Open</Text>
          <View style={styles.neonLineSmall} />
          <Text style={styles.tourneyPrize}>Prize Pool: 100,000 XP</Text>
        </View>

        <Text style={styles.sectionTitle}>YOUR SQUAD</Text>
        <View style={styles.squadCard}>
          <Text style={styles.squadName}>Cyber Ninjas</Text>
          <Text style={styles.squadRole}>Rank: Platinum II</Text>
          <TouchableOpacity style={styles.buttonSmall}>
            <Text style={styles.buttonTextSmall}>VIEW ROSTER</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  return (
    <SafeAreaView style={styles.container}>
      {isAuthenticated ? (
        <DashboardScreen onLogout={() => setIsAuthenticated(false)} />
      ) : (
        <LoginScreen onLogin={() => setIsAuthenticated(true)} />
      )}
      <StatusBar style="light" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#05050f',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '85%',
    padding: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderColor: '#00f3ff',
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#00f3ff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 15,
    elevation: 10,
  },
  logo: {
    color: '#00f3ff',
    fontSize: 28,
    fontWeight: 'bold',
    letterSpacing: 2,
    textShadowColor: 'rgba(0, 243, 255, 0.8)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  logoSmall: {
    color: '#00f3ff',
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  subtitle: {
    color: '#fff',
    fontSize: 16,
    marginTop: 10,
    opacity: 0.8,
  },
  neonLine: {
    height: 2,
    width: '100%',
    backgroundColor: '#00f3ff',
    marginTop: 20,
    marginBottom: 30,
    shadowColor: '#00f3ff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 5,
  },
  neonLineSmall: {
    height: 1,
    width: '100%',
    backgroundColor: 'rgba(0, 243, 255, 0.3)',
    marginVertical: 10,
  },
  input: {
    width: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderColor: '#1e293b',
    borderWidth: 1,
    borderRadius: 6,
    color: '#fff',
    padding: 15,
    marginBottom: 15,
  },
  button: {
    width: '100%',
    backgroundColor: 'rgba(0, 243, 255, 0.1)',
    borderColor: '#00f3ff',
    borderWidth: 1,
    padding: 15,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: '#00f3ff',
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 20,
  },
  logoutText: {
    color: '#f43f5e',
    fontSize: 12,
    fontWeight: 'bold',
  },
  sectionTitle: {
    color: '#a0aec0',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 15,
    marginTop: 10,
  },
  tournamentCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderLeftWidth: 3,
    borderLeftColor: '#f43f5e',
    padding: 15,
    borderRadius: 6,
    marginBottom: 15,
  },
  tourneyName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  tourneyStatus: {
    color: '#f43f5e',
    fontSize: 12,
    marginTop: 5,
  },
  tourneyPrize: {
    color: '#00f3ff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  squadCard: {
    backgroundColor: 'rgba(0, 243, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(0, 243, 255, 0.2)',
    padding: 15,
    borderRadius: 6,
    marginBottom: 20,
  },
  squadName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 243, 255, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  squadRole: {
    color: '#a0aec0',
    fontSize: 14,
    marginTop: 5,
    marginBottom: 15,
  },
  buttonSmall: {
    backgroundColor: 'rgba(0, 243, 255, 0.1)',
    borderColor: '#00f3ff',
    borderWidth: 1,
    padding: 10,
    borderRadius: 4,
    alignItems: 'center',
  },
  buttonTextSmall: {
    color: '#00f3ff',
    fontSize: 12,
    fontWeight: 'bold',
  }
});
