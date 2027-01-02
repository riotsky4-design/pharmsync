import { useEffect, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

const W = '#fff', C = '#1FC8FF';
const box = (colors, border, kids, extra) => (
  <LinearGradient colors={colors} style={[{ borderRadius: 22, borderWidth: 1.5, borderColor: border, padding: 16, marginBottom: 12 }, extra]}>{kids}</LinearGradient>
);
const row = { flexDirection: 'row', alignItems: 'center', gap: 12 };
const badiliko = (a, b) => (b > 0 ? (a >= b ? '↑ +' : '↓ ') + Math.round(((a - b) / b) * 100) + '%' : '');

export function Nyumbani({ boss, go, tsh, jumla, jana, faida, faidaJana, idadi, chache, siku7, setSiku7, chart }) {
  const menu = [['Wateja', 'people'], ['Ripoti', 'stats-chart'], ['Wafanyakazi', 'person'], ['Chat', 'chatbubble-ellipses'], ['Hesabu', 'calculator'], ['Mipangilio', 'settings'], ['Historia', 'time']]
    .filter(([t]) => boss || !['Ripoti', 'Wafanyakazi', 'Hesabu', 'Historia'].includes(t));
  const pct = (a, b) => <Text style={{ color: a >= b ? '#35F06A' : '#FF8A80', fontWeight: '800' }}>{badiliko(a, b)}</Text>;
  return (
    <View>
      <View style={[row, { marginBottom: 14 }]}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: W, fontSize: 24, fontWeight: '800', fontStyle: 'italic' }}>Smart Pharmacy,</Text>
          <Text style={{ color: C, fontSize: 28, fontWeight: '800', fontStyle: 'italic' }}>Better Care!</Text>
        </View>
        <MaterialCommunityIcons name="pill" size={70} color="#2F7BFF" />
      </View>
      {box(['#0A2A9C', '#06175C'], '#1E9BFF', <View style={row}>
        <Ionicons name="cart" size={44} color={W} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: W }}>Mauzo ya leo</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: W, fontSize: 30, fontWeight: '800' }}>{tsh(jumla)}</Text>
          {pct(jumla, jana)}
        </View>
        <Ionicons name="stats-chart" size={48} color={C} />
      </View>)}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {boss && box(['#064A2E', '#03231C'], '#12B76A', <View>
          <Ionicons name="cash" size={28} color="#3CF09A" />
          <Text style={{ color: W }}>Faida ya leo</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: W, fontSize: 20, fontWeight: '800' }}>{tsh(faida)}</Text>
          {pct(faida, faidaJana)}
        </View>, { flex: 1 })}
        {box(['#2C1276', '#150A40'], '#7C4DFF', <View>
          <Ionicons name="cube" size={28} color="#B79CFF" />
          <Text style={{ color: W }}>Stock Iliyopo</Text>
          <Text style={{ color: W, fontSize: 20, fontWeight: '800' }}>{idadi} Dawa</Text>
        </View>, { flex: 1 })}
      </View>
      <Pressable onPress={() => go('Arifa')}>
        {box(['#3A2A05', '#171208'], '#F5B301', <View style={row}>
          <Ionicons name="warning" size={34} color="#FFD21F" />
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#FFD21F', fontWeight: '800' }}>Stock Chache</Text>
            <Text style={{ color: W }}>{chache.length ? chache[0].jina + ' (' + chache[0].stock + ' zimebaki)' : 'Hakuna kwa sasa'}</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={W} />
        </View>)}
      </Pressable>
      <Pressable onPress={() => go('Uza')}>
        {box(['#0A5CFF', '#0228B8'], '#35C3FF', <View style={[row, { justifyContent: 'center' }]}>
          <Ionicons name="cart" size={28} color={W} />
          <Text style={{ color: W, fontSize: 18, fontWeight: '800' }}>Uza Dawa</Text>
          <Ionicons name="chevron-forward" size={24} color={W} />
        </View>, { borderRadius: 34 })}
      </Pressable>
      <View style={[row, { marginBottom: 8 }]}>
        <Ionicons name="grid" size={20} color={C} />
        <Text style={{ flex: 1, color: W, fontWeight: '800', fontSize: 17 }}>Matumizi</Text>
        <Text onPress={() => go('Zaidi')} style={{ color: C, fontWeight: '800' }}>Zaidi ›</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        {menu.map(([t, icon]) => (
          <Pressable key={t} onPress={() => go(t)} style={{ width: '31%', alignItems: 'center', padding: 12, borderRadius: 18, borderWidth: 1, borderColor: '#17379A', backgroundColor: '#07123A' }}>
            <Ionicons name={icon} size={28} color={C} />
            <Text numberOfLines={1} style={{ color: W, fontSize: 12, fontWeight: '700' }}>{t}</Text>
          </Pressable>
        ))}
      </View>
      {box(['#07133F', '#040B28'], '#17379A', <View>
        <View style={[row, { marginBottom: 8 }]}>
          <Ionicons name="trending-up" size={24} color={C} />
          <Text style={{ flex: 1, color: W, fontWeight: '800' }}>Trend ya Mauzo</Text>
          <Text onPress={() => setSiku7(siku7 === 7 ? 30 : 7)} style={{ color: W, borderWidth: 1, borderColor: '#2457D6', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 6 }}>Siku {siku7} ⌄</Text>
        </View>
        {chart}
      </View>)}
    </View>
  );
}

export default function Skrini({ tab, db, me, boss, d, f, field, card, head, B, act, busy, setMsg, tsh, siku }) {
  const [chat, setChat] = useState([]);
  const [sure, setSure] = useState('');
  const [muda, setMuda] = useState(1);
  const [kazi, setKazi] = useState([]);
  const [siku_, setSiku_] = useState([]);
  useEffect(() => {
    if (tab !== 'Historia' || !boss) return;
    Promise.all([
      db.from('activity').select('*').order('id', { ascending: false }).limit(200),
      db.from('closings').select('*').order('tarehe', { ascending: false }).limit(31),
    ]).then(([a, c]) => {
      if (a.error || c.error) return setMsg('Historia: ' + (a.error || c.error).message);
      setKazi(a.data); setSiku_(c.data);
    });
  }, [tab, d]);
  const pata = async () => {
    const { data, error } = await db.from('messages').select('*').order('id', { ascending: false }).limit(50);
    if (error) return setMsg('Chat: ' + error.message);
    setChat(data);
  };
  useEffect(() => {
    if (tab !== 'Chat') return;
    pata();
    const t = setInterval(pata, 5000);
    return () => clearInterval(t);
  }, [tab]);
  const tuma = async () => {
    const ujumbe = (f.ujumbe || '').trim();
    if (!ujumbe) return;
    const { error } = await db.from('messages').insert({ jina: me.jina, ujumbe });
    if (error) return setMsg('Chat: ' + error.message);
    f.ujumbe = '';
    setMsg('');
    pata();
  };
  const sum = (l, fn) => l.reduce((a, x) => a + fn(x), 0);
  const kuanzia = siku(Date.now() - (muda - 1) * 86400000);
  const ndani = (x) => siku(x.created_at) >= kuanzia;

  if (tab === 'Wateja') {
    const deni = d.mauzo.filter((m) => m.deni && !m.lipwa);
    return (
      <View>
        {head('Wateja wenye madeni')}
        {card('jm', 'Jumla ya madeni', tsh(sum(deni, (m) => m.jumla)))}
        {deni.map((m) => card(m.id, m.mteja + ' · ' + m.products?.jina, tsh(m.jumla),
          <B title="Amelipa" disabled={busy} onPress={() => act('lipa_deni', { sale: m.id }, 'Deni limelipwa')} />))}
      </View>
    );
  }
  if (tab === 'Ripoti' && boss) {
    const s = d.mauzo.filter(ndani);
    const mauzo = sum(s, (m) => m.jumla), gharama = sum(s, (m) => m.gharama), matumizi = sum(d.matumizi.filter(ndani), (m) => m.kiasi);
    const top = {};
    s.forEach((m) => { const k = m.products?.jina; top[k] = (top[k] || 0) + m.idadi; });
    return (
      <View>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          {[[1, 'Leo'], [7, 'Siku 7'], [30, 'Siku 30']].map(([n, t]) => (
            <View key={n} style={{ flex: 1 }}><B title={t} color={muda === n ? '#0A5CFF' : '#17254F'} onPress={() => setMuda(n)} /></View>
          ))}
        </View>
        {card('m', 'Mauzo', tsh(mauzo))}
        {card('g', 'Gharama ya dawa', tsh(gharama))}
        {card('x', 'Matumizi', tsh(matumizi))}
        {card('p', 'Faida halisi', tsh(mauzo - gharama - matumizi))}
        {head('Zinazouzwa sana')}
        {Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([jina, n]) => card(jina, jina, n + ' zimeuzwa'))}
      </View>
    );
  }
  if (tab === 'Wafanyakazi' && boss) {
    return (
      <View>
        {head('Wafanyakazi (siku 30)')}
        {d.watu.map((w) => {
          const s = d.mauzo.filter((m) => m.user_id === w.user_id && siku(m.created_at) >= siku(Date.now() - 29 * 86400000));
          const leo = s.filter((m) => siku(m.created_at) === siku(Date.now()));
          return card(w.user_id, w.jina + ' · ' + w.role, tsh(sum(s, (m) => m.jumla)), (
            <>
              <Text style={{ color: '#9FB2E8' }}>Leo: mauzo {leo.length}, {tsh(sum(leo, (m) => m.jumla))}</Text>
              {w.role === 'staff' && (
                <B title={sure === w.user_id ? 'Bonyeza tena kuthibitisha' : 'Mwondoe'} color="#A8261B" disabled={busy}
                  onPress={() => { if (sure !== w.user_id) return setSure(w.user_id); setSure(''); act('ondoa_mfanyakazi', { mtu: w.user_id }, 'Ameondolewa'); }} />
              )}
            </>
          ));
        })}
      </View>
    );
  }
  if (tab === 'Chat') {
    return (
      <View>
        {field('ujumbe', 'Andika ujumbe')}
        <B title="Tuma" onPress={tuma} />
        {chat.map((c) => card(c.id, c.jina + ' · ' + new Date(c.created_at).toLocaleString(), c.ujumbe))}
      </View>
    );
  }
  if (tab === 'Historia' && boss) {
    const funga = () => /^\d+$/.test(f.hesabu || '')
      ? act('funga_siku', { cash: Number(f.hesabu) }, 'Hesabu za leo zimefungwa', ['hesabu'])
      : setMsg('Andika cash uliyohesabu (namba tu)');
    return (
      <View>
        {head('Funga hesabu')}
        {field('hesabu', 'Cash uliyohesabu')}
        <B title="Funga hesabu za leo" disabled={busy} onPress={funga} />
        {siku_.map((c) => card(c.tarehe, c.tarehe + ' · mauzo ' + tsh(c.mauzo) + ' · faida ' + tsh(c.faida),
          c.halisi === null ? 'Cash haijahesabiwa' : 'Tofauti ' + tsh(c.halisi - c.tarajiwa)))}
        {head('Shughuli zote')}
        {kazi.map((k) => card(k.id, new Date(k.created_at).toLocaleString() + ' · ' + (d.watu.find((w) => w.user_id === k.user_id)?.jina || ''), k.maelezo))}
        {head('Futa mauzo yaliyokosewa')}
        {[...d.mauzo].reverse().slice(0, 20).map((m) => card(m.id, new Date(m.created_at).toLocaleString(), m.products?.jina + ' x' + m.idadi + ' · ' + tsh(m.jumla),
          <B title={sure === m.id ? 'Bonyeza tena kuthibitisha' : 'Futa'} color="#A8261B" disabled={busy}
            onPress={() => { if (sure !== m.id) return setSure(m.id); setSure(''); act('futa_mauzo', { sale: m.id }, 'Mauzo yamefutwa'); }} />))}
      </View>
    );
  }
  if (tab === 'Mipangilio') {
    return (
      <View>
        {head('Badili majina')}
        {field('jinaLangu', 'Jina lako jipya')}
        {boss && field('jinaDuka', 'Jina jipya la pharmacy')}
        <B title="Hifadhi" disabled={busy} onPress={() => act('badili_jina', { mimi: f.jinaLangu || '', duka: f.jinaDuka || '' }, 'Imehifadhiwa. Funga app ufungue tena.', ['jinaLangu', 'jinaDuka'])} />
        {boss && head('Badili bei za dawa')}
        {boss && d.dawa.map((x) => card(x.id, x.jina + ' · sasa: ' + tsh(x.nunua) + ' / ' + tsh(x.uza), '', (
          <>
            {field('n' + x.id, 'Bei mpya ya kununua')}
            {field('u' + x.id, 'Bei mpya ya kuuza')}
            <B title="Badili bei" disabled={busy} onPress={() => /^\d+$/.test(f['n' + x.id] || '') && /^\d+$/.test(f['u' + x.id] || '')
              ? act('badili_bei', { dawa: x.id, n: Number(f['n' + x.id]), u: Number(f['u' + x.id]) }, 'Bei imebadilishwa', ['n' + x.id, 'u' + x.id])
              : setMsg('Jaza bei zote mbili (namba tu)')} />
          </>
        )))}
        <B title="Toka (Logout)" color="#A8261B" onPress={() => db.auth.signOut()} />
      </View>
    );
  }
  return null;
}
