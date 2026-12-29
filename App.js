import 'react-native-url-polyfill/auto';
import { useEffect, useState } from 'react';
import { View, Text, TextInput, Button, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import Duka from './Duka';

export const supabase = createClient(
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
    <TextInput placeholder={label} secureTextEntry={secret} autoCapitalize="none"
      onChangeText={(v) => setF((old) => ({ ...old, [k]: v }))}
      style={{ borderWidth: 1, borderRadius: 8, padding: 12 }} />
  );
  const cred = { email: (f.email || '').trim(), password: f.pass || '' };

  if (user && me) {
    return (
      <View style={{ flex: 1 }}>
        <View style={{ backgroundColor: '#2447C6', paddingTop: 44, paddingBottom: 14, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800' }}>{me.jina} ({me.role})</Text>
            {!!code && <Text style={{ color: '#fff' }}>Code: {code}</Text>}
          </View>
          <Text onPress={() => supabase.auth.signOut()} style={{ color: '#fff', padding: 10 }}>Toka</Text>
        </View>
        <Duka db={supabase} me={me} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 10 }}>
      <Text style={{ fontSize: 26, fontWeight: '700' }}>PharmSync</Text>
      {!!msg && <Text style={{ color: '#A8261B' }}>{msg}</Text>}
      {!user ? (
        <>
          {input('email', 'Email')}
          {input('pass', 'Password (6+)', true)}
          <Button title="Ingia" onPress={() => run(supabase.auth.signInWithPassword(cred))} />
          <Button title="Jisajili" onPress={() => run(supabase.auth.signUp(cred))} />
        </>
      ) : me === null ? (
        <>
          {input('mimi', 'Jina lako')}
          {input('duka', 'Jina la pharmacy (Boss)')}
          <Button title="Fungua pharmacy (Boss)"
            onPress={() => f.mimi && f.duka ? run(supabase.rpc('fungua_duka', { duka: f.duka, mimi: f.mimi }), load) : setMsg('Jaza jina lako na la pharmacy')} />
          {input('code', 'Code (mfanyakazi)')}
          <Button title="Jiunge"
            onPress={() => f.mimi && f.code ? run(supabase.rpc('jiunge', { msimbo: f.code.trim(), mimi: f.mimi }), load) : setMsg('Jaza jina na code')} />
          <Button title="Toka" onPress={() => supabase.auth.signOut()} />
        </>
      ) : (
        <Text>Inapakia...</Text>
      )}
    </ScrollView>
  );
}
