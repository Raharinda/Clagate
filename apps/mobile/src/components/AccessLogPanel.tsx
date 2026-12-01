import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { AccessLogItem } from '@clagate/shared';
import { COLORS, commonStyles } from '../theme/styles';

interface AccessLogPanelProps {
  logs: AccessLogItem[];
}

export function AccessLogPanel({ logs }: AccessLogPanelProps) {
  return (
    <View style={commonStyles.panel}>
      {logs.length === 0 ? (
        <Text style={commonStyles.emptyText}>
          Belum ada aktivitas tercatat. Saat kartu RFID di-tap pada simulasi Wokwi, log akses akan muncul otomatis di sini.
        </Text>
      ) : (
        logs.map((log, idx) => (
          <View
            key={log.id}
            style={[
              styles.logRow,
              idx === logs.length - 1 && styles.logRowLast,
            ]}
          >
            <Text style={commonStyles.listPrimaryText}>{log.status}</Text>
            <Text style={[styles.logTimeText, commonStyles.tabularText]}>
              {log.waktu}
            </Text>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  logRow: {
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  logRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },
  logTimeText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
