import { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';

const BLUU = '#2447C6';
const siku = (d) => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const tsh = (n) => 'TSh ' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const sum = (l, f) => l.reduce((a, x) => a + f(x), 0);
const int = (v) => (/^\d+$/.test(String(v ?? '').trim()) ? Number(v) : null);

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
      style={{ backgroundColor: color, opacity: disabled ? 0.5 : 1, borderRadius: 14, padding: 14, alignItems: 'center', marginBottom: 4 }}>
      <Text style={{ color: '#fff', fontWeight: '700' }}>{title}</Text>
    </Pressable>
  );
}

export default function Duka({ db, me }) {
  const boss = me.role === 'boss';
  const [d, setD] = useState({ dawa: [], mauzo: [], matumizi: [], hasara: [], watu: [] });
  const [tab, setTab] = useState('Nyumbani');
  const [f, setF] = useState({});
  const [msg, setMsg] = useState('Inapakia...');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const now = new Date();
      const from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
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

  const field = (k, label) => (
    <TextInput key={k} placeholder={label} placeholderTextColor="#7A8299" value={f[k] ?? ''}
      onChangeText={(v) => setF((o) => ({ ...o, [k]: v }))}
      style={{ backgroundColor: '#fff', color: '#111C3A', borderRadius: 14, padding: 14, marginBottom: 8 }} />
  );
  const card = (key, title, body, kids) => (
    <View key={key} style={{ backgroundColor: '#fff', borderRadius: 18, padding: 16, marginBottom: 12, gap: 8, elevation: 2 }}>
      <Text style={{ color: '#59627A' }}>{title}</Text>
      {!!body && <Text style={{ color: '#111C3A', fontSize: 19, fontWeight: '800' }}>{body}</Text>}
      {kids}
    </View>
  );
  const head = (t) => <Text style={{ color: '#111C3A', fontWeight: '800', fontSize: 16, marginVertical: 8 }}>{t}</Text>;

  const leo = siku(new Date());
  const zaLeo = (x) => siku(x.created_at) === leo;
  const zaMwezi = (x) => siku(x.created_at).startsWith(leo.slice(0, 7));
  const faida = (test) => sum(d.mauzo.filter(test), (m) => m.jumla - m.gharama) - sum(d.matumizi.filter(test), (m) => m.kiasi);
  const mauzoLeo = d.mauzo.filter(zaLeo);
  const tarajiwa = sum(mauzoLeo.filter((m) => !m.deni), (m) => m.jumla)
    + sum(d.mauzo.filter((m) => m.lipwa && siku(m.lipwa) === leo), (m) => m.jumla)
    - sum(d.matumizi.filter(zaLeo), (m) => m.kiasi);
  const chache = d.dawa.filter((x) => x.stock <= 10);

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

  const tabs = boss ? ['Nyumbani', 'Uza', 'Stock', 'Hesabu', 'Boss'] : ['Nyumbani', 'Stock', 'Uza'];

  return (
    <View style={{ flex: 1, backgroundColor: '#EEF2FB' }}>
      {!!msg && <Text style={{ backgroundColor: '#FFF1C2', color: '#111C3A', padding: 10 }}>{msg}</Text>}
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
        {tab === 'Nyumbani' && (
          <>
            <View style={{ backgroundColor: BLUU, borderRadius: 26, padding: 24, marginBottom: 12 }}>
              <Text style={{ color: '#fff' }}>{boss ? 'Mauzo ya leo' : 'Mauzo yangu ya leo'}</Text>
              <Text style={{ color: '#fff', fontSize: 36, fontWeight: '800' }}>{tsh(sum(mauzoLeo, (m) => m.jumla))}</Text>
            </View>
            {boss && card('nf', 'Faida ya leo', tsh(faida(zaLeo)))}
            {boss && card('nc', 'Cash tarajiwa', tsh(tarajiwa))}
            <Button title="+ Uza Dawa" onPress={() => setTab('Uza')} />
            {head('Zinakaribia kuisha')}
            {chache.map((x) => card(x.id, x.jina, x.stock + ' zimebaki'))}
            {!chache.length && card('sawa', 'Hakuna dawa inayokaribia kuisha')}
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

        {tab === 'Boss' && (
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
              const siku_ = kwaSiku ? x.stock / kwaSiku : Infinity;
              return siku_ <= 7 || x.stock <= 10 ? card(x.id, x.jina, 'Zimebaki ' + x.stock + (kwaSiku ? ' · siku ~' + Math.floor(siku_) : '')) : null;
            })}
            {head('Expiry ndani ya siku 60')}
            {d.dawa.filter((x) => x.expiry <= siku(Date.now() + 60 * 86400000)).map((x) => card(x.id, x.jina, x.expiry))}
            {head('Upotevu mwezi huu')}
            {d.hasara.map((h) => card(h.id, siku(h.created_at) + ' · ' + h.products?.jina, h.idadi + ' · ' + tsh(h.idadi * (h.products?.uza || 0))))}
            {head('History ya leo')}
            {[...mauzoLeo].reverse().map((m) => card(m.id,
              new Date(m.created_at).toLocaleTimeString() + ' · ' + (d.watu.find((w) => w.user_id === m.user_id)?.jina || ''),
              m.products?.jina + ' x' + m.idadi + ' · ' + tsh(m.jumla)))}
          </>
        )}
      </ScrollView>

      <View style={{ flexDirection: 'row', alignItems: 'flex-end', backgroundColor: '#fff', paddingHorizontal: 6, paddingTop: 6, paddingBottom: 28, borderTopLeftRadius: 24, borderTopRightRadius: 24, elevation: 12 }}>
        {tabs.map((t) => {
          const on = tab === t, mid = t === 'Stock';
          return (
            <Pressable key={t} onPress={() => { setTab(t); setMsg(''); }} style={{ flex: 1, alignItems: 'center' }}>
              <View style={mid
                ? { width: 74, height: 74, borderRadius: 37, marginTop: -34, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? '#16318F' : BLUU, borderWidth: 5, borderColor: '#EEF2FB', elevation: 14 }
                : { paddingVertical: 12 }}>
                <Text numberOfLines={1} style={{ fontSize: mid ? 14 : 12, fontWeight: on || mid ? '800' : '500', color: mid ? '#fff' : on ? BLUU : '#59627A' }}>{t}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
