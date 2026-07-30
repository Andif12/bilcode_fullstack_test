import React, { useState, useEffect, useCallback } from 'react';
import {
  IonContent,
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonBackButton,
  IonButton,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
  IonCard,
  IonCardContent,
  IonList,
  IonLoading,
  IonToast,
  IonText,
  RefresherEventDetail
} from '@ionic/react';
import {
  refreshOutline,
  checkmarkDoneCircleOutline,
  arrowForwardOutline,
  calendarOutline
} from 'ionicons/icons';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/api';
import { Task, PaginatedResponse } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { useHistory } from 'react-router-dom';

const TaskHistory: React.FC = () => {
  const { user } = useAuth();
  const history = useHistory();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [showToast, setShowToast] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  const fetchCompletedTasks = useCallback(async (isRefresh = false) => {
    if (!user) return;
    if (!isRefresh) setLoading(true);

    try {
      // Fetch up to 100 done tasks assigned to current member
      const response = await apiService.get<PaginatedResponse<Task>>(
        `/tasks?assignee_id=${user.id}&status=done&per_page=100`
      );
      setTasks(response.data);
    } catch (error: any) {
      console.error('Error fetching completed tasks:', error);
      setToastMessage(error.message || 'Failed to sync completed tasks.');
      setShowToast(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    fetchCompletedTasks();
  }, [fetchCompletedTasks]);

  const handleRefresh = (event: CustomEvent<RefresherEventDetail>) => {
    setRefreshing(true);
    fetchCompletedTasks(true).then(() => {
      event.detail.complete();
    });
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonButtons slot="start">
            <IonBackButton defaultHref="/dashboard" />
          </IonButtons>
          <IonTitle>Completed History</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={() => fetchCompletedTasks(true)}>
              <IonIcon slot="icon-only" icon={refreshOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding" style={{ '--background': 'var(--ion-color-light)' }}>
        <IonRefresher slot="fixed" onIonRefresh={handleRefresh}>
          <IonRefresherContent pullingText="Pull to sync..." refreshingSpinner="circles" />
        </IonRefresher>

        <div style={{ margin: '0 8px 16px 8px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', margin: '0 0 4px 0', color: 'var(--ion-color-dark)' }}>
            Task Archive
          </h2>
          <p style={{ margin: 0, color: 'var(--ion-color-medium)', fontSize: '14px' }}>
            Browse all tasks you've previously completed.
          </p>
        </div>

        {tasks.length > 0 ? (
          <IonList style={{ background: 'transparent' }}>
            {tasks.map((task) => (
              <IonCard
                key={task.id}
                onClick={() => history.push(`/task/${task.id}`)}
                style={{
                  margin: '0 0 12px 0',
                  borderRadius: '12px',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                  cursor: 'pointer'
                }}
              >
                <IonCardContent style={{ padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {task.category && <StatusBadge category={task.category} />}
                      <StatusBadge status={task.status} />
                    </div>
                    {task.project && (
                      <span style={{ fontSize: '12px', color: 'var(--ion-color-medium)', fontWeight: '600' }}>
                        {task.project.name}
                      </span>
                    )}
                  </div>

                  <h3 style={{ fontSize: '16px', fontWeight: 'bold', margin: '0 0 8px 0', color: 'var(--ion-color-dark)' }}>
                    {task.title}
                  </h3>

                  {task.description && (
                    <p style={{
                      margin: '0 0 16px 0',
                      color: 'var(--ion-color-medium)',
                      fontSize: '13px',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden'
                    }}>
                      {task.description}
                    </p>
                  )}

                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderTop: '1px solid var(--ion-color-light)',
                    paddingTop: '12px'
                  }}>
                    <span style={{ fontSize: '12px', color: 'var(--ion-color-medium)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <IonIcon icon={calendarOutline} />
                      Completed
                    </span>
                    
                    <IonButton
                      size="small"
                      fill="clear"
                      color="primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        history.push(`/task/${task.id}`);
                      }}
                    >
                      View Details
                      <IonIcon icon={arrowForwardOutline} slot="end" />
                    </IonButton>
                  </div>
                </IonCardContent>
              </IonCard>
            ))}
          </IonList>
        ) : (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--ion-color-medium)' }}>
            <IonIcon icon={checkmarkDoneCircleOutline} style={{ fontSize: '48px', color: 'var(--ion-color-success)', marginBottom: '16px', opacity: 0.5 }} />
            <h4 style={{ fontWeight: 'bold', margin: '0 0 4px 0' }}>No Completed Tasks</h4>
            <p style={{ margin: 0, fontSize: '14px' }}>
              Tasks will appear here once they are marked as Done.
            </p>
          </div>
        )}

        <IonLoading isOpen={loading} message="Loading completed tasks..." />
        
        <IonToast
          isOpen={showToast}
          onDidDismiss={() => setShowToast(false)}
          message={toastMessage}
          duration={2500}
        />
      </IonContent>
    </IonPage>
  );
};

export default TaskHistory;
