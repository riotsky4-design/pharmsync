import { useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const DAWA = [
  { id: '1', jina: 'Panado (strip)', nunua: 650, uza: 1000, stock: 15 },
  { id: '2', jina: 'Amoxicillin (strip)', nunua: 1500, uza: 2500, stock: 8 },
  { id: '3', jina: 'ORS (pakiti)', nunua: 300, uza: 500, stock: 40 },
];
const tsh = (n) => 'TSh ' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export default function App() {
  const [tab, setTab] = useState('Nyumbani');
  const [dawa, setDawa] = useState(DAWA);
  const [mauzo, setMauzo] = useState([]);

  const uza = (d) => {
    if (d.stock < 1) return;
    setDawa((list) => list.map((x) => (x.id === d.id ? { ...x, stock: x.stock - 1 } : x)));
    setMauzo((list) => [...list, { bei: d.uza, faida: d.uza - d.nunua }]);
  };

  const jumla = mauzo.reduce((s, m) => s + m.bei, 0);
  const faida = mauzo.reduce((s, m) => s + m.faida, 0);
  const zinaisha = dawa.filter((d) => d.stock <= 10);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.screen}>
        <Text style={s.title}>PharmSync</Text>
        <ScrollView style={s.body}>
          {tab === 'Nyumbani' && (
            <>
              <Card a="Mauzo ya leo" b={tsh(jumla)} />
              <Card a="Faida ya leo" b={tsh(faida)} />
              <Text style={s.head}>Zinakaribia kuisha</Text>
              {zinaisha.map((d) => <Card key={d.id} a={d.jina} b={d.stock + ' zimebaki'} />)}
            </>
          )}
          {tab === 'Uza' && dawa.map((d) => (
            <Pressable key={d.id} onPress={() => uza(d)}>
              <Card a={d.jina + ' (gusa kuuza 1)'} b={tsh(d.uza) + ' · stock ' + d.stock} />
            </Pressable>
          ))}
          {tab === 'Stock' && dawa.map((d) => (
            <Card key={d.id} a={d.jina} b={d.stock + ' · nunua ' + tsh(d.nunua) + ' · uza ' + tsh(d.uza)} />
          ))}
        </ScrollView>
        <View style={s.tabs}>
          {['Nyumbani', 'Uza', 'Stock'].map((t) => (
            <Pressable key={t} style={s.tab} onPress={() => setTab(t)}>
              <Text style={[s.tabText, tab === t && s.active]}>{t}</Text>
            </Pressable>
          ))}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Card({ a, b }) {
  return (
    <View style={s.card}>
      <Text style={s.label}>{a}</Text>
      <Text style={s.value}>{b}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#EEF4F1' },
  title: { fontSize: 26, fontWeight: '700', color: '#0B6B50', padding: 16 },
  body: { flex: 1, paddingHorizontal: 16 },
  head: { fontSize: 16, fontWeight: '700', marginVertical: 8 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10 },
  label: { color: '#55655F' },
  value: { fontSize: 18, fontWeight: '700', marginTop: 4 },
  tabs: { flexDirection: 'row', backgroundColor: '#fff' },
  tab: { flex: 1, padding: 16, alignItems: 'center' },
  tabText: { color: '#55655F' },
  active: { color: '#0B6B50', fontWeight: '700' },
});
