import React from 'react';
import { IonBadge } from '@ionic/react';
import { TaskStatus, TaskCategory } from '../types';

interface StatusBadgeProps {
  status?: TaskStatus;
  category?: TaskCategory;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, category }) => {
  if (status) {
    const statusConfig = {
      todo: { color: 'medium', label: 'To Do' },
      in_progress: { color: 'warning', label: 'In Progress' },
      review: { color: 'secondary', label: 'Review' },
      done: { color: 'success', label: 'Completed' },
    };

    const config = statusConfig[status] || { color: 'medium', label: status };

    return (
      <IonBadge color={config.color} style={{ padding: '6px 12px', borderRadius: '12px' }}>
        {config.label}
      </IonBadge>
    );
  }

  if (category) {
    const categoryConfig = {
      frontend: { color: 'primary', label: 'Frontend' },
      backend: { color: 'dark', label: 'Backend' },
      design: { color: 'tertiary', label: 'Design' },
      QA: { color: 'danger', label: 'QA' },
    };

    const config = categoryConfig[category] || { color: 'medium', label: category };

    return (
      <IonBadge color={config.color} style={{ padding: '6px 12px', borderRadius: '12px' }}>
        {config.label}
      </IonBadge>
    );
  }

  return null;
};
