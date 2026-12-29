import { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Path, Circle, Line, Text as SvgText } from 'react-native-svg';

const BLUU = '#0A4BEA', INK = '#0A1440', KIJIVU = '#4A547A';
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
          {[0, 0.5, 1].map((k) => <Line key={k} x1={40} x2={w - 12} y1={y(top * k)} y2={y(top * k)} stroke="#E3E9F8" />)}
          {[0, 0.5, 1].map((k) => <SvgText key={'t' + k} x={2} y={y(top * k) + 4} fontSize="10" fill={KIJIVU}>{fupi(top * k)}</SvgText>)}
          <Path d={line + ` L${x(data.length - 1)} 112 L${x(0)} 112 Z`} fill={BLUU} fillOpacity={0.12} />
          <Path d={line} stroke={BLUU} strokeWidth={2.5} fill="none" />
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
      style={{ backgroundColor: '#fff', color: INK, borderRadius: 16, padding: 14, marginBottom: 8 }} />
  );
  const card = (key, title, body, kids) => (
    <View key={key} style={{ backgroundColor: '#fff', borderRadius: 22, padding: 16, marginBottom: 12, gap: 8, elevation: 2 }}>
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
    <View style={{ flex: 1, backgroundColor: '#EEF2FD' }}>
      <StatusBar style="dark" />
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
      {!!msg && <Text style={{ backgroundColor: '#FFF1C2', color: INK, padding: 10 }}>{msg}</Text>}

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {tab === 'Nyumbani' && (
          <>
            <LinearGradient colors={['#0036C9', '#0A63F5']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={{ borderRadius: 26, padding: 22, overflow: 'hidden', marginBottom: 12, elevation: 6 }}>
              <Svg width="100%" height="80" viewBox="0 0 300 80" preserveAspectRatio="none" style={{ position: 'absolute', bottom: 0, left: 0 }}>
                <Path d="M0 80 C80 20 160 90 300 10 L300 80 Z" fill="#19B5FF" fillOpacity={0.35} />
              </Svg>
              <Ionicons name="stats-chart" size={54} color="#BFE6FF" style={{ position: 'absolute', right: 22, top: 30 }} />
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700' }}>Mauzo ya leo</Text>
              <Text style={{ color: '#fff', fontSize: 34, fontWeight: '800' }}>{tsh(jumla)}</Text>
              <Text style={{ color: asilimia !== null && asilimia < 0 ? '#FFD0CC' : '#4DFF9A', fontWeight: '800', fontSize: 16 }}>
                {asilimia === null ? 'Hakuna mauzo ya jana' : (asilimia < 0 ? '↓ ' : '↑ +') + asilimia + '%'}
              </Text>
            </LinearGradient>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginBottom: 14 }}>
              <Tile lib={MaterialCommunityIcons} icon="pill" color={BLUU} bg="#fff" label="Dawa Zilizouzwa" value={sum(mauzoLeo, (m) => m.idadi)} />
              <Tile icon="warning" color="#E5202E" bg="#FFEDF1" label="Stock Chache" value={chache.length} />
              <Tile icon="cash" color="#0F9D58" bg="#EFFBF4" label="Pesa za Leo" value={tsh(pesa)} />
              <Tile icon="people" color="#5B2BD9" bg="#F3EDFD" label="Wateja" value={mauzoLeo.length} />
            </View>
            <Pressable onPress={() => go('Uza')} style={{ marginBottom: 14 }}>
              <LinearGradient colors={['#0A63F5', '#0032D6']} style={{ borderRadius: 34, borderWidth: 3, borderColor: '#35C3FF', paddingVertical: 14, paddingHorizontal: 26, flexDirection: 'row', alignItems: 'center', elevation: 6 }}>
                <Ionicons name="cart" size={40} color="#fff" />
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>Uza Dawa</Text>
                  <Text style={{ color: '#DCE6FF' }}>Record Sale / Mauzo</Text>
                </View>
                <Ionicons name="chevron-forward" size={28} color="#fff" />
              </LinearGradient>
            </Pressable>
            <View style={{ backgroundColor: '#fff', borderRadius: 24, padding: 14, elevation: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <Ionicons name="stats-chart" size={24} color={BLUU} />
                <Text style={{ flex: 1, color: INK, fontSize: 16, fontWeight: '800' }}>Trend ya Mauzo</Text>
                <Pressable onPress={() => setSiku7(siku7 === 7 ? 30 : 7)} style={{ flexDirection: 'row', gap: 6, backgroundColor: '#EEF2FD', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8 }}>
                  <Text style={{ color: INK, fontWeight: '700' }}>Siku {siku7}</Text>
                  <Ionicons name="chevron-down" size={16} color={INK} />
                </Pressable>
              </View>
              <Chart data={trend} />
            </View>
          </>
        )}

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

      <View style={{ flexDirection: 'row', alignItems: 'flex-end', backgroundColor: '#fff', paddingHorizontal: 6, paddingTop: 6, paddingBottom: 28, borderTopLeftRadius: 30, borderTopRightRadius: 30, elevation: 14 }}>
        {tabs.map((t) => {
          const on = tab === t;
          if (t === 'Stock') return (
            <Pressable key={t} onPress={() => go(t)} style={{ flex: 1, alignItems: 'center' }}>
              <View style={{ width: 76, height: 76, borderRadius: 38, marginTop: -36, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? '#0032B8' : BLUU, borderWidth: 5, borderColor: '#EEF2FD', elevation: 16 }}>
                <MaterialCommunityIcons name="pill" size={24} color="#fff" />
                <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>Stock</Text>
              </View>
            </Pressable>
          );
          return (
            <Pressable key={t} onPress={() => go(t)} style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}>
              <Ionicons name={on ? ICON[t] : ICON[t] + '-outline'} size={25} color={on ? BLUU : KIJIVU} />
              <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: on ? '800' : '500', color: on ? INK : KIJIVU }}>{t}</Text>
              <View style={{ width: 40, height: 3, borderRadius: 2, marginTop: 3, backgroundColor: on ? BLUU : 'transparent' }} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
