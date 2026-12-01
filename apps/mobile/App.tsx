import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { AccessLogPanel } from './src/components/AccessLogPanel';
import { DoorStatusPanel } from './src/components/DoorStatusPanel';
import { FirebaseConfigPanel } from './src/components/FirebaseConfigPanel';
import { HeaderBar } from './src/components/HeaderBar';
import { ReservationForm } from './src/components/ReservationForm';
import { ScheduleListPanel } from './src/components/ScheduleListPanel';
import { ROOM_ID } from '@clagate/shared';
import { useSmartDoor } from './src/hooks/useSmartDoor';
import { commonStyles } from './src/theme/styles';

export default function App() {
  const {
    firebaseUrl,
    firebaseSecret,
    configured,
    showConfig,
    setShowConfig,
    saveConfig,
    roomState,
    reservations,
    logs,
    initialLoading,
    refreshing,
    syncError,
    unlockPending,
    deletingId,
    submittingReservation,
    formNotice,
    refresh,
    requestRemoteUnlock,
    submitReservation,
    removeReservation,
  } = useSmartDoor();

  return (
    <KeyboardAvoidingView
      style={commonStyles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={commonStyles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={commonStyles.container}>
          <HeaderBar
            roomId={ROOM_ID}
            configured={configured}
            showConfig={showConfig}
            onToggleConfig={() => setShowConfig((v) => !v)}
          />

          {showConfig && (
            <FirebaseConfigPanel
              initialUrl={firebaseUrl}
              initialSecret={firebaseSecret}
              onSave={saveConfig}
            />
          )}

          {syncError && (
            <View style={[commonStyles.noticeBox, commonStyles.noticeError]}>
              <Text style={commonStyles.noticeErrorText}>{syncError}</Text>
            </View>
          )}

          <DoorStatusPanel
            configured={configured}
            roomState={roomState}
            initialLoading={initialLoading}
            refreshing={refreshing}
            unlockPending={unlockPending}
            onRefresh={() => refresh(false)}
            onRemoteUnlock={requestRemoteUnlock}
          />

          <Text style={commonStyles.sectionHeading}>Buat Reservasi Ruangan</Text>
          <ReservationForm
            submitting={submittingReservation}
            notice={formNotice}
            onSubmit={submitReservation}
          />

          <Text style={commonStyles.sectionHeading}>
            Jadwal & Reservasi Ruang {ROOM_ID}
          </Text>
          <ScheduleListPanel
            reservations={reservations}
            deletingId={deletingId}
            onDeleteReservation={removeReservation}
          />

          <Text style={commonStyles.sectionHeading}>Riwayat Akses Terakhir</Text>
          <AccessLogPanel logs={logs} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
