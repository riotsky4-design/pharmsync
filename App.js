import 'react-native-url-polyfill/auto';
import { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import Duka from './Duka';

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_KEY,
  { auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }
);

export default function App() {
  const [user, setUser] = useState(null);
  const [me, setMe] = useState(undefined);
  const [code, setCode] = useState('');
  const [f, setF] = useState({});
  const [msg, setMsg] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((_e, sess) => setUser(sess?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  const load = async () => {
    const { data, error } = await supabase.from('members').select('*').eq('user_id', user.id).maybeSingle();
    if (error) return setMsg(error.message);
    setMe(data);
    if (data?.role === 'boss') {
      const r = await supabase.from('pharmacies').select('code').single();
      setCode(r.data?.code ?? '');
    }
  };
  useEffect(() => {
    setMe(undefined); setCode('');
    if (user) load();
  }, [user?.id]);

  const run = async (p, after) => {
    const { error } = await p;
    setMsg(error ? error.message : '');
    if (!error && after) after();
  };
  const input = (k, label, secret) => (
    <TextInput placeholder={label} placeholderTextColor="#7A8299" secureTextEntry={secret} autoCapitalize="none"
      onChangeText={(v) => setF((o) => ({ ...o, [k]: v }))}
      style={{ backgroundColor: '#fff', color: '#0A1440', borderRadius: 16, padding: 15 }} />
  );
  const btn = (title, onPress, light) => (
    <Pressable onPress={onPress} style={{ backgroundColor: light ? '#DCE6FF' : '#0A4BEA', borderRadius: 18, padding: 16, alignItems: 'center' }}>
      <Text style={{ color: light ? '#0A4BEA' : '#fff', fontWeight: '800' }}>{title}</Text>
    </Pressable>
  );
  const cred = { email: (f.email || '').trim(), password: f.pass || '' };

  if (user && me) return <Duka db={supabase} me={me} code={code} />;

  return (
    <ScrollView style={{ backgroundColor: '#EEF2FD' }} contentContainerStyle={{ padding: 24, paddingTop: 80, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: 32, fontWeight: '800', color: '#0A1440', textAlign: 'center' }}>PharmSync</Text>
      <Text style={{ color: '#3A4470', textAlign: 'center', marginBottom: 12 }}>Simple • Fast • Reliable</Text>
      {!!msg && <Text style={{ color: '#A8261B' }}>{msg}</Text>}
      {!user ? (
        <>
          {input('email', 'Email')}
          {input('pass', 'Password (6+)', true)}
          {btn('Ingia', () => run(supabase.auth.signInWithPassword(cred)))}
          {btn('Jisajili', () => run(supabase.auth.signUp(cred)), true)}
        </>
      ) : me === null ? (
        <>
          {input('mimi', 'Jina lako')}
          {input('duka', 'Jina la pharmacy (Boss)')}
          {btn('Fungua pharmacy (Boss)', () => f.mimi && f.duka ? run(supabase.rpc('fungua_duka', { duka: f.duka, mimi: f.mimi }), load) : setMsg('Jaza jina lako na la pharmacy'))}
          {input('code', 'Code (mfanyakazi)')}
          {btn('Jiunge', () => f.mimi && f.code ? run(supabase.rpc('jiunge', { msimbo: f.code.trim(), mimi: f.mimi }), load) : setMsg('Jaza jina na code'), true)}
          {btn('Toka', () => supabase.auth.signOut(), true)}
        </>
      ) : (
        <Text style={{ textAlign: 'center' }}>Inapakia...</Text>
      )}
    </ScrollView>
  );
}
