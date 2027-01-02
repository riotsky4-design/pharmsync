import { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Path, Circle, Line, Text as SvgText } from 'react-native-svg';
import Skrini, { Nyumbani } from './Skrini';

const BLUU = '#0A4BEA', INK = '#FFFFFF', KIJIVU = '#9FB2E8';
const siku = (d) => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const nyuma = (n) => { const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - n); return x; };
const tsh = (n) => 'TSh ' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const sum = (l, f) => l.reduce((a, x) => a + f(x), 0);
const int = (v) => (/^\d+$/.test(String(v ?? '').trim()) ? Number(v) : null);
const ICON = { Nyumbani: 'home', Uza: 'cart', Hesabu: 'calculator', Zaidi: 'menu' };

async function all(query) {
  let out = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await query().range(i, i + 999);
    if (error) throw error;
    out = out.concat(data);
    if (data.length < 1000) return out;
  }
}

function Button({ title, onPress, disabled, color = BLUU }) {
  return (
    <Pressable onPress={onPress} disabled={disabled}
      style={{ backgroundColor: color, opacity: disabled ? 0.5 : 1, borderRadius: 16, padding: 14, alignItems: 'center', marginBottom: 4 }}>
      <Text style={{ color: '#fff', fontWeight: '800' }}>{title}</Text>
    </Pressable>
  );
}

function Tile({ icon, lib: Lib = Ionicons, label, value, color, bg }) {
  return (
    <View style={{ width: '48.5%', flexDirection: 'row', alignItems: 'center', backgroundColor: bg, borderRadius: 22, padding: 12, gap: 10, elevation: 2 }}>
      <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: color + '22', alignItems: 'center', justifyContent: 'center' }}>
        <Lib name={icon} size={28} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: INK, fontSize: 12, fontWeight: '700' }}>{label}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: INK, fontSize: 18, fontWeight: '800' }}>{value}</Text>
      </View>
    </View>
  );
}

function Chart({ data }) {
  const [w, setW] = useState(0);
  const top = Math.max(4000, Math.ceil(Math.max(...data.map((p) => p.v)) / 4000) * 4000);
  const x = (i) => 40 + (i * (w - 52)) / (data.length - 1);
  const y = (v) => 112 - (v / top) * 100;
  const line = data.map((p, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(p.v)).join(' ');
  const fupi = (v) => (v >= 1000000 ? +(v / 1000000).toFixed(1) + 'M' : v / 1000 + 'k');
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <Svg width={w} height={136}>
          {[0, 0.5, 1].map((k) => <Line key={k} x1={40} x2={w - 12} y1={y(top * k)} y2={y(top * k)} stroke="#1D2E6B" />)}
          {[0, 0.5, 1].map((k) => <SvgText key={'t' + k} x={2} y={y(top * k) + 4} fontSize="10" fill={KIJIVU}>{fupi(top * k)}</SvgText>)}
          <Path d={line + ` L${x(data.length - 1)} 112 L${x(0)} 112 Z`} fill={BLUU} fillOpacity={0.12} />
          <Path d={line} stroke="#00D4FF" strokeWidth={2.5} fill="none" />
          {data.length <= 7 && data.map((p, i) => <Circle key={i} cx={x(i)} cy={y(p.v)} r={4} fill={BLUU} />)}
          {data.map((p, i) => (data.length <= 7 || i % 7 === 1) && (
            <SvgText key={'d' + i} x={x(i)} y={130} fontSize="10" textAnchor="middle" fill={INK}>{p.d}</SvgText>
          ))}
        </Svg>
      )}
    </View>
  );
}

export default function Duka({ db, me, code }) {
  const boss = me.role === 'boss';
  const [d, setD] = useState({ dawa: [], mauzo: [], matumizi: [], hasara: [], watu: [] });
  const [tab, setTab] = useState('Nyumbani');
  const [f, setF] = useState({});
  const [msg, setMsg] = useState('Inapakia...');
  const [busy, setBusy] = useState(false);
  const [siku7, setSiku7] = useState(7);

  const load = async () => {
    try {
      const mwezi = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      const from = new Date(Math.min(mwezi, nyuma(30))).toISOString();
      const [dawa, mauzo, matumizi, hasara, watu] = await Promise.all([
        all(() => db.from('products').select('*').order('jina').order('id')),
        all(() => db.from('sales').select('*, products(jina)').or(`created_at.gte.${from},deni.eq.true`).order('created_at').order('id')),
        all(() => db.from('expenses').select('*').gte('created_at', from).order('id')),
        all(() => db.from('losses').select('*, products(jina,uza)').gte('created_at', from).order('id')),
        all(() => db.from('members').select('*').order('user_id')),
      ]);
      setD({ dawa, mauzo, matumizi, hasara, watu });
      return true;
    } catch (e) { setMsg('Hitilafu: ' + e.message); return false; }
  };
  useEffect(() => {
    load().then((ok) => ok && setMsg(''));
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);

  const act = async (fn, args, ok, clear = []) => {
    if (busy) return;
    setBusy(true);
    const { error } = await db.rpc(fn, args);
    if (error) setMsg('Hitilafu: ' + error.message);
    else {
      setMsg(ok);
      setF((o) => { const n = { ...o }; clear.forEach((k) => delete n[k]); return n; });
      await load();
    }
    setBusy(false);
  };
  const go = (t) => { setTab(t); setMsg(''); };

  const field = (k, label) => (
    <TextInput key={k} placeholder={label} placeholderTextColor="#7A8299" value={f[k] ?? ''}
      onChangeText={(v) => setF((o) => ({ ...o, [k]: v }))}
      style={{ backgroundColor: '#0B1640', color: INK, borderRadius: 16, padding: 14, marginBottom: 8 }} />
  );
  const card = (key, title, body, kids) => (
    <View key={key} style={{ backgroundColor: '#0B1640', borderRadius: 22, padding: 16, marginBottom: 12, gap: 8, elevation: 2 }}>
      <Text style={{ color: KIJIVU }}>{title}</Text>
      {!!body && <Text style={{ color: INK, fontSize: 19, fontWeight: '800' }}>{body}</Text>}
      {kids}
    </View>
  );
  const head = (t) => <Text style={{ color: INK, fontWeight: '800', fontSize: 16, marginVertical: 8 }}>{t}</Text>;

  const leo = siku(new Date());
  const zaLeo = (x) => siku(x.created_at) === leo;
  const zaMwezi = (x) => siku(x.created_at).startsWith(leo.slice(0, 7));
  const mauzoYa = (tarehe) => sum(d.mauzo.filter((m) => siku(m.created_at) === tarehe), (m) => m.jumla);
  const faida = (test) => sum(d.mauzo.filter(test), (m) => m.jumla - m.gharama) - sum(d.matumizi.filter(test), (m) => m.kiasi);
  const mauzoLeo = d.mauzo.filter(zaLeo);
  const jumla = mauzoYa(leo), jana = mauzoYa(siku(nyuma(1)));
  const asilimia = jana ? Math.round(((jumla - jana) / jana) * 100) : null;
  const pesa = sum(mauzoLeo.filter((m) => !m.deni), (m) => m.jumla)
    + sum(d.mauzo.filter((m) => m.lipwa && siku(m.lipwa) === leo), (m) => m.jumla);
  const tarajiwa = pesa - sum(d.matumizi.filter(zaLeo), (m) => m.kiasi);
  const chache = d.dawa.filter((x) => x.stock <= 10);
  const expiry = d.dawa.filter((x) => x.expiry <= siku(nyuma(-60)));
  const arifa = chache.length + expiry.length;
  const trend = Array.from({ length: siku7 }, (_, i) => {
    const t = nyuma(siku7 - 1 - i);
    return { v: mauzoYa(siku(t)), d: siku7 === 7 ? ['Jpl', 'Jtt', 'Jnn', 'Jtn', 'Alh', 'Iju', 'Jms'][t.getDay()] : t.getDate() + '/' + (t.getMonth() + 1) };
  });

  const sajili = () => {
    const n = int(f.nunua), u = int(f.uza), s = int(f.stock);
    if (!f.jina?.trim() || n === null || u === null || s === null || !/^\d{4}-\d{2}-\d{2}$/.test(f.expiry || ''))
      return setMsg('Jaza jina, bei na idadi (namba tu), expiry mfano 2027-06-30');
    act('sajili_dawa', { j: f.jina.trim(), m: f.mt || '', n, u, s, e: f.expiry }, 'Dawa imesajiliwa', ['jina', 'mt', 'nunua', 'uza', 'stock', 'expiry']);
  };
  const uza = (x, deni) => {
    const n = int(f.idadi || '1');
    if (!n) return setMsg('Weka idadi sahihi');
    if (deni && !f.mteja?.trim()) return setMsg('Andika jina la mteja');
    act('uza_dawa', { dawa: x.id, n, ni_deni: deni, jina_mteja: deni ? f.mteja.trim() : null }, 'Umeuza ' + n + ' x ' + x.jina, ['idadi', 'mteja']);
  };
  const badili = (x, fn) => {
    const n = int(f['q' + x.id]);
    if (n === null) return setMsg('Weka namba kwenye kisanduku cha dawa hiyo');
    act(fn, fn === 'ongeza_stock' ? { dawa: x.id, n } : { dawa: x.id, rafu: n }, 'Stock imesasishwa', ['q' + x.id]);
  };
  const matumizi = () => {
    const k = int(f.kiasi);
    if (!k || !f.maelezo?.trim()) return setMsg('Andika maelezo na kiasi');
    act('ongeza_matumizi', { m: f.maelezo.trim(), k }, 'Imehifadhiwa', ['maelezo', 'kiasi']);
  };

  const tabs = boss ? ['Nyumbani', 'Uza', 'Stock', 'Hesabu', 'Zaidi'] : ['Nyumbani', 'Stock', 'Zaidi'];

  return (
    <View style={{ flex: 1, backgroundColor: '#020820' }}>
      <StatusBar style="light" />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 44, paddingHorizontal: 18, paddingBottom: 8 }}>
        <Pressable accessibilityLabel="Menu" onPress={() => go('Zaidi')}><Ionicons name="menu" size={32} color={INK} /></Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ position: 'absolute', width: 18, height: 44, borderRadius: 6, backgroundColor: BLUU }} />
            <View style={{ position: 'absolute', width: 44, height: 18, borderRadius: 6, backgroundColor: BLUU }} />
            <MaterialCommunityIcons name="pill" size={20} color="#fff" />
          </View>
          <View>
            <Text style={{ color: INK, fontSize: 22, fontWeight: '800' }}>PharmSync</Text>
            <Text style={{ color: KIJIVU, fontSize: 11 }}>Simple • Fast • Reliable</Text>
          </View>
        </View>
        <Pressable accessibilityLabel="Arifa" onPress={() => go('Arifa')}>
          <Ionicons name="notifications-outline" size={30} color={INK} />
          {arifa > 0 && (
            <View style={{ position: 'absolute', right: -6, top: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#E5202E', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{arifa}</Text>
            </View>
          )}
        </Pressable>
      </View>
      {!!msg && <Text style={{ backgroundColor: '#FFF1C2', color: '#0A1440', padding: 10 }}>{msg}</Text>}

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {tab === 'Nyumbani' && (
          <Nyumbani boss={boss} go={go} tsh={tsh} jumla={jumla} jana={jana} faida={faida(zaLeo)}
            faidaJana={faida((x) => siku(x.created_at) === siku(nyuma(1)))} idadi={d.dawa.length} chache={chache}
            siku7={siku7} setSiku7={setSiku7} chart={<Chart data={trend} />} />
        )}
        <Skrini tab={tab} db={db} me={me} boss={boss} d={d} f={f} field={field} card={card} head={head} B={Button}
          act={act} busy={busy} setMsg={setMsg} tsh={tsh} siku={siku} />

        {tab === 'Uza' && (
          <>
            {field('tafuta', 'Tafuta dawa')}
            {field('idadi', 'Idadi (ukiacha ni 1)')}
            {field('mteja', 'Jina la mteja (deni tu)')}
            {d.dawa.filter((x) => x.jina.toLowerCase().includes((f.tafuta || '').toLowerCase())).map((x) =>
              card(x.id, x.jina + ' · stock ' + x.stock, tsh(x.uza), (
                <>
                  <Button title="Uza cash" disabled={busy} onPress={() => uza(x, false)} />
                  <Button title="Uza kwa deni" disabled={busy} color="#8A6D00" onPress={() => uza(x, true)} />
                </>
              )))}
          </>
        )}

        {tab === 'Stock' && (
          <>
            {boss && (
              <>
                {head('Sajili dawa mpya')}
                {field('jina', 'Jina na kipimo')}
                {field('mt', 'Manufacturer')}
                {field('nunua', 'Bei ya kununua')}
                {field('uza', 'Bei ya kuuza')}
                {field('stock', 'Idadi')}
                {field('expiry', 'Expiry (2027-06-30)')}
                <Button title="Sajili" disabled={busy} onPress={sajili} />
              </>
            )}
            {head('Dawa zilizopo')}
            {d.dawa.map((x) => card(x.id, x.jina + ' · exp ' + x.expiry, 'Stock ' + x.stock, boss && (
              <>
                {field('q' + x.id, 'Namba')}
                <Button title="Ongeza mzigo mpya" disabled={busy} onPress={() => badili(x, 'ongeza_stock')} />
                <Button title="Nimehesabu rafu (jumla)" disabled={busy} color="#8A6D00" onPress={() => badili(x, 'hesabu_stock')} />
              </>
            )))}
          </>
        )}

        {tab === 'Hesabu' && (
          <>
            {card('t', 'Cash tarajiwa leo', tsh(tarajiwa))}
            {field('cash', 'Cash uliyohesabu')}
            {int(f.cash) !== null && card('df', 'Tofauti', tsh(int(f.cash) - tarajiwa))}
            {head('Matumizi')}
            {field('maelezo', 'Maelezo')}
            {field('kiasi', 'Kiasi')}
            <Button title="Hifadhi matumizi" disabled={busy} onPress={matumizi} />
            {head('Madeni')}
            {d.mauzo.filter((m) => m.deni && !m.lipwa).map((m) => card(m.id, m.mteja + ' · ' + m.products?.jina, tsh(m.jumla),
              <Button title="Amelipa" disabled={busy} onPress={() => act('lipa_deni', { sale: m.id }, 'Deni limelipwa')} />))}
          </>
        )}

        {tab === 'Arifa' && (
          <>
            {head('Stock chache')}
            {chache.map((x) => card(x.id, x.jina, x.stock + ' zimebaki'))}
            {head('Expiry ndani ya siku 60')}
            {expiry.map((x) => card('e' + x.id, x.jina, x.expiry))}
          </>
        )}

        {tab === 'Zaidi' && (
          <>
            {card('me', me.role, me.jina, !!code && <Text style={{ color: INK }}>Code ya wafanyakazi: {code}</Text>)}
            {boss && (
              <>
                {card('fl', 'Faida ya leo', tsh(faida(zaLeo)))}
                {card('fm', 'Faida ya mwezi huu', tsh(faida(zaMwezi)))}
                {head('Wafanyakazi leo')}
                {d.watu.map((w) => {
                  const s = mauzoLeo.filter((m) => m.user_id === w.user_id);
                  return card(w.user_id, w.jina + ' · mauzo ' + s.length, tsh(sum(s, (m) => m.jumla)));
                })}
                {head('Agiza mapema')}
                {d.dawa.map((x) => {
                  const kwaSiku = sum(d.mauzo.filter((m) => m.product_id === x.id && zaMwezi(m)), (m) => m.idadi) / new Date().getDate();
                  const zimebaki = kwaSiku ? x.stock / kwaSiku : Infinity;
                  return zimebaki <= 7 || x.stock <= 10 ? card(x.id, x.jina, 'Stock ' + x.stock + (kwaSiku ? ' · siku ~' + Math.floor(zimebaki) : '')) : null;
                })}
                {head('Upotevu mwezi huu')}
                {d.hasara.filter(zaMwezi).map((h) => card(h.id, siku(h.created_at) + ' · ' + h.products?.jina, h.idadi + ' · ' + tsh(h.idadi * (h.products?.uza || 0))))}
                {head('History ya leo')}
                {[...mauzoLeo].reverse().map((m) => card(m.id,
                  new Date(m.created_at).toLocaleTimeString() + ' · ' + (d.watu.find((w) => w.user_id === m.user_id)?.jina || ''),
                  m.products?.jina + ' x' + m.idadi + ' · ' + tsh(m.jumla)))}
              </>
            )}
            <Button title="Toka" color="#A8261B" onPress={() => db.auth.signOut()} />
          </>
        )}
      </ScrollView>

      <View style={{ flexDirection: 'row', gap: 4, margin: 10, marginBottom: 30, padding: 6, borderRadius: 30, borderWidth: 1, borderColor: '#17379A', backgroundColor: '#050D30' }}>
        {[['Nyumbani', 'home'], ['Uza', 'cart'], ['Stock', 'cube'], ['Zaidi', 'ellipsis-horizontal']].map(([t, icon]) => (
          <Pressable key={t} onPress={() => go(t)} style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 22, borderWidth: 1.5, borderColor: tab === t ? '#1E9BFF' : 'transparent', backgroundColor: tab === t ? '#0A2A8C' : 'transparent' }}>
            <Ionicons name={icon} size={24} color={tab === t ? '#1FC8FF' : '#fff'} />
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{t}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
