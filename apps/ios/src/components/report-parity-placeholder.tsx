import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconSymbol } from '@/components/ui/icon-symbol';

type ParityPlaceholderProps = {
  iconName: 'clock.fill' | 'testtube.2' | 'sparkles';
  kicker: string;
  title: string;
  body: string;
  items: string[];
};

export function ReportParityPlaceholder({
  iconName,
  kicker,
  title,
  body,
  items,
}: ParityPlaceholderProps) {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <View style={styles.iconShell}>
          <IconSymbol name={iconName} color="#0B5FFF" size={28} />
        </View>
        <Text style={styles.kicker}>{kicker}</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.body}>{body}</Text>

        <View style={styles.list}>
          {items.map((item, index) => (
            <View key={item} style={styles.itemRow}>
              <View style={styles.itemIndex}>
                <Text style={styles.itemIndexText}>{index + 1}</Text>
              </View>
              <Text style={styles.itemText}>{item}</Text>
            </View>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#F5F7F2',
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  iconShell: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(11,95,255,0.12)',
    borderRadius: 22,
    borderWidth: 1,
    height: 60,
    justifyContent: 'center',
    marginBottom: 20,
    width: 60,
  },
  kicker: {
    color: '#6C7568',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  title: {
    color: '#182016',
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -1.4,
    lineHeight: 39,
    marginTop: 8,
  },
  body: {
    color: '#6C7568',
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 24,
    marginTop: 12,
  },
  list: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(24,32,22,0.08)',
    borderRadius: 28,
    borderWidth: 1,
    gap: 14,
    marginTop: 24,
    padding: 18,
  },
  itemRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
  },
  itemIndex: {
    alignItems: 'center',
    backgroundColor: '#EAF2FF',
    borderRadius: 14,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  itemIndexText: {
    color: '#0B5FFF',
    fontSize: 12,
    fontWeight: '900',
  },
  itemText: {
    color: '#182016',
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 21,
  },
});
