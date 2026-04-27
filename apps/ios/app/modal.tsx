import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ModalScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.kicker}>Uygulama notu</Text>
        <Text style={styles.title}>Web ve iPhone akışları ayrı kalmalı.</Text>
        <Text style={styles.body}>
          iOS uygulaması rapor mantığını ortak TypeScript servislerinden almalı; sadece
          tarayıcıya özel kod web uygulamasında kalmalı.
        </Text>
        <Link href="/" dismissTo style={styles.link}>
          Rapora dön
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    alignItems: 'center',
    backgroundColor: '#F5F7F2',
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(24,32,22,0.08)',
    borderRadius: 30,
    borderWidth: 1,
    padding: 24,
    width: '100%',
  },
  kicker: {
    color: '#0B5FFF',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  title: {
    color: '#182016',
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -1,
    lineHeight: 34,
    marginTop: 12,
  },
  body: {
    color: '#6C7568',
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 24,
    marginTop: 12,
  },
  link: {
    color: '#0B5FFF',
    fontSize: 16,
    fontWeight: '900',
    marginTop: 22,
  },
});
