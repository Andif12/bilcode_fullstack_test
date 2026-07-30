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
  IonCard,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonCardContent,
  IonGrid,
  IonRow,
  IonCol,
  IonLoading,
  IonToast,
  IonItem,
  IonLabel,
  IonList,
  IonText,
  IonListHeader,
  useIonViewWillEnter
} from '@ionic/react';
import {
  timeOutline,
  calendarOutline,
  barChartOutline,
  addOutline,
  playOutline,
  checkmarkDoneOutline,
  checkboxOutline,
  documentTextOutline,
  refreshOutline
} from 'ionicons/icons';
import { useParams, useHistory } from 'react-router-dom';
import { apiService } from '../services/api';
import { Task, TaskStatus } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { LogTimeModal } from '../components/LogTimeModal';
import { isValidTransition, getTransitionErrorMessage } from '../utils/statusTransition';

const TaskDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const history = useHistory();

  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [showToast, setShowToast] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>( '');
  const [isLogModalOpen, setIsLogModalOpen] = useState<boolean>(false);

  const fetchTaskDetails = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const response = await apiService.get<Task>(`/tasks/${id}`);
      setTask(response);
    } catch (error: any) {
      console.error('Error fetching task details:', error);
      setToastMessage(error.message || 'Failed to load task details.');
      setShowToast(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useIonViewWillEnter(() => {
    fetchTaskDetails();
  });

  useEffect(() => {
    fetchTaskDetails();
  }, [fetchTaskDetails]);

  const updateStatus = async (newStatus: TaskStatus) => {
    if (!task) return;
    if (!isValidTransition(task.status, newStatus)) {
      setToastMessage(getTransitionErrorMessage(task.status, newStatus));
      setShowToast(true);
      return;
    }
    setLoading(true);
    try {
      await apiService.patch(`/tasks/${id}/status`, { status: newStatus });
      setToastMessage(`Task status updated to ${newStatus.replace('_', ' ')}!`);
      setShowToast(true);
      fetchTaskDetails(false);
    } catch (error: any) {
      console.error('Error updating status:', error);
      setToastMessage(error.message || 'Failed to update task status.');
      setShowToast(true);
    } finally {
      setLoading(false);
    }
  };

  // Calculate total logged hours
  const totalHours = task?.time_logs?.reduce((acc, log) => acc + log.hours_logged, 0) || 0;

  const getPriority = (category: string | null): string => {
    if (!category) return 'Medium';
    const mapping: Record<string, string> = {
      frontend: 'Medium',
      backend: 'High',
      design: 'Low',
      QA: 'High',
    };
    return mapping[category] || 'Medium';
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonButtons slot="start">
            <IonBackButton defaultHref="/dashboard" />
          </IonButtons>
          <IonTitle>Task Detail</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={() => fetchTaskDetails(true)}>
              <IonIcon slot="icon-only" icon={refreshOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding" style={{ '--background': 'var(--ion-color-light)' }}>
        {task && (
          <div style={{ maxWidth: '600px', margin: '0 auto' }}>
            
            {/* Header info */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              {task.category && <StatusBadge category={task.category} />}
              <StatusBadge status={task.status} />
            </div>

            <h1 style={{ fontSize: '22px', fontWeight: 'bold', margin: '0 0 16px 0', color: 'var(--ion-color-dark)' }}>
              {task.title}
            </h1>

            {/* Transition Controls */}
            <IonCard style={{ margin: '0 0 20px 0', borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
              <IonCardContent style={{ padding: '16px' }}>
                <h3 style={{ fontWeight: 'bold', margin: '0 0 12px 0', fontSize: '14px', color: 'var(--ion-color-medium)', textTransform: 'uppercase' }}>
                  Update Progress
                </h3>
                
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                  {task.status === 'todo' && (
                    <IonButton expand="block" color="success" onClick={() => updateStatus('in_progress')} style={{ flex: 1, margin: 0 }}>
                      <IonIcon icon={playOutline} slot="start" />
                      Start Work
                    </IonButton>
                  )}

                  {task.status === 'in_progress' && (
                    <>
                      <IonButton expand="block" color="secondary" onClick={() => updateStatus('review')} style={{ flex: 1, margin: 0 }}>
                        <IonIcon icon={checkmarkDoneOutline} slot="start" />
                        Submit for Review
                      </IonButton>
                      <IonButton expand="block" color="success" onClick={() => updateStatus('done')} style={{ flex: 1, margin: 0 }}>
                        <IonIcon icon={checkboxOutline} slot="start" />
                        Complete Task
                      </IonButton>
                    </>
                  )}

                  {task.status === 'review' && (
                    <>
                      <IonButton expand="block" color="success" onClick={() => updateStatus('done')} style={{ flex: 1, margin: 0 }}>
                        <IonIcon icon={checkboxOutline} slot="start" />
                        Approve & Done
                      </IonButton>
                      <IonButton fill="outline" color="warning" onClick={() => updateStatus('in_progress')} style={{ flex: 1, margin: 0 }}>
                        Resume Work
                      </IonButton>
                    </>
                  )}

                  {task.status === 'done' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--ion-color-success)', fontWeight: 'bold' }}>
                      <IonIcon icon={checkmarkDoneOutline} style={{ fontSize: '20px' }} />
                      <span>This task has been completed.</span>
                    </div>
                  )}
                </div>
              </IonCardContent>
            </IonCard>

            {/* Task Details Card */}
            <IonCard style={{ margin: '0 0 20px 0', borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
              <IonCardContent style={{ padding: '16px' }}>
                <IonGrid className="ion-no-padding">
                  <IonRow style={{ marginBottom: '16px' }}>
                    <IonCol size="6">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <IonIcon icon={timeOutline} style={{ color: 'var(--ion-color-primary)', fontSize: '18px' }} />
                        <div>
                          <p style={{ margin: 0, fontSize: '11px', color: 'var(--ion-color-medium)' }}>Est. Effort</p>
                          <p style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }}>{task.estimated_effort || 'N/A'}</p>
                        </div>
                      </div>
                    </IonCol>
                    <IonCol size="6">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <IonIcon icon={calendarOutline} style={{ color: 'var(--ion-color-primary)', fontSize: '18px' }} />
                        <div>
                          <p style={{ margin: 0, fontSize: '11px', color: 'var(--ion-color-medium)' }}>Deadline</p>
                          <p style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }}>
                            {task.deadline ? new Date(task.deadline).toLocaleDateString() : 'N/A'}
                          </p>
                        </div>
                      </div>
                    </IonCol>
                  </IonRow>

                  <IonRow style={{ marginBottom: '16px' }}>
                    <IonCol size="6">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <IonIcon icon={barChartOutline} style={{ color: 'var(--ion-color-primary)', fontSize: '18px' }} />
                        <div>
                          <p style={{ margin: 0, fontSize: '11px', color: 'var(--ion-color-medium)' }}>Total Logged</p>
                          <p style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }}>{totalHours} hrs</p>
                        </div>
                      </div>
                    </IonCol>
                    <IonCol size="6">
                      {task.assignee && (
                        <div>
                          <p style={{ margin: 0, fontSize: '11px', color: 'var(--ion-color-medium)' }}>Assignee</p>
                          <p style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }}>{task.assignee.name}</p>
                        </div>
                      )}
                    </IonCol>
                  </IonRow>

                  <IonRow>
                    <IonCol size="6">
                      <div>
                        <p style={{ margin: 0, fontSize: '11px', color: 'var(--ion-color-medium)' }}>Priority</p>
                        <p style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }}>{getPriority(task.category)}</p>
                      </div>
                    </IonCol>
                    <IonCol size="6">
                      <div>
                        <p style={{ margin: 0, fontSize: '11px', color: 'var(--ion-color-medium)' }}>Assigned By</p>
                        <p style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }}>Project Manager</p>
                      </div>
                    </IonCol>
                  </IonRow>
                </IonGrid>

                {task.description && (
                  <div style={{ borderTop: '1px solid var(--ion-color-light)', marginTop: '16px', paddingTop: '16px' }}>
                    <h3 style={{ fontWeight: 'bold', margin: '0 0 8px 0', fontSize: '14px', color: 'var(--ion-color-dark)' }}>
                      Description
                    </h3>
                    <p style={{ margin: 0, fontSize: '14px', lineHeight: '1.5', color: 'var(--ion-color-step-700)' }}>
                      {task.description}
                    </p>
                  </div>
                )}
              </IonCardContent>
            </IonCard>

            {/* Project Details Card */}
            {task.project && (
              <IonCard style={{ margin: '0 0 20px 0', borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                <IonCardHeader style={{ padding: '16px 16px 8px 16px' }}>
                  <IonCardSubtitle style={{ color: 'var(--ion-color-primary)', fontWeight: 'bold' }}>Project Info</IonCardSubtitle>
                  <IonCardTitle style={{ fontSize: '18px', fontWeight: 'bold' }}>{task.project.name}</IonCardTitle>
                </IonCardHeader>
                <IonCardContent style={{ padding: '0 16px 16px 16px' }}>
                  {task.project.brief && (
                    <div>
                      <p style={{ margin: 0, fontSize: '13px', lineHeight: '1.4', color: 'var(--ion-color-medium)' }}>
                        {task.project.brief}
                      </p>
                    </div>
                  )}
                </IonCardContent>
              </IonCard>
            )}

            {/* Time / Progress Logs Section */}
            <div style={{ background: '#fff', borderRadius: '12px', padding: '16px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 'bold', margin: 0, color: 'var(--ion-color-dark)' }}>
                  Progress Logs
                </h3>
                {task.status !== 'done' && (
                  <IonButton size="small" onClick={() => setIsLogModalOpen(true)} style={{ '--border-radius': '6px' }}>
                    <IonIcon icon={addOutline} slot="start" />
                    Log Time
                  </IonButton>
                )}
              </div>

              {task.time_logs && task.time_logs.length > 0 ? (
                <IonList lines="full" style={{ padding: 0 }}>
                  {task.time_logs.map((log) => (
                    <IonItem key={log.id} style={{ '--padding-start': '0px', '--inner-padding-end': '0px' }}>
                      <IonLabel className="ion-no-margin" style={{ padding: '8px 0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <span style={{ fontWeight: 'bold', fontSize: '14px', color: 'var(--ion-color-dark)' }}>
                            {log.hours_logged} {log.hours_logged === 1 ? 'hour' : 'hours'}
                          </span>
                          <span style={{ fontSize: '12px', color: 'var(--ion-color-medium)' }}>
                            {new Date(log.logged_at).toLocaleDateString()}
                          </span>
                        </div>
                        {log.notes && (
                          <p style={{ margin: 0, fontSize: '13px', color: 'var(--ion-color-step-600)', whiteSpace: 'normal' }}>
                            {log.notes}
                          </p>
                        )}
                      </IonLabel>
                    </IonItem>
                  ))}
                </IonList>
              ) : (
                <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--ion-color-medium)' }}>
                  <IonIcon icon={documentTextOutline} style={{ fontSize: '32px', marginBottom: '8px', opacity: 0.5 }} />
                  <p style={{ margin: 0, fontSize: '13px' }}>No hours logged for this task yet.</p>
                </div>
              )}
            </div>

            {/* Time logging Modal */}
            <LogTimeModal
              isOpen={isLogModalOpen}
              onClose={() => setIsLogModalOpen(false)}
              onSuccess={() => fetchTaskDetails(false)}
              taskId={task.id}
              taskTitle={task.title}
            />

          </div>
        )}

        <IonLoading isOpen={loading} message="Loading details..." />
        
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

export default TaskDetail;
