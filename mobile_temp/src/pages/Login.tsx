import React, { useState, useEffect } from 'react';
import {
  IonContent,
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonItem,
  IonLabel,
  IonInput,
  IonButton,
  IonToast,
  IonLoading,
  IonIcon
} from '@ionic/react';
import { logInOutline, mailOutline, lockClosedOutline } from 'ionicons/icons';
import { useAuth } from '../hooks/useAuth';
import { useHistory } from 'react-router-dom';

const Login: React.FC = () => {
  const { login, isAuthenticated, loading: authLoading } = useAuth();
  const history = useHistory();

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [showToast, setShowToast] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      history.replace('/dashboard');
    }
  }, [isAuthenticated, history]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      setToastMessage('Please enter both email and password.');
      setShowToast(true);
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), password);
      // Success triggers AuthContext state change, redirecting via useEffect
    } catch (error: any) {
      console.error('Login error:', error);
      setToastMessage(error.message || 'Authentication failed. Please verify credentials.');
      setShowToast(true);
    } finally {
      setLoading(false);
    }
  };

  const autofillDeveloper = () => {
    setEmail('dev@example.com');
    setPassword('password');
  };

  const autofillDesigner = () => {
    setEmail('designer@example.com');
    setPassword('password');
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>ProjectPulse</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding" style={{ '--background': 'var(--ion-color-light)' }}>
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '85vh'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div style={{
              background: 'var(--ion-color-primary)',
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              margin: '0 auto 16px auto',
              boxShadow: '0 4px 10px rgba(var(--ion-color-primary-rgb), 0.3)'
            }}>
              <IonIcon icon={logInOutline} style={{ fontSize: '32px', color: '#fff' }} />
            </div>
            <h1 style={{ fontSize: '24px', fontWeight: 'bold', margin: '0 0 8px 0' }}>Welcome Back</h1>
            <p style={{ color: 'var(--ion-color-medium)', margin: 0 }}>Log in to track and update your task status</p>
          </div>

          <IonCard style={{ width: '100%', maxWidth: '400px', margin: 0, borderRadius: '16px', boxShadow: '0 4px 16px rgba(0, 0, 0, 0.08)' }}>
            <IonCardHeader>
              <IonCardTitle style={{ fontSize: '18px', fontWeight: 'bold' }}>Member Login</IonCardTitle>
            </IonCardHeader>
            
            <IonCardContent>
              <form onSubmit={handleLogin}>
                <IonItem style={{ marginBottom: '16px' }}>
                  <IonLabel position="floating">Email Address</IonLabel>
                  <IonInput
                    type="email"
                    required
                    value={email}
                    onIonInput={(e) => setEmail(e.detail.value || '')}
                  />
                  <IonIcon icon={mailOutline} slot="start" style={{ marginRight: '8px' }} />
                </IonItem>

                <IonItem style={{ marginBottom: '24px' }}>
                  <IonLabel position="floating">Password</IonLabel>
                  <IonInput
                    type="password"
                    required
                    value={password}
                    onIonInput={(e) => setPassword(e.detail.value || '')}
                  />
                  <IonIcon icon={lockClosedOutline} slot="start" style={{ marginRight: '8px' }} />
                </IonItem>

                <IonButton expand="block" type="submit" size="large" style={{ '--border-radius': '10px' }} disabled={loading || authLoading}>
                  {loading ? 'Authenticating...' : 'Log In'}
                </IonButton>
              </form>

              <div style={{ marginTop: '24px', borderTop: '1px solid var(--ion-color-light)', paddingTop: '16px' }}>
                <p style={{ fontSize: '12px', color: 'var(--ion-color-medium)', textAlign: 'center', marginBottom: '12px' }}>
                  Seed Accounts (Click to Autofill)
                </p>
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                  <IonButton fill="outline" size="small" onClick={autofillDeveloper}>
                    Developer
                  </IonButton>
                  <IonButton fill="outline" size="small" color="secondary" onClick={autofillDesigner}>
                    Designer
                  </IonButton>
                </div>
              </div>
            </IonCardContent>
          </IonCard>
        </div>

        <IonLoading isOpen={loading || authLoading} message="Signing in..." />
        
        <IonToast
          isOpen={showToast}
          onDidDismiss={() => setShowToast(false)}
          message={toastMessage}
          duration={3000}
        />
      </IonContent>
    </IonPage>
  );
};

export default Login;
