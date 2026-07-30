import React, { useState, useEffect } from 'react';
import {
  IonModal,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonItem,
  IonLabel,
  IonInput,
  IonTextarea,
  IonButton,
  IonButtons,
  IonToast,
  IonLoading,
  IonList
} from '@ionic/react';
import { apiService } from '../services/api';

interface LogTimeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  taskId: number;
  taskTitle: string;
}

export const LogTimeModal: React.FC<LogTimeModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  taskId,
  taskTitle,
}) => {
  const [hours, setHours] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [loggedAt, setLoggedAt] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [showToast, setShowToast] = useState<boolean>(false);

  // Set default logged_at date to today in YYYY-MM-DD format
  useEffect(() => {
    if (isOpen) {
      const today = new Date().toISOString().split('T')[0];
      setLoggedAt(today);
      setHours('');
      setNotes('');
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const hoursNum = parseFloat(hours);
    if (isNaN(hoursNum) || hoursNum <= 0) {
      setToastMessage('Please enter a valid number of hours greater than 0.');
      setShowToast(true);
      return;
    }

    setSubmitting(true);
    try {
      // 1. Verify task existence first (avoids submitting stale IDs after db reseed)
      await apiService.get(`/tasks/${taskId}`);

      // 2. Perform time logging post
      await apiService.post(`/tasks/${taskId}/time-logs`, {
        hours_logged: hoursNum,
        notes: notes.trim() || null,
        logged_at: loggedAt || null,
      });

      setToastMessage('Progress logged successfully!');
      setShowToast(true);
      onSuccess();
      setTimeout(() => {
        onClose();
      }, 500);
    } catch (error: any) {
      console.error('Error logging time:', error);
      if (error.status === 404) {
        setToastMessage('Task not found. The database may have been reset. Redirecting...');
        setShowToast(true);
        setTimeout(() => {
          onClose();
          window.location.href = '/dashboard';
        }, 2000);
      } else {
        setToastMessage(error.message || 'Failed to log progress. Please try again.');
        setShowToast(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <IonModal isOpen={isOpen} onDidDismiss={onClose}>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>Log Progress</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={onClose} disabled={submitting}>
              Cancel
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding">
        <div style={{ marginBottom: '16px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', margin: '0 0 8px 0' }}>{taskTitle}</h2>
          <p style={{ color: 'var(--ion-color-medium)', margin: 0, fontSize: '14px' }}>
            Record the hours you spent working on this task.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <IonList lines="full">
            <IonItem>
              <IonLabel position="stacked">Hours Worked <span style={{ color: 'red' }}>*</span></IonLabel>
              <IonInput
                type="number"
                placeholder="e.g., 2.5"
                min="0.1"
                step="0.1"
                required
                value={hours}
                onIonInput={(e) => setHours(e.detail.value || '')}
              />
            </IonItem>

            <IonItem>
              <IonLabel position="stacked">Date Logged</IonLabel>
              <IonInput
                type="date"
                required
                value={loggedAt}
                onIonInput={(e) => setLoggedAt(e.detail.value || '')}
              />
            </IonItem>

            <IonItem>
              <IonLabel position="stacked">Notes / Activity Details</IonLabel>
              <IonTextarea
                placeholder="Describe what you worked on during these hours..."
                rows={4}
                value={notes}
                onIonInput={(e) => setNotes(e.detail.value || '')}
              />
            </IonItem>
          </IonList>

          <div style={{ marginTop: '24px' }}>
            <IonButton expand="block" type="submit" disabled={submitting}>
              {submitting ? 'Logging...' : 'Save Log'}
            </IonButton>
          </div>
        </form>

        <IonLoading isOpen={submitting} message="Saving log..." />
        
        <IonToast
          isOpen={showToast}
          onDidDismiss={() => setShowToast(false)}
          message={toastMessage}
          duration={2000}
        />
      </IonContent>
    </IonModal>
  );
};
