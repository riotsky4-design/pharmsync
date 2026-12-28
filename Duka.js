import { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'pharmsync-v1';
const EMPTY = { dawa: [], mauzo: [], matumizi: [], hasara: [] };
const tarehe = (d = new Date()) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const tsh = (n) => 'TSh ' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const namba = (t) => (/^\d+$/.test(String(t).trim()) ? Number(t) : NaN);
const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);
const newId = () => Date.now() + '-' + Math.random().toString(36).slice(2, 8);
const BLANK = { jina: '', mtengenezaji: '', nunua: '', uza: '', stock: '', expiry: '' };

export default function App() {
  const [data, setData] = useState(EMPTY);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState('Nyumbani');
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState(BLANK);
  const [idadi, setIdadi] = useState('1');
  const [mteja, setMteja] = useState('');
  const [tafuta, setTafuta] = useState('');
  const [chagua, setChagua] = useState(null);
  const [kiasi, setKiasi] = useState('');
  const [maelezo, setMaelezo] = useState('');
  const [gharama, setGharama] = useState('');
  const [cash, setCash] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => { if (v) setData({ ...EMPTY, ...JSON.parse(v) }); setReady(true); })
      .catch(() => setMsg('Imeshindwa kusoma data. Funga app ufungue tena.'));
  }, []);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => setMsg('Imeshindwa kuhifadhi!'));
  }, [data, ready]);

  if (!ready) return <Text style={s.head}>{msg || 'Inapakia...'}</Text>;

  const leo = tarehe();
  const mwezi = tarehe(new Date(Date.now() + 60 * 86400000));
  const mauzoLeo = data.mauzo.filter((m) => m.tarehe === leo);
  const matumiziLeo = data.matumizi.filter((m) => m.tarehe === leo);
  const jumla = sum(mauzoLeo, (m) => m.jumla);
  const cogs = sum(mauzoLeo, (m) => m.gharama);
  const exp = sum(matumiziLeo, (m) => m.kiasi);
  const madeni = data.mauzo.filter((m) => m.deni && !m.lipwaTarehe);
  const cashMauzo = sum(mauzoLeo.filter((m) => !m.deni), (m) => m.jumla);
  const malipoDeni = sum(data.mauzo.filter((m) => m.lipwaTarehe === leo), (m) => m.jumla);
  const tarajiwa = cashMauzo + malipoDeni - exp;

  const sajili = () => {
    const nunua = namba(form.nunua), uza = namba(form.uza), stock = namba(form.stock);
    const d = new Date(form.expiry + 'T00:00:00');
    if (!form.jina.trim() || [nunua, uza, stock].some(Number.isNaN) || Number.isNaN(d.getTime()) || tarehe(d) !== form.expiry)
      return setMsg('Jaza jina, bei na idadi (namba tu), expiry mfano 2027-06-30');
    setData({ ...data, dawa: [...data.dawa, { ...form, id: newId(), nunua, uza, stock }] });
    setForm(BLANK);
    setMsg('Dawa imesajiliwa');
  };

  const uza = (d, deni) => {
    const n = namba(idadi);
    if (!n) return setMsg('Weka idadi sahihi');
    if (n > d.stock) return setMsg('Stock haitoshi');
    if (d.expiry < leo) return setMsg('Dawa ime-expire, usiuze!');
    if (deni && !mteja.trim()) return setMsg('Andika jina la mteja wa deni');
    const sale = { id: newId(), tarehe: leo, dawaId: d.id, jina: d.jina, idadi: n,
      jumla: n * d.uza, gharama: n * d.nunua, deni, mteja: deni ? mteja.trim() : '' };
    setData({ ...data, mauzo: [...data.mauzo, sale],
      dawa: data.dawa.map((x) => (x.id === d.id ? { ...x, stock: x.stock - n } : x)) });
    setIdadi('1'); setMteja('');
    setMsg('Umeuza ' + n + ' x ' + d.jina + ' = ' + tsh(sale.jumla));
  };

  const badiliStock = (d, kuhesabu) => {
    const n = namba(kiasi);
    if (Number.isNaN(n)) return setMsg('Weka namba');
    const pungufu = kuhesabu ? d.stock - n : 0;
    setData({ ...data,
      dawa: data.dawa.map((x) => (x.id === d.id ? { ...x, stock: kuhesabu ? n : x.stock + n } : x)),
      hasara: pungufu > 0
        ? [...data.hasara, { id: newId(), tarehe: leo, jina: d.jina, idadi: pungufu, thamani: pungufu * d.uza }]
        : data.hasara });
    setKiasi(''); setChagua(null);
    setMsg(pungufu > 0 ? 'TAHADHARI: ' + pungufu + ' zimepotea' : 'Stock imesasishwa');
  };

  const ongezaMatumizi = () => {
    const k = namba(gharama);
    if (!k || !maelezo.trim()) return setMsg('Andika maelezo na kiasi');
    setData({ ...data, matumizi: [...data.matumizi, { id: newId(), tarehe: leo, maelezo, kiasi: k }] });
    setMaelezo(''); setGharama(''); setMsg('Matumizi yamehifadhiwa');
  };

  const lipa = (id) =>
    setData({ ...data, mauzo: data.mauzo.map((m) => (m.id === id ? { ...m, lipwaTarehe: leo } : m)) });

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.screen}>
        <Text style={s.title}>PharmSync</Text>
        {!!msg && <Text style={s.msg}>{msg}</Text>}
        <ScrollView style={s.body} keyboardShouldPersistTaps="handled">
          {tab === 'Nyumbani' && (
            <>
              <Card a="Mauzo ya leo" b={tsh(jumla)} />
              <Card a="Faida ya leo (baada ya matumizi)" b={tsh(jumla - cogs - exp)} />
              <Text style={s.head}>Zinakaribia kuisha</Text>
              {data.dawa.filter((d) => d.stock <= 10).map((d) => <Card key={d.id} a={d.jina} b={d.stock + ' zimebaki'} />)}
              <Text style={s.head}>Expiry (ndani ya siku 60)</Text>
              {data.dawa.filter((d) => d.expiry <= mwezi).map((d) => (
                <Card key={d.id} a={d.jina} b={(d.expiry < leo ? 'IME-EXPIRE ' : '') + d.expiry} />
              ))}
              <Text style={s.head}>Upotevu uliogunduliwa</Text>
              {data.hasara.map((h) => <Card key={h.id} a={h.tarehe + ' · ' + h.jina} b={h.idadi + ' · ' + tsh(h.thamani)} />)}
            </>
          )}

          {tab === 'Uza' && (
            <>
              <Field label="Tafuta dawa" value={tafuta} set={setTafuta} />
              <Field label="Idadi" value={idadi} set={setIdadi} num />
              <Field label="Jina la mteja (kama ni deni)" value={mteja} set={setMteja} />
              {data.dawa.filter((d) => d.jina.toLowerCase().includes(tafuta.toLowerCase())).map((d) => (
                <Card key={d.id} a={d.jina + ' · stock ' + d.stock} b={tsh(d.uza)}>
                  <View style={s.row}>
                    <Btn t="Uza cash" on={() => uza(d, false)} />
                    <Btn t="Uza kwa deni" on={() => uza(d, true)} />
                  </View>
                </Card>
              ))}
              {!data.dawa.length && <Text>Sajili dawa kwanza kwenye Stock.</Text>}
            </>
          )}

          {tab === 'Stock' && (
            <>
              <Text style={s.head}>Sajili dawa mpya</Text>
              {[['jina', 'Jina la dawa (na kipimo)'], ['mtengenezaji', 'Manufacturer'], ['nunua', 'Bei ya kununua'],
                ['uza', 'Bei ya kuuza'], ['stock', 'Idadi'], ['expiry', 'Expiry (2027-06-30)']].map(([k, label]) => (
                <Field key={k} label={label} value={form[k]} num={['nunua', 'uza', 'stock'].includes(k)}
                  set={(v) => setForm({ ...form, [k]: v })} />
              ))}
              <Btn t="Sajili" on={sajili} />
              <Text style={s.head}>Dawa zilizopo</Text>
              {data.dawa.map((d) => (
                <Card key={d.id} a={d.jina + ' · ' + d.mtengenezaji} b={'Stock ' + d.stock + ' · ' + tsh(d.uza)}>
                  {chagua === d.id ? (
                    <>
                      <Field label="Namba" value={kiasi} set={setKiasi} num />
                      <View style={s.row}>
                        <Btn t="Ongeza stock" on={() => badiliStock(d, false)} />
                        <Btn t="Nimehesabu rafu" on={() => badiliStock(d, true)} />
                      </View>
                    </>
                  ) : (
                    <Btn t="Badili stock" on={() => { setChagua(d.id); setKiasi(''); }} />
                  )}
                </Card>
              ))}
            </>
          )}

          {tab === 'Hesabu' && (
            <>
              <Card a="Mauzo" b={tsh(jumla)} />
              <Card a="Gharama ya dawa zilizouzwa" b={tsh(cogs)} />
              <Card a="Matumizi" b={tsh(exp)} />
              <Card a="Cash tarajiwa leo" b={tsh(tarajiwa)} />
              <Field label="Cash uliyohesabu" value={cash} set={setCash} num />
              {!Number.isNaN(namba(cash)) && <Card a="Tofauti" b={tsh(namba(cash) - tarajiwa)} />}
              <Text style={s.head}>Ongeza matumizi</Text>
              <Field label="Maelezo" value={maelezo} set={setMaelezo} />
              <Field label="Kiasi" value={gharama} set={setGharama} num />
              <Btn t="Hifadhi matumizi" on={ongezaMatumizi} />
              <Text style={s.head}>Madeni ya wateja</Text>
              {madeni.map((m) => (
                <Card key={m.id} a={m.mteja + ' · ' + m.jina} b={tsh(m.jumla)}>
                  <Btn t="Amelipa" on={() => lipa(m.id)} />
                </Card>
              ))}
            </>
          )}
        </ScrollView>
        <View style={s.row}>
          {['Nyumbani', 'Uza', 'Stock', 'Hesabu'].map((t) => (
            <Btn key={t} t={t} off={tab !== t} on={() => { setTab(t); setMsg(''); }} />
          ))}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Card({ a, b, children }) {
  return (
    <View style={s.card}>
      <Text style={s.label}>{a}</Text>
      <Text style={s.value}>{b}</Text>
      {children}
    </View>
  );
}
function Field({ label, value, set, num }) {
  return (
    <View>
      <Text style={s.label}>{label}</Text>
      <TextInput style={s.input} value={value} onChangeText={set} keyboardType={num ? 'number-pad' : 'default'} />
    </View>
  );
}
function Btn({ t, on, off }) {
  return (
    <Pressable style={[s.btn, off && s.btnOff]} onPress={on}>
      <Text style={[s.btnText, off && s.label]}>{t}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#EEF4F1' },
  title: { fontSize: 26, fontWeight: '700', color: '#0B6B50', padding: 16 },
  msg: { backgroundColor: '#FFF1C2', padding: 10, marginHorizontal: 16, marginBottom: 8 },
  body: { flex: 1, paddingHorizontal: 16 },
  head: { fontSize: 16, fontWeight: '700', marginVertical: 10 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10 },
  label: { color: '#55655F' },
  value: { fontSize: 18, fontWeight: '700', marginTop: 4 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#9AABA4', borderRadius: 8, padding: 10, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 6, marginTop: 8 },
  btn: { flexGrow: 1, backgroundColor: '#0B6B50', borderRadius: 10, padding: 12, alignItems: 'center', marginTop: 4 },
  btnOff: { backgroundColor: '#fff' },
  btnText: { color: '#fff', fontWeight: '700' },
});
