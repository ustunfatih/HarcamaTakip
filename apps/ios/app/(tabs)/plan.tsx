import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconSymbol } from '@/components/ui/icon-symbol';

const phases = [
  {
    title: '1. Rapor çekirdeği',
    state: 'Sırada',
    body: 'Webde çalışan rapor hesapları, iOS uygulamasının da güvenle kullanabileceği ortak servisler hâline getirilecek.',
  },
  {
    title: '2. Çok kullanıcılı erişim',
    state: 'Netleşti',
    body: 'Yaklaşık üç kişilik kullanım için davetli kullanıcılar, sunucuda saklanan finans anahtarları ve kullanıcı bazlı erişim korunacak.',
  },
  {
    title: '3. iPhone rapor akışı',
    state: 'Planlandı',
    body: 'Yükleme, hata, kategori detayı ve gelecek ödemeler iPhone ekranlarına uygun, sade bir akışla büyütülecek.',
  },
  {
    title: '4. Cihaz özellikleri',
    state: 'Planlandı',
    body: 'Yerel önbellek, dokunsal geri bildirim, PDF önizleme ve paylaşım iOS tarafındaki gerçek sistem özellikleriyle çalışacak.',
  },
  {
    title: '5. Kısayollar',
    state: 'Sonra',
    body: 'Son raporu açma, seçili bütçeyi görme ve raporu yenileme gibi kısayollar, rapor akışı sabitlendikten sonra eklenecek.',
  },
];

export default function PlanScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.iconShell}>
            <IconSymbol name="checklist" color="#0F6B4D" size={28} />
          </View>
          <Text style={styles.kicker}>Yol haritası</Text>
          <Text style={styles.title}>iPhone uygulaması için sıradaki adımlar</Text>
          <Text style={styles.body}>
            Web uygulaması aynı şekilde çalışmaya devam ederken, iPhone deneyimi ayrı bir akış
            olarak büyütülüyor.
          </Text>
        </View>

        <View style={styles.decisionPanel}>
          <View style={styles.decisionHeader}>
            <IconSymbol name="person.2.fill" color="#0B5FFF" size={22} />
            <Text style={styles.decisionTitle}>Çok kullanıcılı kapsam</Text>
          </View>
          <Text style={styles.decisionBody}>
            Hedef yaklaşık üç kullanıcı. Bu yüzden basit ama gerçek bir oturum modeli yeterli:
            davetli kullanıcılar, sunucuda saklanan YNAB/Gemini anahtarları ve kullanıcı bazlı
            erişim kontrolleri.
          </Text>
        </View>

        <View style={styles.phaseList}>
          {phases.map((phase) => (
            <View key={phase.title} style={styles.phaseRow}>
              <View style={styles.phaseDot} />
              <View style={styles.phaseCard}>
                <View style={styles.phaseHeader}>
                  <Text style={styles.phaseTitle}>{phase.title}</Text>
                  <Text style={styles.phaseState}>{phase.state}</Text>
                </View>
                <Text style={styles.phaseBody}>{phase.body}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F6F1EA',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 36,
  },
  header: {
    paddingTop: 12,
  },
  iconShell: {
    alignItems: 'center',
    backgroundColor: '#E1F5EA',
    borderRadius: 20,
    height: 56,
    justifyContent: 'center',
    marginBottom: 20,
    width: 56,
  },
  kicker: {
    color: '#7D7062',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  title: {
    color: '#211A14',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -1.4,
    lineHeight: 38,
    marginTop: 8,
  },
  body: {
    color: '#7D7062',
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 23,
    marginTop: 10,
  },
  decisionPanel: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(33,26,20,0.08)',
    borderRadius: 28,
    borderWidth: 1,
    marginTop: 24,
    padding: 18,
  },
  decisionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  decisionTitle: {
    color: '#211A14',
    fontSize: 17,
    fontWeight: '900',
  },
  decisionBody: {
    color: '#7D7062',
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
    marginTop: 12,
  },
  phaseList: {
    gap: 14,
    marginTop: 22,
  },
  phaseRow: {
    flexDirection: 'row',
    gap: 12,
  },
  phaseDot: {
    backgroundColor: '#211A14',
    borderRadius: 6,
    height: 12,
    marginTop: 22,
    width: 12,
  },
  phaseCard: {
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderColor: 'rgba(33,26,20,0.08)',
    borderRadius: 24,
    borderWidth: 1,
    flex: 1,
    padding: 16,
  },
  phaseHeader: {
    alignItems: 'flex-start',
    gap: 8,
  },
  phaseTitle: {
    color: '#211A14',
    fontSize: 17,
    fontWeight: '900',
  },
  phaseState: {
    alignSelf: 'flex-start',
    backgroundColor: '#F1E1C8',
    borderRadius: 999,
    color: '#6A4615',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
    textTransform: 'uppercase',
  },
  phaseBody: {
    color: '#7D7062',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    marginTop: 10,
  },
});
