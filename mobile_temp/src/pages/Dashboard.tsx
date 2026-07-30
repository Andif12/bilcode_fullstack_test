import React, { useState, useEffect, useCallback } from 'react';
import {
  IonContent,
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
  IonCard,
  IonCardContent,
  IonList,
  IonItem,
  IonLabel,
  IonSegment,
  IonSegmentButton,
  IonText,
  IonGrid,
  IonRow,
  IonCol,
  IonLoading,
  IonToast,
  IonModal,
  IonBadge,
  useIonViewWillEnter,
  RefresherEventDetail
} from '@ionic/react';
import {
  logOutOutline,
  refreshOutline,
  clipboardOutline,
  playOutline,
  checkmarkDoneOutline,
  eyeOutline,
  arrowForwardOutline,
  documentTextOutline,
  notificationsOutline
} from 'ionicons/icons';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/api';
import { Task, PaginatedResponse, TaskStatus, Notification } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { useHistory } from 'react-router-dom';
import { isValidTransition, getTransitionErrorMessage } from '../utils/statusTransition';

const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const history = useHistory();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<TaskStatus | 'all'>('all');
  const [showToast, setShowToast] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  // Notifications State
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [showNotificationsModal, setShowNotificationsModal] = useState<boolean>(false);

  // Statistics
  const [stats, setStats] = useState({
    total: 0,
    todo: 0,
    inProgress: 0,
    review: 0,
    done: 0,
  });

  const fetchTasks = useCallback(async (isRefresh = false) => {
    if (!user) return;
    if (!isRefresh) setLoading(true);

    try {
      // Fetch up to 100 tasks assigned to the current member
      const response = await apiService.get<PaginatedResponse<Task>>(
        `/tasks?assignee_id=${user.id}&per_page=100`
      );
      
      const taskList = response.data;
      setTasks(taskList);

      // Compute statistics based on tasks assigned to them
      const todo = taskList.filter(t => t.status === 'todo').length;
      const inProgress = taskList.filter(t => t.status === 'in_progress').length;
      const review = taskList.filter(t => t.status === 'review').length;
      const done = taskList.filter(t => t.status === 'done').length;

      setStats({
        total: taskList.length,
        todo,
        inProgress,
        review,
        done,
      });

    } catch (error: any) {
      console.error('Error fetching tasks:', error);
      setToastMessage(error.message || 'Failed to sync tasks with backend.');
      setShowToast(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const data = await apiService.get<Notification[]>('/notifications');
      setNotifications(data);
      setUnreadCount(data.filter(n => !n.is_read).length);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    }
  }, [user]);

  const handleMarkAsRead = async (notificationId: number) => {
    try {
      await apiService.post(`/notifications/${notificationId}/read`);
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  useIonViewWillEnter(() => {
    fetchTasks();
    fetchNotifications();
  });

  useEffect(() => {
    fetchTasks();
    fetchNotifications();
  }, [fetchTasks, fetchNotifications]);

  const handleRefresh = async (event: CustomEvent<RefresherEventDetail>) => {
    setRefreshing(true);
    await Promise.all([fetchTasks(true), fetchNotifications()]);
    setRefreshing(false);
    event.detail.complete();
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await logout();
      history.replace('/login');
    } catch (error: any) {
      console.error('Logout error:', error);
    } finally {
      setLoading(false);
    }
  };

  const startTask = async (e: React.MouseEvent, task: Task) => {
    e.stopPropagation();
    if (!isValidTransition(task.status, 'in_progress')) {
      setToastMessage(getTransitionErrorMessage(task.status, 'in_progress'));
      setShowToast(true);
      return;
    }
    setLoading(true);
    try {
      await apiService.patch<Task>(`/tasks/${task.id}/status`, {
        status: 'in_progress'
      });
      setToastMessage(`Started working on: "${task.title}"`);
      setShowToast(true);
      fetchTasks();
    } catch (error: any) {
      console.error('Error starting task:', error);
      setToastMessage(error.message || 'Failed to update task status.');
      setShowToast(true);
    } finally {
      setLoading(false);
    }
  };

  const submitForReview = async (e: React.MouseEvent, task: Task) => {
    e.stopPropagation();
    if (!isValidTransition(task.status, 'review')) {
      setToastMessage(getTransitionErrorMessage(task.status, 'review'));
      setShowToast(true);
      return;
    }
    setLoading(true);
    try {
      await apiService.patch<Task>(`/tasks/${task.id}/status`, {
        status: 'review'
      });
      setToastMessage(`Submitted "${task.title}" for review.`);
      setShowToast(true);
      fetchTasks();
    } catch (error: any) {
      console.error('Error submitting task:', error);
      setToastMessage(error.message || 'Failed to update task status.');
      setShowToast(true);
    } finally {
      setLoading(false);
    }
  };

  // Filter tasks based on activeTab
  // On Dashboard we show active tasks (todo, in_progress, review). If activeTab is 'all', we show active.
  // Completed tasks are accessible through 'history' routing or the Done tab
  const filteredTasks = tasks.filter(task => {
    if (activeTab === 'all') {
      return task.status !== 'done'; // Show all active tasks on dashboard
    }
    return task.status === activeTab;
  });

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>My Workspace</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={() => setShowNotificationsModal(true)} style={{ position: 'relative' }}>
              <IonIcon slot="icon-only" icon={notificationsOutline} />
              {unreadCount > 0 && (
                <IonBadge color="danger" style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  fontSize: '9px',
                  padding: '3px 5px',
                  borderRadius: '10px',
                  minWidth: '16px',
                  height: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>{unreadCount}</IonBadge>
              )}
            </IonButton>
            <IonButton onClick={() => fetchTasks(true)}>
              <IonIcon slot="icon-only" icon={refreshOutline} />
            </IonButton>
            <IonButton onClick={handleLogout} title="Log Out">
              <IonIcon slot="icon-only" icon={logOutOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding" style={{ '--background': 'var(--ion-color-light)' }}>
        <IonRefresher slot="fixed" onIonRefresh={handleRefresh}>
          <IonRefresherContent pullingText="Pull to sync..." refreshingSpinner="circles" />
        </IonRefresher>

        {/* User Card Welcome */}
        <div style={{
          background: 'linear-gradient(135deg, var(--ion-color-primary) 0%, var(--ion-color-primary-shade) 100%)',
          borderRadius: '16px',
          color: '#fff',
          padding: '20px',
          marginBottom: '20px',
          boxShadow: '0 4px 20px rgba(var(--ion-color-primary-rgb), 0.25)'
        }}>
          <h2 style={{ margin: '0 0 4px 0', fontSize: '20px', fontWeight: 'bold' }}>Hello, {user?.name}</h2>
          <p style={{ margin: '0 0 16px 0', opacity: 0.8, fontSize: '14px', textTransform: 'capitalize' }}>
            Role: {user?.role}
          </p>
          <div style={{ display: 'flex', gap: '8px' }}>
            <IonButton size="small" fill="solid" color="light" onClick={() => history.push('/history')} style={{ '--color': 'var(--ion-color-primary)' }}>
              <IonIcon icon={checkmarkDoneOutline} slot="start" />
              Completed History
            </IonButton>
          </div>
        </div>

        {/* Metric Cards Grid */}
        <IonGrid className="ion-no-padding" style={{ marginBottom: '16px' }}>
          <IonRow>
            <IonCol size="6">
              <IonCard style={{ margin: '4px', borderRadius: '12px' }}>
                <IonCardContent className="ion-text-center" style={{ padding: '12px' }}>
                  <h3 style={{ margin: '0 0 4px 0', color: 'var(--ion-color-medium)', fontSize: '12px' }}>To Do</h3>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--ion-color-dark)' }}>{stats.todo}</div>
                </IonCardContent>
              </IonCard>
            </IonCol>
            <IonCol size="6">
              <IonCard style={{ margin: '4px', borderRadius: '12px' }}>
                <IonCardContent className="ion-text-center" style={{ padding: '12px' }}>
                  <h3 style={{ margin: '0 0 4px 0', color: 'var(--ion-color-warning)', fontSize: '12px' }}>In Progress</h3>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--ion-color-warning)' }}>{stats.inProgress}</div>
                </IonCardContent>
              </IonCard>
            </IonCol>
          </IonRow>
          <IonRow>
            <IonCol size="6">
              <IonCard style={{ margin: '4px', borderRadius: '12px' }}>
                <IonCardContent className="ion-text-center" style={{ padding: '12px' }}>
                  <h3 style={{ margin: '0 0 4px 0', color: 'var(--ion-color-secondary)', fontSize: '12px' }}>In Review</h3>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--ion-color-secondary)' }}>{stats.review}</div>
                </IonCardContent>
              </IonCard>
            </IonCol>
            <IonCol size="6">
              <IonCard style={{ margin: '4px', borderRadius: '12px' }}>
                <IonCardContent className="ion-text-center" style={{ padding: '12px' }}>
                  <h3 style={{ margin: '0 0 4px 0', color: 'var(--ion-color-success)', fontSize: '12px' }}>Completed</h3>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--ion-color-success)' }}>{stats.done}</div>
                </IonCardContent>
              </IonCard>
            </IonCol>
          </IonRow>
        </IonGrid>

        {/* Tab Filter */}
        <IonSegment value={activeTab} onIonChange={(e) => setActiveTab(e.detail.value as any)} mode="md" style={{ marginBottom: '16px', background: '#fff', borderRadius: '10px' }}>
          <IonSegmentButton value="all">
            <IonLabel>All Active</IonLabel>
          </IonSegmentButton>
          <IonSegmentButton value="todo">
            <IonLabel>To Do</IonLabel>
          </IonSegmentButton>
          <IonSegmentButton value="in_progress">
            <IonLabel>Progress</IonLabel>
          </IonSegmentButton>
          <IonSegmentButton value="review">
            <IonLabel>Review</IonLabel>
          </IonSegmentButton>
        </IonSegment>

        {/* Task Section Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 8px 12px 8px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 'bold', margin: 0 }}>
            {activeTab === 'all' ? 'Active Tasks' : `${activeTab.replace('_', ' ')} Tasks`}
          </h3>
          <IonText color="medium" style={{ fontSize: '13px' }}>
            Showing {filteredTasks.length}
          </IonText>
        </div>

        {/* Task List */}
        {filteredTasks.length > 0 ? (
          <IonList style={{ background: 'transparent' }}>
            {filteredTasks.map((task) => (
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
                      <span style={{ fontSize: '12px', color: 'var(--ion-color-primary)', fontWeight: '600' }}>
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
                    <span style={{ fontSize: '12px', color: 'var(--ion-color-medium)' }}>
                      Deadline: {task.deadline ? new Date(task.deadline).toLocaleDateString() : 'No date'}
                    </span>
                    
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {task.status === 'todo' && (
                        <IonButton
                          size="small"
                          color="success"
                          fill="outline"
                          onClick={(e) => startTask(e, task)}
                          style={{ '--border-radius': '6px' }}
                        >
                          <IonIcon icon={playOutline} slot="start" />
                          Start
                        </IonButton>
                      )}
                      {task.status === 'in_progress' && (
                        <IonButton
                          size="small"
                          color="secondary"
                          fill="outline"
                          onClick={(e) => submitForReview(e, task)}
                          style={{ '--border-radius': '6px' }}
                        >
                          <IonIcon icon={checkmarkDoneOutline} slot="start" />
                          Submit
                        </IonButton>
                      )}
                      <IonButton
                        size="small"
                        fill="clear"
                        color="primary"
                        onClick={(e) => {
                          e.stopPropagation();
                          history.push(`/task/${task.id}`);
                        }}
                      >
                        Details
                        <IonIcon icon={arrowForwardOutline} slot="end" />
                      </IonButton>
                    </div>
                  </div>
                </IonCardContent>
              </IonCard>
            ))}
          </IonList>
        ) : (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--ion-color-medium)' }}>
            <IonIcon icon={clipboardOutline} style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.5 }} />
            <h4 style={{ fontWeight: 'bold', margin: '0 0 4px 0' }}>No Tasks Found</h4>
            <p style={{ margin: 0, fontSize: '14px' }}>
              {activeTab === 'all'
                ? "You don't have any active tasks assigned right now."
                : `No tasks found in status: ${activeTab.replace('_', ' ')}.`}
            </p>
          </div>
        )}

        <IonModal isOpen={showNotificationsModal} onDidDismiss={() => setShowNotificationsModal(false)}>
          <IonHeader>
            <IonToolbar color="primary">
              <IonTitle>Notifications</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setShowNotificationsModal(false)}>Close</IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding" style={{ '--background': 'var(--ion-color-light)' }}>
            {notifications.length === 0 ? (
              <div style={{ textAlign: 'center', marginTop: '40px', color: 'var(--ion-color-medium)' }}>
                <p>No notifications yet.</p>
              </div>
            ) : (
              <IonList>
                {notifications.map((notification) => (
                  <IonItem key={notification.id} style={{ '--background': notification.is_read ? 'transparent' : 'var(--ion-color-light)' }}>
                    <IonLabel class="ion-text-wrap">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <h2 style={{ fontWeight: notification.is_read ? 'normal' : 'bold', margin: 0, color: 'var(--ion-color-dark)' }}>{notification.title}</h2>
                        {!notification.is_read && <IonBadge color="primary">New</IonBadge>}
                      </div>
                      <p style={{ color: 'var(--ion-color-dark)', margin: '4px 0', fontSize: '14px' }}>{notification.content}</p>
                      <p style={{ fontSize: '11px', color: 'var(--ion-color-medium)', margin: 0 }}>
                        {new Date(notification.created_at).toLocaleString()}
                      </p>
                    </IonLabel>
                    {!notification.is_read && (
                      <IonButton fill="clear" slot="end" onClick={() => handleMarkAsRead(notification.id)}>
                        Mark Read
                      </IonButton>
                    )}
                  </IonItem>
                ))}
              </IonList>
            )}
          </IonContent>
        </IonModal>

        <IonLoading isOpen={loading} message="Syncing with Workspace..." />
        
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

export default Dashboard;
