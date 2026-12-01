import { useMemo, useState } from 'react';
import {
  Button,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Clipboard from 'expo-clipboard';
import QRCode from 'react-native-qrcode-svg';
import { generateStaticPix } from 'pixkit-br';

// Test-only key from the official Banco Central static-payload example.
// Never put a real Pix key here: PixKit does not move money.
const TEST_KEY = '123e4567-e12b-12d1-a456-426655440000';
const MERCHANT_NAME = 'Fulano de Tal';
const MERCHANT_CITY = 'BRASILIA';

export default function App() {
  const [amount, setAmount] = useState('10.00');
  const [copied, setCopied] = useState(false);

  const payload = useMemo(() => {
    try {
      return generateStaticPix({
        key: TEST_KEY,
        merchantName: MERCHANT_NAME,
        merchantCity: MERCHANT_CITY,
        amount: amount.trim() === '' ? undefined : amount,
      }).payload;
    } catch {
      return '';
    }
  }, [amount]);

  const copyPayload = async () => {
    if (!payload) {
      return;
    }
    await Clipboard.setStringAsync(payload);
    setCopied(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>PixKit React Native example</Text>
        <Text style={styles.text}>Test key (EVP): {TEST_KEY}</Text>

        <Text style={styles.label}>Amount (BRL)</Text>
        <TextInput
          style={styles.input}
          value={amount}
          onChangeText={(value) => {
            setAmount(value);
            setCopied(false);
          }}
          keyboardType="decimal-pad"
          placeholder="10.00"
        />

        {payload ? (
          <View style={styles.qr}>
            <QRCode value={payload} size={220} />
            <Text style={styles.label}>Copia e Cola</Text>
            <Text selectable style={styles.payload}>
              {payload}
            </Text>
            <Button
              title={copied ? 'Copied!' : 'Copy Copia e Cola'}
              onPress={copyPayload}
            />
          </View>
        ) : (
          <Text style={styles.text}>
            Enter a valid amount to generate the payload.
          </Text>
        )}

        <Text style={styles.note}>
          Demo only: this uses a test key and never moves money.
        </Text>
      </ScrollView>
      <StatusBar style="auto" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    padding: 24,
    gap: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
  },
  text: {
    fontSize: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  qr: {
    alignItems: 'center',
    gap: 12,
  },
  payload: {
    fontSize: 14,
  },
  note: {
    fontSize: 14,
    color: '#666',
  },
});
