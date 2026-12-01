import React, { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { COLORS, commonStyles } from '../theme/styles';

interface FirebaseConfigPanelProps {
  initialUrl: string;
  initialSecret: string;
  onSave: (url: string, secret: string) => void;
}

export function FirebaseConfigPanel({
  initialUrl,
  initialSecret,
  onSave,
}: FirebaseConfigPanelProps) {
  const [draftUrl, setDraftUrl] = useState(initialUrl);
  const [draftSecret, setDraftSecret] = useState(initialSecret);

  useEffect(() => {
    setDraftUrl(initialUrl);
    setDraftSecret(initialSecret);
  }, [initialUrl, initialSecret]);

  return (
    <View style={commonStyles.panel}>
      <Text style={commonStyles.panelTitle}>Koneksi Firebase Realtime Database</Text>
      <Text style={commonStyles.helperText}>
        Gunakan URL database yang sama persis dengan variabel FIREBASE_URL pada sketch.ino di Wokwi.
      </Text>

      <Text style={commonStyles.fieldLabel}>Database URL</Text>
      <TextInput
        value={draftUrl}
        onChangeText={setDraftUrl}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        placeholder="https://nama-project-default-rtdb.firebaseio.com"
        placeholderTextColor={COLORS.placeholder}
        style={commonStyles.input}
      />

      <Text style={commonStyles.fieldLabel}>Database Secret / Auth (Opsional)</Text>
      <TextInput
        value={draftSecret}
        onChangeText={setDraftSecret}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="Kosongkan jika menggunakan Test Mode"
        placeholderTextColor={COLORS.placeholder}
        style={commonStyles.input}
      />

      <Pressable
        onPress={() => onSave(draftUrl, draftSecret)}
        style={({ pressed }) => [
          commonStyles.primaryBtn,
          pressed && commonStyles.primaryBtnPressed,
        ]}
      >
        <Text style={commonStyles.primaryBtnText}>Simpan & Hubungkan</Text>
      </Pressable>
    </View>
  );
}
